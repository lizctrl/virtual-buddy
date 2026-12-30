import { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { apiEndpoint } from "@/app/lib/api/endpoint";
import { ApiResponse } from "@/app/lib/api/responses";
import { createCalendarFeed, personalEvent, type CalendarFeedEvent } from "@/app/lib/appointment-ics";
import { personName } from "@/app/lib/appointment-client";
import { feedTokenHash, validFeedToken } from "@/app/lib/calendar-feed";
import { ownerAuthorizationWhere } from "@/app/lib/commerce";
import { prisma } from "@/app/lib/db";

const pastDays = 90, maxEvents = 1000;

const activeAppointments = (scope: Prisma.AppointmentWhereInput) => prisma.appointment.findMany({
    // Leaving a cancelled booking out removes it from the subscribed calendar.
    where: { ...scope, state: true, status: { in: ["confirmed", "pending"] }, dueDate: { gte: new Date(Date.now() - pastDays * 86_400_000) } },
    // Latest first, so the cap can never hide upcoming bookings behind old ones.
    orderBy: [{ dueDate: "desc" }, { id: "desc" }],
    take: maxEvents,
    select: {
        id: true, status: true, dueDate: true, endsAt: true, flexibleSlotId: true,
        user: { select: { name: true, last_name: true } }, externalClient: { select: { name: true } },
        flexibleSlot: { select: { availability: { select: { mode: true } } } },
        service: { select: { name: true, catalog: { select: { business: { select: { name: true } } } } } }
    }
});
type Row = Awaited<ReturnType<typeof activeAppointments>>[number];
const schedule = (row: Row) => ({ status: row.status, startsAt: row.dueDate.toISOString(), endsAt: row.endsAt?.toISOString() ?? null });

/** The owner's agenda: one event per booking with the client's name, or one per group session with only its count. */
function businessEvents(rows: Row[]): CalendarFeedEvent[] {
    const groups = new Map<number, Row[]>();
    const events: CalendarFeedEvent[] = [];
    for (const row of rows) {
        const place = `${row.service.name} · ${row.service.catalog.business.name}`;
        if (row.flexibleSlotId && row.flexibleSlot?.availability.mode === "GROUP") {
            groups.set(row.flexibleSlotId, [...groups.get(row.flexibleSlotId) ?? [], row]);
        } else events.push({ key: `appointment-${row.id}`, title: `${personName(row)} · ${place}`, ...schedule(row) });
    }
    for (const [slotId, seats] of groups) events.push({
        key: `session-${slotId}`, ...schedule(seats[0]),
        title: `${seats.length} ${seats.length === 1 ? "reserva" : "reservas"} · ${seats[0].service.name} · ${seats[0].service.catalog.business.name}`,
        status: seats.some(row => row.status === "confirmed") ? "confirmed" : "pending"
    });
    return events;
}

/** Read by calendar apps without a session: the link grants its owner's bookings and the agenda of the businesses they may manage now. */
async function handleGET(request: NextRequest, context: RouteContext<"/api/v1/calendar-feed/[token]">) {
    const { token } = await context.params;
    const feed = validFeedToken(token) ? await prisma.calendarFeed.findFirst({
        where: { tokenHash: feedTokenHash(token), state: true, user: { state: true } }, select: { userId: true }
    }) : null;
    if (!feed) return Response.json(ApiResponse.notFound("Enlace de calendario no encontrado."), { status: 404 });

    const [business, personal] = await Promise.all([
        activeAppointments({ service: { catalog: { business: ownerAuthorizationWhere(feed.userId) } } }),
        activeAppointments({ userId: feed.userId })
    ]);
    const managed = new Set(business.map(row => row.id));
    const text = createCalendarFeed([
        ...businessEvents(business),
        ...personal.filter(row => !managed.has(row.id)).map(row => personalEvent({
            id: row.id, serviceName: row.service.name, businessName: row.service.catalog.business.name, ...schedule(row)
        }))
    ], new URL(request.url).origin);
    return new Response(text, { headers: {
        "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer"
    } });
}

export const GET = apiEndpoint(handleGET, "calendar-feed/[token]", "GET");
