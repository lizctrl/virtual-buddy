import { parseServicePrice } from "@/app/lib/service-pricing";
import { requireCommercialBusiness } from "@/app/lib/commerce";
import { apiEndpoint } from "@/app/lib/api/endpoint";
/// api/service/[serviceId]? catalog=true&availability=true&workingHours=true&appointments=true

import { parseBoolean } from "@/app/lib/api/boolean";
import { ApiResponse } from "@/app/lib/api/responses";
import { getCurrentUser } from "@/app/lib/auth";
import { lockCalendar, ownedService, privateAppointmentFields, visibleAppointments } from "@/app/lib/booking";
import { defaultDuration, maxDuration } from "@/app/lib/calendar";
import { activeReservation } from "@/app/lib/calendar-conflicts";
import { publicBusinessWhere } from "@/app/lib/public-business";
import { prisma } from "@/app/lib/db";
import { NextRequest, NextResponse } from "next/server";

async function handleGET(req: NextRequest, { params }: { params: Promise<{ serviceId: string }> }) {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
        return NextResponse.json(
            ApiResponse.unauthenticated("User not authenticated"),
            { status: 401 }
        );
    }
    const { serviceId } = await params
    if (!serviceId) {
        return NextResponse.json(
            ApiResponse.missingParameter("Missing serviceId parameter"),
            { status: 400 }
        );
    }

    const id = Number(serviceId);
    if (!Number.isInteger(id) || id <= 0) {
        return NextResponse.json(
            ApiResponse.invalidParameter("Invalid serviceId parameter"),
            { status: 400 }
        );
    }

    const searchParams = req.nextUrl.searchParams;
    // booleans
    const catalogResult = parseBoolean(searchParams, "catalog");
    if (!catalogResult.success) {
        return NextResponse.json(
            ApiResponse.invalidParameter(catalogResult.error),
            { status: 400 }
        );
    }
    const availabilityResult = parseBoolean(searchParams, "availability");
    if (!availabilityResult.success) {
        return NextResponse.json(
            ApiResponse.invalidParameter(availabilityResult.error),
            { status: 400 }
        );
    }
    const workingHoursResult = parseBoolean(searchParams, "workingHours");
    if (!workingHoursResult.success) {
        return NextResponse.json(
            ApiResponse.invalidParameter(workingHoursResult.error),
            { status: 400 }
        );
    }
    const appointmentsResult = parseBoolean(searchParams, "appointments");
    if (!appointmentsResult.success) {
        return NextResponse.json(
            ApiResponse.invalidParameter(appointmentsResult.error),
            { status: 400 }
        );
    }

    const catalog = catalogResult.value ?? false;
    const availability = availabilityResult.value ?? false;
    const workingHours = workingHoursResult.value ?? false;
    const appointments = appointmentsResult.value ?? false;

    // database
    const service = await getService(id, currentUser.id, catalog, availability, workingHours, appointments);
    if (!service) {
        return NextResponse.json(
            ApiResponse.notFound("Service not found"),
            { status: 404 }
        );
    }

    return NextResponse.json(
        ApiResponse.success("Service retrieved successfully", { service }),
        { status: 200 }
    );
}
async function getService(
    serviceId: number,
    userId: number,
    catalog = false,
    availability = false,
    workingHours = false,
    appointments = false
) {
    return prisma.service.findUnique({
        where: {
            id: serviceId, state: true,
            catalog: { state: true, business: publicBusinessWhere() },
            ...((availability || workingHours) && ownedService(userId))
        },
        select: {
            id: true,
            name: true,
            catalogId: true,
            state: true,
            durationMinutes: true,
            priceAmount: true, currency: true,
            appointments: appointments ? { where: {
                state: true,
                ...visibleAppointments(userId)
            }, omit: privateAppointmentFields } : false,
            availability: availability ? { where: { state: true } } : false,
            workingHours: workingHours ? { where: { state: true } } : false,
            catalog
        }
    });
}

async function handlePUT(req: Request, context: RouteContext<"/api/v1/service/[serviceId]">) {
    const user = await getCurrentUser();
    if (!user) return Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });
    const id = Number((await context.params).serviceId);
    const data = await req.json().catch(() => ({})) ?? {};
    const { durationMinutes } = data;
    // Optional, so callers that only change duration or price keep the stored name.
    const name = typeof data.name === "string" ? data.name.trim() : undefined;
    if (data.name !== undefined && !name) return Response.json(ApiResponse.invalidParameter("Escribe el nombre del servicio."), { status: 400 });
    if (name && name.length > 100) return Response.json(ApiResponse.invalidParameter("El nombre admite hasta 100 caracteres."), { status: 400 });
    const pricing = parseServicePrice(data);
    if (!pricing.ok) return Response.json(ApiResponse.invalidParameter(pricing.message), { status: 400 });
    if (!Number.isInteger(id) || id <= 0 || id > 2_147_483_647 ||
        (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > maxDuration)) {
        return Response.json(ApiResponse.invalidParameter("Servicio o duración inválidos."), { status: 400 });
    }

    const where = { id, ...ownedService(user.id) };
    const service = await prisma.service.findFirst({
        where,
        select: { catalog: { select: { businessId: true } } }
    });
    if (!service) return Response.json(ApiResponse.notFound("Servicio no encontrado."), { status: 404 });
    const updated = await prisma.$transaction(async tx => {
        await lockCalendar(tx, service.catalog.businessId);
        await requireCommercialBusiness(user.id, service.catalog.businessId, tx);
        return tx.service.update({ where, data: { name, durationMinutes, ...pricing.data } });
    });
    return Response.json(ApiResponse.success("Servicio actualizado.", { service: updated }));
}

/** Soft delete: past appointments keep their service. Upcoming ones must be resolved first. */
async function handleDELETE(_req: Request, context: RouteContext<"/api/v1/service/[serviceId]">) {
    const user = await getCurrentUser();
    if (!user) return Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });
    const id = Number((await context.params).serviceId);
    if (!Number.isInteger(id) || id <= 0 || id > 2_147_483_647) {
        return Response.json(ApiResponse.invalidParameter("Servicio inválido."), { status: 400 });
    }
    const where = { id, ...ownedService(user.id) };
    const service = await prisma.service.findFirst({ where, select: { catalog: { select: { businessId: true } } } });
    if (!service) return Response.json(ApiResponse.notFound("Servicio no encontrado."), { status: 404 });
    const outcome = await prisma.$transaction(async tx => {
        // Booking takes the same lock and reads the service again inside it.
        await lockCalendar(tx, service.catalog.businessId);
        await requireCommercialBusiness(user.id, service.catalog.businessId, tx);
        const now = Date.now();
        const upcoming = await tx.appointment.count({
            where: { serviceId: id, ...activeReservation, OR: [
                { endsAt: { gt: new Date(now) } },
                { endsAt: null, dueDate: { gt: new Date(now - defaultDuration * 60_000) } }
            ] }
        });
        if (upcoming) return "reserved" as const;
        const { count } = await tx.service.updateMany({ where, data: { state: false } });
        return count ? "deleted" as const : "missing" as const;
    });
    if (outcome === "reserved") return Response.json(ApiResponse.error("Este servicio tiene citas próximas. Cancélalas o espera a que pasen antes de eliminarlo."), { status: 409 });
    if (outcome === "missing") return Response.json(ApiResponse.notFound("Servicio no encontrado."), { status: 404 });
    return Response.json(ApiResponse.success("Servicio eliminado.", null));
}

export const GET = apiEndpoint(handleGET, "service/[serviceId]", "GET");
export const PUT = apiEndpoint(handlePUT, "service/[serviceId]", "PUT");
export const DELETE = apiEndpoint(handleDELETE, "service/[serviceId]", "DELETE");
