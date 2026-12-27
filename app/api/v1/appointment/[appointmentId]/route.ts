import { ownerAuthorizationWhere, requireCommercialBusiness } from "@/app/lib/commerce";
import { apiEndpoint } from "@/app/lib/api/endpoint";
/// api/appointment/[appointmentId]? service=true

import { parseBoolean } from "@/app/lib/api/boolean";
import { ApiResponse } from "@/app/lib/api/responses";
import { getCurrentUser } from "@/app/lib/auth";
import { findReservableSlot, lockCalendar, visibleAppointments, withSessions } from "@/app/lib/booking";
import { defaultDuration, formatAppointment } from "@/app/lib/calendar";
import { validId } from "@/app/lib/flexible-schedule";
import { venueSummary } from "@/app/lib/flexible-schedule";
import { prisma } from "@/app/lib/db";
import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

async function handleGET(req: NextRequest, { params }: { params: Promise<{ appointmentId: string }> }) {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
        return NextResponse.json(
            ApiResponse.unauthenticated("User not authenticated"),
            { status: 401 }
        );
    }
    const { appointmentId } = await params
    if (!appointmentId) {
        return NextResponse.json(
            ApiResponse.missingParameter("Missing appointmentId parameter"),
            { status: 400 }
        );
    }

    const id = Number(appointmentId);
    if (!Number.isInteger(id) || id <= 0) {
        return NextResponse.json(
            ApiResponse.invalidParameter("Invalid appointmentId parameter"),
            { status: 400 }
        );
    }

    const searchParams = req.nextUrl.searchParams;
    // booleans
    const serviceResult = parseBoolean(searchParams, "service");
    if (!serviceResult.success) {
        return NextResponse.json(
            ApiResponse.invalidParameter(serviceResult.error),
            { status: 400 }
        );
    }

    const service = serviceResult.value ?? false;

    // database
    const row = await getAppointment(id, currentUser.id, service);
    if (!row) {
        return NextResponse.json(
            ApiResponse.notFound("Appointment not found"),
            { status: 404 }
        );
    }
    const [appointment] = await withSessions([row]);

    return NextResponse.json(
        ApiResponse.success("Appointment retrieved successfully", { appointment }),
        { status: 200 }
    );
}
async function getAppointment(
    appointmentId: number,
    userId: number,
    service = false
) {
    return prisma.appointment.findUnique({
        where: {
            id: appointmentId,
            state: true,
            ...visibleAppointments(userId)
        },
        select: {
            id: true,
            createdAt: true,
            updatedAt: true,
            userId: true,
            serviceId: true,
            status: true,
            dueDate: true,
            endsAt: true,
            flexibleSlotId: true,
            venue: { select: venueSummary },
            state: true,
            notifications: true,
            service: service
        }
    });
}

const appointmentStatuses = ["confirmed", "rejected", "cancelled"];

async function handlePUT(req: NextRequest, context: RouteContext<"/api/v1/appointment/[appointmentId]">) {
    const data = await req.json().catch(() => null);
    return updateAppointment(context, data?.status, data?.dueDate, data?.slotId);
}

async function handleDELETE(_req: NextRequest, context: RouteContext<"/api/v1/appointment/[appointmentId]">) {
    return updateAppointment(context, "cancelled", undefined, undefined, true);
}

async function updateAppointment(
    context: RouteContext<"/api/v1/appointment/[appointmentId]">,
    status: unknown,
    date?: unknown,
    slotId?: unknown,
    clientMayCancel = false
) {
    const user = await getCurrentUser();
    if (!user) return Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });
    const id = Number((await context.params).appointmentId);
    const dueDate = typeof date === "string" ? new Date(date) : null;
    if (!Number.isInteger(id) || id <= 0 || id > 2_147_483_647 ||
        (status !== undefined && (typeof status !== "string" || !appointmentStatuses.includes(status))) ||
        (date !== undefined && (!dueDate || !Number.isFinite(+dueDate) || dueDate <= new Date())) ||
        (slotId !== undefined && (!dueDate || !validId(slotId))) ||
        (status === undefined && !dueDate)) {
        return Response.json(ApiResponse.invalidParameter("Cita, estado u horario inválido."), { status: 400 });
    }

    const where = {
        id, state: true, service: { catalog: { business: { ownerId: user.id, state: true } } }
    };
    const appointment = await prisma.appointment.findFirst({
        where,
        select: { service: { select: { catalog: { select: { businessId: true } } } } }
    });
    if (!appointment) {
        return clientMayCancel ? cancelOwnAppointment(id, user.id)
            : Response.json(ApiResponse.notFound("Cita no encontrada."), { status: 404 });
    }
    const { businessId } = appointment.service.catalog;

    return prisma.$transaction(async tx => {
        await lockCalendar(tx, businessId);
        const authorizedBusiness = await tx.business.findFirst({ where: { id: businessId, AND: [ownerAuthorizationWhere(user.id)] }, select: { id: true } });
        if (!authorizedBusiness) return Response.json(ApiResponse.notFound("Negocio no autorizado."), { status: 404 });
        if (dueDate) await requireCommercialBusiness(user.id, businessId, tx);
        const current = await tx.appointment.findFirst({ where });
        if (!current) return Response.json(ApiResponse.notFound("Cita no encontrada."), { status: 404 });

        const nextStatus = typeof status === "string" ? status : current.status;
        if (!dueDate && nextStatus === current.status) {
            return Response.json(ApiResponse.success("Cita actualizada.", { appointment: current }));
        }
        const active = ["confirmed", "pending"].includes(current.status);
        if (!active || (dueDate && !["confirmed", "pending"].includes(nextStatus))) {
            return Response.json(ApiResponse.error("La cita ya está cerrada o no se puede mover."), { status: 409 });
        }

        const duration = current.endsAt
            ? (+current.endsAt - +current.dueDate) / 60_000
            : defaultDuration;
        const slot = dueDate ? await findReservableSlot(tx, {
            businessId, serviceId: current.serviceId, dueDate, durationMinutes: duration,
            slotId, userId: current.userId, excludedId: id
        }) : null;
        if (dueDate && !slot) {
            return Response.json(ApiResponse.error("Ese horario ya no está disponible."), { status: 409 });
        }

        const title = nextStatus === "cancelled" ? "Cita cancelada" : "Cita actualizada";
        const updated = await tx.appointment.update({
            where: { id },
            data: {
                status: nextStatus,
                ...(slot && dueDate && { dueDate, endsAt: new Date(slot.endsAt), flexibleSlotId: slot.id, venueId: slot.venue?.id ?? null }),
                notifications: { create: { title, content: `Se actualizó la reserva #${id}.` } }
            },
            include: { notifications: true, service: true }
        });
        return Response.json(ApiResponse.success(title, { appointment: updated }));
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
}

/** The client may only cancel, only their own reservation, and only before it starts. */
async function cancelOwnAppointment(id: number, userId: number) {
    const where = { id, userId, state: true };
    const select = { id: true, status: true, dueDate: true };
    const own = await prisma.appointment.findFirst({
        where,
        select: {
            user: { select: { name: true, last_name: true } },
            service: { select: { name: true, catalog: { select: { businessId: true, business: { select: { name: true } } } } } }
        }
    });
    if (!own) return Response.json(ApiResponse.notFound("Cita no encontrada."), { status: 404 });

    return prisma.$transaction(async tx => {
        // Same lock as booking: status, start time and seats are read after any concurrent change.
        await lockCalendar(tx, own.service.catalog.businessId);
        const current = await tx.appointment.findFirst({ where, select });
        if (!current) return Response.json(ApiResponse.notFound("Cita no encontrada."), { status: 404 });
        // A repeated request gets the same answer and does not notify twice.
        if (current.status === "cancelled") {
            return Response.json(ApiResponse.success("Cita cancelada", { appointment: current }));
        }
        if (!["confirmed", "pending"].includes(current.status)) {
            return Response.json(ApiResponse.error("La cita ya está cerrada o no se puede mover."), { status: 409 });
        }
        if (current.dueDate <= new Date()) {
            return Response.json(ApiResponse.error("La cita ya empezó y no se puede cancelar. Comunícate con el negocio."), { status: 409 });
        }
        const details = `${own.user.name} ${own.user.last_name} · ${own.service.name} · ${own.service.catalog.business.name}\n${formatAppointment(current.dueDate)} (hora de Costa Rica)`;
        const appointment = await tx.appointment.update({
            where: { id },
            data: {
                status: "cancelled",
                notifications: { create: { title: "Cita cancelada", content: `El cliente canceló la reserva #${id}.\n${details}` } }
            },
            select
        });
        return Response.json(ApiResponse.success("Cita cancelada", { appointment }));
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
}

export const GET = apiEndpoint(handleGET, "appointment/[appointmentId]", "GET");
export const PUT = apiEndpoint(handlePUT, "appointment/[appointmentId]", "PUT");
export const DELETE = apiEndpoint(handleDELETE, "appointment/[appointmentId]", "DELETE");
