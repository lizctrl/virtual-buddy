import type { Prisma } from "@prisma/client";
import { defaultDuration } from "./calendar";

export const reservedStatuses = ["confirmed", "pending"];
export const activeReservation = { state: true, status: { in: reservedStatuses } };

export async function calendarScope(db: Prisma.TransactionClient, businessId: number) {
    const business = await db.business.findUnique({ where: { id: businessId }, select: { ownerId: true } });
    return business?.ownerId
        ? { namespace: 67202, key: business.ownerId, businesses: { ownerId: business.ownerId } }
        : { namespace: 67201, key: businessId, businesses: { id: businessId } };
}

export function overlappingAppointments(from: Date, to: Date): Prisma.AppointmentWhereInput {
    return {
        ...activeReservation,
        dueDate: { lt: to },
        OR: [
            { endsAt: { gt: from } },
            { endsAt: null, dueDate: { gt: new Date(+from - defaultDuration * 60_000) } }
        ]
    };
}

export function overlappingSlots(from: Date, to: Date) {
    return { state: true, startsAt: { lt: to }, endsAt: { gt: from } };
}

export function publishedSlots(businesses: Prisma.BusinessWhereInput) {
    return {
        state: true,
        venue: { state: true, business: { ...businesses, state: true } },
        service: { state: true, catalog: { state: true } }
    } satisfies Prisma.FlexibleAvailabilityWhereInput;
}

export function overlaps(start: Date, end: Date, otherStart: Date, otherEnd: Date) {
    return start < otherEnd && end > otherStart;
}
