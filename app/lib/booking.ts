import { Prisma } from "@prisma/client";
import { toClosingString, toTimeString } from "@/app/lib/api/times";
import { calendarDate, calendarDays, calendarInstant, defaultDuration, dayKey, parseDay, weekDays } from "@/app/lib/calendar";
import { prisma } from "@/app/lib/db";

import { activeReservation, calendarScope, overlappingAppointments, overlappingSlots, overlaps, publishedSlots } from "./calendar-conflicts";
import { isManaged, venueSummary, type BookingSlot } from "./flexible-schedule";
import { commerceBusinessWhere, ownerAuthorizationWhere } from "./commerce";
import { publicBusinessWhere } from "./public-business";

const dayLength = 24 * 60 * 60_000;

const activeService = {
    state: true,
    catalog: { state: true, business: { state: true } }
} satisfies Prisma.ServiceWhereInput;

export function ownedService(userId: number) {
    return {
        ...activeService,
        catalog: { state: true, business: { ...ownerAuthorizationWhere(userId), AND: [commerceBusinessWhere()] } }
    };
}

/** Solo para quien administra el negocio. Omitir donde también lee el cliente. */
export const privateAppointmentFields = { internalNote: true, bookingSource: true, origin: true, createdById: true, updatedById: true } as const;

export function visibleAppointments(userId: number) {
    return {
        OR: [
            { userId },
            { service: { catalog: { business: ownerAuthorizationWhere(userId) } } }
        ]
    } satisfies Prisma.AppointmentWhereInput;
}

// Session metadata for appointments the caller may already see: two queries per page, no participant data.
// Slot and configuration are read without state filters so retired services keep their history.
export async function withSessions<T extends { flexibleSlotId: number | null }>(rows: T[]) {
    const ids = [...new Set(rows.flatMap(row => row.flexibleSlotId ?? []))];
    const [slots, seats] = ids.length ? await Promise.all([
        prisma.flexibleSlot.findMany({
            where: { id: { in: ids } },
            select: { id: true, startsAt: true, endsAt: true, availability: { select: { mode: true, capacity: true } } }
        }),
        prisma.appointment.groupBy({
            by: ["flexibleSlotId"],
            where: { flexibleSlotId: { in: ids }, ...activeReservation },
            _count: { _all: true }
        })
    ]) : [[], []];
    const occupied = new Map(seats.map(row => [row.flexibleSlotId, row._count._all]));
    const sessions = new Map(slots.map(({ id, startsAt, endsAt, availability: { mode, capacity } }) => {
        const taken = occupied.get(id) ?? 0;
        return [id, {
            id, mode, capacity, occupied: taken, remaining: Math.max(0, capacity - taken),
            startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString()
        }];
    }));
    return rows.map(row => ({
        ...row, session: row.flexibleSlotId === null ? null : sessions.get(row.flexibleSlotId) ?? null
    }));
}

// Reserve time across the professional’s businesses.
export async function lockCalendar(db: Prisma.TransactionClient, businessId: number) {
    const { namespace, key } = await calendarScope(db, businessId);
    if (namespace === 67202) return lockProfessionalCalendar(db, key);
    await db.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(67201, ${key}::int)`;
}

export async function lockProfessionalCalendar(db: Prisma.TransactionClient, ownerId: number) {
    await db.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(67202, ${ownerId}::int)`;
}

export async function findBookingService(db: Prisma.TransactionClient, id: number) {
    return db.service.findFirst({
        where: { id, ...activeService, catalog: { state: true, business: publicBusinessWhere() } },
        select: {
            id: true,
            name: true,
            durationMinutes: true,
            priceAmount: true, currency: true,
            catalog: { select: {
                name: true,
                business: { select: { id: true, name: true, coverColor: true, logoVersion: true, owner: { select: { email: true } } } }
            } }
        }
    });
}

type BookingCandidate = Omit<BookingSlot, "startsAt" | "endsAt" | "remaining" | "capacity"> & {
    startsAt: Date; endsAt: Date; capacity: number;
};

/** Una persona ocupa un solo cupo por sesión. Dos citas sin cuenta no son de la misma persona por eso. */
const sameClient = (row: { userId: number | null; externalClientId: number | null }, client: { userId?: number | null; externalClientId?: number | null }) =>
    row.userId !== null ? row.userId === client.userId : row.externalClientId !== null && row.externalClientId === client.externalClientId;

async function availableSlots(
    db: Prisma.TransactionClient, serviceId: number, businessId: number, from: Date, days: number, durationMinutes: number,
    request?: { slotId?: number; userId?: number | null; externalClientId?: number | null; excludedId?: number }
) {
    const now = new Date();
    const today = parseDay(calendarDate(now))!;
    const until = new Date(Math.min(+from + days * dayLength, +today + calendarDays * dayLength));
    if (from >= until || until <= today) return [];
    const begin = calendarInstant(dayKey(from), "00:00");
    const end = calendarInstant(dayKey(until), "00:00");
    const range = overlappingSlots(begin, end);
    const { businesses } = await calendarScope(db, businessId);
    const [hours, exceptions, blocks, appointments, fixedSlots, replacements, openReplacements] = await Promise.all([
        db.workingHours.findMany({
            where: { serviceId, state: true },
            include: { venue: { select: { ...venueSummary, state: true } } },
            orderBy: { id: "asc" }
        }),
        db.availability.findMany({
            where: { serviceId, state: true, date: { gte: from, lt: until } },
            include: { venue: { select: { ...venueSummary, state: true } } }
        }),
        db.scheduleBlock.findMany({ where: { businessId, ...range } }),
        db.appointment.findMany({
            where: {
                ...overlappingAppointments(begin, end),
                ...(request?.excludedId !== undefined && { id: { not: request.excludedId } }),
                service: { catalog: { business: businesses } }
            },
            select: { flexibleSlotId: true, userId: true, externalClientId: true, dueDate: true, endsAt: true }
        }),
        db.flexibleSlot.findMany({
            where: { ...range, availability: publishedSlots(businesses) },
            select: { id: true, startsAt: true, endsAt: true, availability: { select: {
                serviceId: true, capacity: true, mode: true, durationMinutes: true,
                venue: { select: { ...venueSummary, businessId: true } }
            } } }
        }),
        db.flexibleAvailability.findMany({
            where: { ...publishedSlots({ id: businessId }), replacesWeekly: true, date: { gte: from, lt: until } },
            select: { date: true }
        }),
        db.availability.findMany({
            where: {
                state: true, status: "available", replacesWeekly: true, date: { gte: from, lt: until },
                service: { state: true, catalog: { state: true, businessId } }, OR: [{ venueId: null }, { venue: { state: true } }]
            },
            select: { date: true }
        })
    ]);
    const reserved = appointments.map(row => ({
        ...row, endsAt: row.endsAt ?? new Date(+row.dueDate + defaultDuration * 60_000)
    }));
    const replacesWeekly = new Set([...replacements, ...openReplacements].map(row => dayKey(row.date)));
    const managed = hours.some(isManaged);
    const length = durationMinutes * 60_000;
    const result = new Map<number, BookingSlot>();

    for (let day = Math.max(+from, +today); day < +until; day += dayLength) {
        const date = new Date(day);
        const key = dayKey(date);
        const dayStart = calendarInstant(key, "00:00");
        const dayEnd = new Date(+dayStart + dayLength);
        const dated = exceptions.filter(row => dayKey(row.date) === key);
        const closed = [
            ...blocks,
            ...dated.filter(row => row.status !== "available").map(row => ({
                startsAt: calendarInstant(key, toTimeString(row.startTime)),
                endsAt: calendarInstant(key, toClosingString(row.endTime))
            }))
        ].filter(item => overlaps(dayStart, dayEnd, item.startsAt, item.endsAt));
        const booked = reserved.filter(row => overlaps(dayStart, dayEnd, row.dueDate, row.endsAt));
        const fixed = fixedSlots.filter(slot => overlaps(dayStart, dayEnd, slot.startsAt, slot.endsAt));
        const candidates: BookingCandidate[] = [];
        if (!request || request.slotId === undefined) {
            const windows = [
                ...hours.filter(row => !replacesWeekly.has(key) &&
                    (!managed || isManaged(row)) && row.venue?.state !== false &&
                    row.weekDay.toLowerCase() === weekDays[date.getUTCDay()].toLowerCase()),
                ...dated.filter(row => row.status === "available" && row.venue?.state !== false)
            ];
            if (Number.isFinite(length) && length > 0) {
                for (const window of windows) {
                    const start = +calendarInstant(key, toTimeString(window.startTime));
                    const end = +calendarInstant(key, toClosingString(window.endTime));
                    const venue = window.venue;
                    for (let at = start; at + length <= end; at += length) {
                        candidates.push({
                            id: null, startsAt: new Date(at), endsAt: new Date(at + length),
                            mode: null, capacity: 1, durationMinutes,
                            venue: venue ? { id: venue.id, name: venue.name, address: venue.address, information: venue.information } : null
                        });
                    }
                }
            }
        }
        if (!request || request.slotId !== undefined) {
            for (const { id, startsAt, endsAt, availability } of fixed) {
                if (availability.serviceId !== serviceId || availability.venue.businessId !== businessId ||
                    (request && id !== request.slotId)) continue;
                const { id: venueId, name, address, information } = availability.venue;
                candidates.push({
                    id, startsAt, endsAt, venue: { id: venueId, name, address, information },
                    capacity: availability.capacity, mode: availability.mode, durationMinutes: availability.durationMinutes
                });
            }
        }

        for (const { startsAt, endsAt, capacity, ...slot } of candidates) {
            if (startsAt <= now || result.has(+startsAt) ||
                closed.some(row => overlaps(startsAt, endsAt, row.startsAt, row.endsAt)) ||
                fixed.some(row => row.id !== slot.id && overlaps(startsAt, endsAt, row.startsAt, row.endsAt))) continue;
            const seats = slot.id === null ? [] : booked.filter(row => row.flexibleSlotId === slot.id);
            if (seats.length >= capacity || (request && seats.some(row => sameClient(row, request))) ||
                booked.some(row => (slot.id === null || row.flexibleSlotId !== slot.id) &&
                    overlaps(startsAt, endsAt, row.dueDate, row.endsAt))) continue;
            result.set(+startsAt, {
                ...slot, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), capacity, remaining: capacity - seats.length
            });
        }
    }
    return [...result.values()].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export async function listBookingStarts(serviceId: number) {
    const service = await findBookingService(prisma, serviceId);
    if (!service) return null;
    const { business } = service.catalog;
    const slots = await availableSlots(
        prisma, serviceId, business.id, parseDay(calendarDate(new Date()))!, calendarDays, service.durationMinutes
    );
    return {
        service: { id: service.id, name: service.name, durationMinutes: service.durationMinutes, business: business.name, businessId: business.id, coverColor: business.coverColor, logoVersion: business.logoVersion, priceAmount: service.priceAmount?.toString() ?? null, currency: service.currency },
        starts: slots.map(slot => slot.startsAt),
        slots
    };
}

// Minutes a client can still book per day, today included. Services share one agenda, so an hour
// offered by several of them counts once; a group session with someone booked is not free time.
export async function listFreeTime(businessId: number, days: number) {
    const today = parseDay(calendarDate(new Date()))!;
    const services = await prisma.service.findMany({
        where: { state: true, catalog: { businessId, state: true } }, select: { id: true, durationMinutes: true }
    });
    const slots: BookingSlot[] = [];
    for (const { id, durationMinutes } of services) {
        slots.push(...await availableSlots(prisma, id, businessId, today, days, durationMinutes));
    }
    const free = slots.filter(slot => slot.remaining === slot.capacity)
        .map(slot => ({ start: Date.parse(slot.startsAt), end: Date.parse(slot.endsAt) }))
        .sort((a, b) => a.start - b.start);
    const minutes = new Map<string, number>();
    let reached = 0;
    for (const { start, end } of free) {
        const from = Math.max(start, reached);
        if (end <= from) continue;
        const key = calendarDate(new Date(start));
        minutes.set(key, (minutes.get(key) ?? 0) + (end - from) / 60_000);
        reached = end;
    }
    return Array.from({ length: days }, (_, index) => {
        const date = dayKey(new Date(+today + index * dayLength));
        return { date, minutes: Math.round(minutes.get(date) ?? 0) };
    });
}

export async function findReservableSlot(
    db: Prisma.TransactionClient,
    booking: { businessId: number; serviceId: number; dueDate: Date; durationMinutes: number;
        slotId?: number; venueId?: number | null; userId?: number | null; externalClientId?: number | null; excludedId?: number }
) {
    const { businessId, serviceId, dueDate, durationMinutes, venueId } = booking;
    const day = parseDay(calendarDate(dueDate));
    if (!day) return undefined;
    const candidates = await availableSlots(db, serviceId, businessId, day, 1, durationMinutes, booking);
    return candidates.find(slot => slot.startsAt === dueDate.toISOString() &&
        (venueId === undefined || (slot.venue?.id ?? null) === venueId));
}
