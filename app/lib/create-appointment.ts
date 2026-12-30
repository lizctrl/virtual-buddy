import { Prisma } from "@prisma/client";
import { ApiResponse } from "@/app/lib/api/responses";
import { findBookingService, findReservableSlot, lockCalendar } from "@/app/lib/booking";
import { formatAppointment } from "@/app/lib/calendar";
import { prisma } from "@/app/lib/db";
import { t } from "@/app/lib/i18n";
import { inLocale } from "@/app/lib/i18n/server";

type Service = NonNullable<Awaited<ReturnType<typeof findBookingService>>>;
type Tx = Prisma.TransactionClient;
type Data = Omit<Prisma.AppointmentUncheckedCreateInput, "userId" | "externalClientId" | "serviceId" | "status" | "dueDate" | "endsAt" | "flexibleSlotId" | "venueId" | "priceAmount" | "currency">;

export interface BookingClient {
    userId?: number; externalClientId?: number; name: string;
    /** Un cliente nuevo se guarda solo cuando el horario ya está asegurado. */ create?: (tx: Tx) => Promise<number>;
}
type Refusal = { status: 403 | 404 | 409; message: string };

export const bookingRefused = ({ status, message }: Refusal) => Response.json(
    status === 404 ? ApiResponse.notFound(message) : status === 403 ? ApiResponse.unauthorized(message) : ApiResponse.error(message), { status });

const taken = "Ese horario ya no está disponible. Elige otro.";

/**
 * Único lugar que crea citas, las reserve el cliente o las agende el negocio: mismo bloqueo, mismas reglas
 * de disponibilidad y mismo precio. `prepare` corre dentro de la transacción y decide para quién es la cita.
 */
export async function createAppointment({ serviceId, businessId, dueDate, slotId, venueId, prepare }: {
    serviceId: number; /** Exige que el servicio sea de este negocio. */ businessId?: number; dueDate: Date; slotId?: number; venueId?: number | null;
    prepare: (tx: Tx, service: Service) => Promise<Refusal | { client: BookingClient; data: (details: string) => Data }>;
}) {
    const missing: Refusal = { status: 404, message: "Servicio no encontrado." };
    const service = await findBookingService(prisma, serviceId);
    if (!service?.catalog.business.owner || (businessId !== undefined && service.catalog.business.id !== businessId)) return missing;
    const { business } = service.catalog;

    return prisma.$transaction(async tx => {
        await lockCalendar(tx, business.id);
        const current = await findBookingService(tx, serviceId);
        if (!current?.catalog.business.owner || current.catalog.business.id !== business.id) return missing;
        const prepared = await prepare(tx, current);
        if ("status" in prepared) return prepared;
        const { client, data } = prepared;

        const slot = await findReservableSlot(tx, {
            businessId: business.id, serviceId, dueDate, durationMinutes: current.durationMinutes, slotId, venueId,
            userId: client.userId, externalClientId: client.externalClientId
        });
        if (!slot) return { status: 409, message: taken } satisfies Refusal;

        const location = slot.venue ? ` · ${slot.venue.name}${slot.venue.address ? `, ${slot.venue.address}` : ""}` : "";
        const describe = () => `${client.name} · ${current.name} · ${business.name}${location}\n${t("{date} (hora de Costa Rica)", { date: formatAppointment(dueDate) })} · ${slot.durationMinutes} min`;
        // Lo guardado queda en español; `describe` lo escribe en el idioma de cada correo.
        const details = inLocale("es", describe);
        const appointment = await tx.appointment.create({
            data: {
                ...data(details),
                ...(client.userId ? { userId: client.userId } : { externalClientId: client.externalClientId ?? await client.create!(tx) }),
                serviceId, status: "confirmed",
                // El precio viene del servicio dentro del bloqueo, nunca de quien reserva.
                priceAmount: current.priceAmount, currency: current.currency,
                dueDate, endsAt: new Date(slot.endsAt), flexibleSlotId: slot.id, venueId: slot.venue?.id
            }
        });
        return { status: 201 as const, appointment: { ...appointment, venue: slot.venue }, describe, ownerEmail: current.catalog.business.owner.email, service: current };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
}
