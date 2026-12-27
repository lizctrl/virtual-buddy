import { apiEndpoint } from "@/app/lib/api/endpoint";
import { ApiResponse } from "@/app/lib/api/responses";
import { getCurrentUser } from "@/app/lib/auth";
import { feedTokenHash, newFeedToken } from "@/app/lib/calendar-feed";
import { prisma } from "@/app/lib/db";

const unauthenticated = () => Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });

async function handleGET() {
    const user = await getCurrentUser();
    if (!user) return unauthenticated();
    const feed = await prisma.calendarFeed.findFirst({ where: { userId: user.id, state: true }, select: { id: true } });
    return Response.json(ApiResponse.success("Calendario conectado consultado.", { active: !!feed }));
}

/** Creates the link, or replaces the previous one, which stops working at once. */
async function handlePOST() {
    const user = await getCurrentUser();
    if (!user) return unauthenticated();
    const token = newFeedToken();
    const data = { tokenHash: feedTokenHash(token), createdAt: new Date(), state: true };
    await prisma.calendarFeed.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
    return Response.json(ApiResponse.success("Enlace de calendario creado.", { path: `/api/v1/calendar-feed/${token}` }), { status: 201 });
}

async function handleDELETE() {
    const user = await getCurrentUser();
    if (!user) return unauthenticated();
    await prisma.calendarFeed.updateMany({ where: { userId: user.id }, data: { state: false } });
    return Response.json(ApiResponse.success("Enlace de calendario desactivado.", { active: false }));
}

export const GET = apiEndpoint(handleGET, "calendar-feed", "GET");
export const POST = apiEndpoint(handlePOST, "calendar-feed", "POST");
export const DELETE = apiEndpoint(handleDELETE, "calendar-feed", "DELETE");
