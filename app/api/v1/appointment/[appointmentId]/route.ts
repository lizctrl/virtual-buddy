import { t } from "@/app/lib/i18n";
import { inLocale } from "@/app/lib/i18n/server";
import { ownerAuthorizationWhere, requireCommercialBusiness } from "@/app/lib/commerce";
import { apiEndpoint } from "@/app/lib/api/endpoint";
/// api/appointment/[appointmentId]? service=true

import { parseBoolean } from "@/app/lib/api/boolean";
import { ApiResponse } from "@/app/lib/api/responses";
import { getCurrentUser } from "@/app/lib/auth";
import { sendBookingCancellation, sendBookingReschedule } from "@/app/lib/booking-email";
import { findReservableSlot, lockCalendar, visibleAppointments, withSessions } from "@/app/lib/booking";
import { defaultDuration, formatAppointment } from "@/app/lib/calendar";
import { personName } from "@/app/lib/appointment-client";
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
            priceAmount: true,
            currency: true,
            venue: { select: venueSummary },
            state: true,
            notifications: true,
            service: service
        }
    });
}

const cancellationContext = {
    user: { select: { name: true, last_name: true, email: true } },
    externalClient: { select: { name: true } },
    service: { select: { name: true, catalog: { select: { businessId: true, business: { select: { name: true, owner: { select: { email: true } } } } } } } }
} satisfies Prisma.AppointmentSelect;
type CancellationContext = Prisma.AppointmentGetPayload<{ select: typeof cancellationContext }>;

// No notes or contact details: both parties get the same data, each in their language.
const cancellationDetails = ({ service, ...person }: CancellationContext, dueDate: Date) =>
    `${personName(person)} · ${service.name} · ${service.catalog.business.name}\n${t("{date} (hora de Costa Rica)", { date: formatAppointment(dueDate) })}`;

/** Runs after the commit: a failed email never undoes the cancellation. */
async function cancelledResponse(appointment: { id: number }, recipients: string[], write: () => string) {
    const email = await sendBookingCancellation(appointment.id, recipients, write);
    return Response.json(ApiResponse.success("Cita cancelada", { appointment, email }));
}

const appointmentStatuses = ["confirmed", "rejected", "cancelled"];

async function handlePUT(req: NextRequest, context: RouteContext<"/api/v1/appointment/[appointmentId]">) {
    const data = await req.json().catch(() => null);
    return updateAppointment(context, data?.status, data?.dueDate, data?.slotId, data?.reason);
}

async function handleDELETE(_req: NextRequest, context: RouteContext<"/api/v1/appointment/[appointmentId]">) {
    return updateAppointment(context, "cancelled", undefined, undefined, undefined, true);
}

async function updateAppointment(
    context: RouteContext<"/api/v1/appointment/[appointmentId]">,
    status: unknown,
    date?: unknown,
    slotId?: unknown,
    reasonText?: unknown,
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
        (reasonText !== undefined && (typeof reasonText !== "string" || reasonText.length > 500)) ||
        (status === undefined && !dueDate)) {
        return Response.json(ApiResponse.invalidParameter("Cita, estado u horario inválido."), { status: 400 });
    }

    // Written for the client: the same reason reaches both parties.
    const written = typeof reasonText === "string" ? reasonText.trim() : "";
    const reason = () => written ? `\n${t("Motivo: {reason}", { reason: written })}` : "";

    const where = {
        id, state: true, service: { catalog: { business: { ownerId: user.id, state: true } } }
    };
    const appointment = await prisma.appointment.findFirst({
        where,
        select: cancellationContext
    });
    if (!appointment) {
        return clientMayCancel ? cancelOwnAppointment(id, user.id)
            : Response.json(ApiResponse.notFound("Cita no encontrada."), { status: 404 });
    }
    const { businessId } = appointment.service.catalog;

    const result = await prisma.$transaction(async tx => {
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
            slotId, userId: current.userId, externalClientId: current.externalClientId, excludedId: id
        }) : null;
        if (dueDate && !slot) {
            return Response.json(ApiResponse.error("Ese horario ya no está disponible."), { status: 409 });
        }

        const cancelled = nextStatus === "cancelled";
        const details = () => cancellationDetails(appointment, current.dueDate);
        const change = slot && dueDate
            ? () => `${personName(appointment)} · ${appointment.service.name} · ${appointment.service.catalog.business.name}\n${t("Antes: {date}", { date: formatAppointment(current.dueDate) })}\n${t("Ahora: {date} (hora de Costa Rica)", { date: formatAppointment(dueDate) })}${slot.venue ? `\n${t("Lugar: {name}", { name: slot.venue.name })}` : ""}`
            : null;
        const title = cancelled ? "Cita cancelada" : change ? "Cita reprogramada" : "Cita actualizada";
        // Lo guardado queda en español; las mismas funciones escriben cada correo en el idioma de quien lo recibe.
        const content = inLocale("es", () => cancelled ? `El negocio canceló la reserva #${id}.${reason()}\n${details()}`
            : change ? `El negocio reprogramó la reserva #${id}.${reason()}\n${change()}` : `Se actualizó la reserva #${id}.`);
        const updated = await tx.appointment.update({
            where: { id },
            data: {
                status: nextStatus, updatedById: user.id,
                ...(slot && dueDate && { dueDate, endsAt: new Date(slot.endsAt), flexibleSlotId: slot.id, venueId: slot.venue?.id ?? null }),
                notifications: { create: { title, content } }
            },
            include: { notifications: { orderBy: { id: "asc" } }, service: true }
        });
        return { appointment: updated, title, details: cancelled ? details : null, change };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
    if (result instanceof Response) return result;
    // Un cliente externo no recibe avisos: quien administra le confirma por su cuenta y la respuesta no habla de correos.
    if (!appointment.user) return Response.json(ApiResponse.success(result.title, { appointment: result.appointment }));
    const recipients = [appointment.user.email, user.email];
    const { change, details } = result;
    if (change) {
        // A booking can move several times: each notice has its own email.
        const email = await sendBookingReschedule(id, result.appointment.notifications.at(-1)!.id, recipients,
            () => `${t("El negocio reprogramó la cita.")}${reason()}\n\n${change()}`);
        return Response.json(ApiResponse.success(result.title, { appointment: result.appointment, email }));
    }
    if (!details) return Response.json(ApiResponse.success(result.title, { appointment: result.appointment }));
    return cancelledResponse(result.appointment, recipients, () => `${t("El negocio canceló la cita.")}${reason()}\n\n${details()}`);
}

/** The client may only cancel, only their own reservation, and only before it starts. */
async function cancelOwnAppointment(id: number, userId: number) {
    const where = { id, userId, state: true };
    const select = { id: true, status: true, dueDate: true };
    const own = await prisma.appointment.findFirst({
        where,
        select: cancellationContext
    });
    if (!own) return Response.json(ApiResponse.notFound("Cita no encontrada."), { status: 404 });

    const result = await prisma.$transaction(async tx => {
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
        const details = () => cancellationDetails(own, current.dueDate);
        const appointment = await tx.appointment.update({
            where: { id },
            data: {
                status: "cancelled", updatedById: userId,
                notifications: { create: { title: "Cita cancelada", content: `El cliente canceló la reserva #${id}.\n${inLocale("es", details)}` } }
            },
            select
        });
        return { appointment, details };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
    if (result instanceof Response) return result;
    const owner = own.service.catalog.business.owner?.email;
    return cancelledResponse(result.appointment, [...(own.user ? [own.user.email] : []), ...(owner ? [owner] : [])],
        () => `${t("El cliente canceló la cita.")}\n\n${result.details()}`);
}

export const GET = apiEndpoint(handleGET, "appointment/[appointmentId]", "GET");
export const PUT = apiEndpoint(handlePUT, "appointment/[appointmentId]", "PUT");
export const DELETE = apiEndpoint(handleDELETE, "appointment/[appointmentId]", "DELETE");
