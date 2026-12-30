import { t } from "@/app/lib/i18n";
import type { Prisma } from "@prisma/client";
import { apiEndpoint } from "@/app/lib/api/endpoint";
import { rateDenied } from "@/app/lib/api/rate-limit";
import { ApiResponse } from "@/app/lib/api/responses";
import { isBookingSource, maxInternalNote, personName, plainName, validEmail } from "@/app/lib/appointment-client";
import { getCurrentUser } from "@/app/lib/auth";
import { sendBookingConfirmation } from "@/app/lib/booking-email";
import { findAccountByEmail, isBanned, knownClient, limitClientLookup, parseExternal, sameExternal, type NewExternal } from "@/app/lib/business-clients";
import { requireCommercialBusiness } from "@/app/lib/commerce";
import { bookingRefused, createAppointment, type BookingClient } from "@/app/lib/create-appointment";
import { prisma } from "@/app/lib/db";
import { validId } from "@/app/lib/flexible-schedule";

const invalid = (message: string) => Response.json(ApiResponse.invalidParameter(message), { status: 400 });

type Choice = { userId: number } | { email: string } | { externalId: number } | { external: NewExternal };
function parseClient(value: unknown): Choice | null {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    const client = value as Record<string, unknown>;
    if (client.type === "account") {
        if (client.userId !== undefined) return validId(client.userId) ? { userId: client.userId } : null;
        return typeof client.email === "string" && validEmail(client.email.trim()) ? { email: client.email } : null;
    }
    if (client.type !== "external") return null;
    if (client.id !== undefined) return validId(client.id) ? { externalId: client.id } : null;
    const external = parseExternal(client);
    return external && { external };
}

/** El negocio agenda una cita que acordó con su cliente. Usa el mismo camino que una reserva hecha por el cliente. */
async function handlePOST(request: Request, context: RouteContext<"/api/v1/business/[businessId]/appointments">) {
    const owner = await getCurrentUser();
    if (!owner) return Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });
    const businessId = Number((await context.params).businessId);
    const business = await prisma.business.findFirst({ where: { id: businessId, ownerId: owner.id, state: true }, select: { id: true } });
    if (!business) return Response.json(ApiResponse.notFound("Negocio no encontrado."), { status: 404 });

    const data = await request.json().catch(() => null);
    const { serviceId, slotId, venueId, source, internalNote, notify = true } = data ?? {};
    if (!validId(serviceId) || (slotId !== undefined && !validId(slotId)) || (venueId !== undefined && venueId !== null && !validId(venueId)) || typeof data?.dueDate !== "string") {
        return invalid("Selecciona un servicio y un horario válidos.");
    }
    const dueDate = new Date(data.dueDate);
    if (!Number.isFinite(+dueDate) || dueDate <= new Date()) return invalid("Selecciona un horario futuro.");
    const choice = parseClient(data.client);
    if (!choice) return invalid("Revisa los datos del cliente.");
    if (source !== undefined && source !== null && !isBookingSource(source)) return invalid("Elige por dónde llegó la cita.");
    if (internalNote !== undefined && (typeof internalNote !== "string" || internalNote.length > maxInternalNote)) return invalid(`La nota interna admite hasta ${maxInternalNote} caracteres.`);
    if (typeof notify !== "boolean") return invalid("Revisa los datos enviados.");
    if ("email" in choice) {
        const denied = await limitClientLookup(owner.id);
        if (denied) return rateDenied(denied);
    }

    const missingClient = { status: 404 as const, message: "No encontramos a ese cliente." };
    async function resolve(tx: Prisma.TransactionClient): Promise<BookingClient | { status: 403 | 404 | 409; message: string }> {
        if ("userId" in choice! || "email" in choice!) {
            const account = "email" in choice ? await findAccountByEmail(tx, choice.email, owner!.id)
                // Un número de cuenta solo sirve para clientes que el negocio ya conoce.
                : await tx.user.findFirst({ where: { id: choice.userId, NOT: { id: owner!.id }, ...knownClient(businessId) }, select: { id: true, name: true, last_name: true } });
            if (!account) return missingClient;
            if (await isBanned(tx, businessId, account.id)) return { status: 403, message: "Bloqueaste a este cliente. Desbloquéalo para agendarle una cita." };
            return { userId: account.id, name: personName({ user: account }) };
        }
        if ("externalId" in choice!) {
            const existing = await tx.externalClient.findFirst({ where: { id: choice.externalId, businessId, state: true } });
            return existing ? { externalClientId: existing.id, name: existing.name } : missingClient;
        }
        const { external } = choice as { external: NewExternal };
        const same = sameExternal(await tx.externalClient.findMany({ where: { businessId, state: true, OR: [{ phone: { not: null } }, { email: { not: null } }] } }), external);
        if (same) return { externalClientId: same.id, name: same.name };
        if (slotId !== undefined) {
            // En una sesión grupal hay cupo para otra persona, así que un envío repetido no chocaría con el horario.
            const seats = await tx.appointment.findMany({
                where: { flexibleSlotId: slotId, state: true, status: { in: ["confirmed", "pending"] }, externalClient: { businessId } }, select: { externalClient: { select: { name: true } } }
            });
            if (seats.some(row => plainName(row.externalClient!.name) === plainName(external.name))) {
                return { status: 409, message: "Ya hay una persona con ese nombre en esta sesión. Si es otra, agrega su apellido." };
            }
        }
        return { name: external.name, create: async db => (await db.externalClient.create({ data: { ...external, businessId } })).id };
    }

    let notified = false;
    const result = await createAppointment({
        serviceId, businessId, dueDate, slotId, venueId,
        prepare: async tx => {
            await requireCommercialBusiness(owner.id, businessId, tx);
            const client = await resolve(tx);
            if ("status" in client) return client;
            notified = !!client.userId && notify;
            return { client, data: details => ({
                origin: "OWNER_MANUAL", createdById: owner.id, bookingSource: source ?? null, internalNote: internalNote?.trim() || null,
                // El aviso es del cliente; para quien agendó ya está leído. La nota interna nunca va en el texto.
                ...(notified && { notifications: { create: { title: "Cita agendada por el negocio", content: details, states: { create: { userId: owner.id, readAt: new Date() } } } } })
            }) };
        }
    });
    if (result.status !== 201) return bookingRefused(result);

    const { appointment, describe, service } = result;
    const account = notified ? await prisma.user.findUnique({ where: { id: appointment.userId! }, select: { email: true } }) : null;
    // Solo a cuentas de Virtual Buddy: un cliente externo no aceptó recibir correos nuestros.
    const email = account ? await sendBookingConfirmation(appointment.id, [account.email],
        () => `${t("{business} ha agendado una cita para ti.", { business: service.catalog.business.name })}\n\n${describe()}`) : null;
    const { id, dueDate: startsAt, endsAt, status, venue } = appointment;
    return Response.json(ApiResponse.success("Cita agendada.", { appointment: { id, dueDate: startsAt, endsAt, status, venue }, notified, email }), { status: 201 });
}

export const POST = apiEndpoint(handlePOST, "business/[businessId]/appointments", "POST");
