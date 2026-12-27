import { NextRequest } from "next/server";
import { apiEndpoint } from "@/app/lib/api/endpoint";
import { ApiResponse } from "@/app/lib/api/responses";
import { createCalendarFeed } from "@/app/lib/appointment-ics";
import { feedTokenHash, validFeedToken } from "@/app/lib/calendar-feed";
import { prisma } from "@/app/lib/db";

const pastDays = 90, maxEvents = 1000;

/** Read by calendar apps without a session: the link grants only its owner's personal bookings. */
async function handleGET(request: NextRequest, context: RouteContext<"/api/v1/calendar-feed/[token]">) {
    const { token } = await context.params;
    const feed = validFeedToken(token) ? await prisma.calendarFeed.findFirst({
        where: { tokenHash: feedTokenHash(token), state: true, user: { state: true } }, select: { userId: true }
    }) : null;
    if (!feed) return Response.json(ApiResponse.notFound("Enlace de calendario no encontrado."), { status: 404 });

    const appointments = await prisma.appointment.findMany({
        // Leaving a cancelled booking out removes it from the subscribed calendar.
        where: { userId: feed.userId, state: true, status: { in: ["confirmed", "pending"] }, dueDate: { gte: new Date(Date.now() - pastDays * 86_400_000) } },
        // Latest first, so the cap can never hide upcoming bookings behind old ones.
        orderBy: [{ dueDate: "desc" }, { id: "desc" }],
        take: maxEvents,
        select: { id: true, status: true, dueDate: true, endsAt: true, service: { select: { name: true, catalog: { select: { business: { select: { name: true } } } } } } }
    });
    const text = createCalendarFeed(appointments.map(row => ({
        id: row.id, status: row.status, serviceName: row.service.name, businessName: row.service.catalog.business.name,
        startsAt: row.dueDate.toISOString(), endsAt: row.endsAt?.toISOString() ?? null
    })), new URL(request.url).origin);
    return new Response(text, { headers: {
        "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer"
    } });
}

export const GET = apiEndpoint(handleGET, "calendar-feed/[token]", "GET");
