import type { Prisma } from "@prisma/client";
import { apiEndpoint } from "@/app/lib/api/endpoint";
import { positiveId } from "@/app/lib/api/input";
import { ApiResponse } from "@/app/lib/api/responses";
import { getCurrentUser } from "@/app/lib/auth";
import { ownerAuthorizationWhere } from "@/app/lib/commerce";
import { readDashboard } from "@/app/lib/dashboard-layout";
import { prisma } from "@/app/lib/db";

/** La persona sale siempre de la sesión: nadie lee ni cambia las preferencias de otra. */
async function access(request: Request) {
    const user = await getCurrentUser();
    if (!user) return { denied: Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 }) };
    const businessId = Number(new URL(request.url).searchParams.get("businessId"));
    if (!positiveId(businessId)) return { denied: Response.json(ApiResponse.invalidParameter("Selecciona un negocio."), { status: 400 }) };
    const business = await prisma.business.findFirst({
        where: { id: businessId, ownerId: user.id, state: true, AND: [ownerAuthorizationWhere(user.id)] }, select: { id: true }
    });
    if (!business) return { denied: Response.json(ApiResponse.notFound("Negocio no autorizado."), { status: 404 }) };
    return { key: { userId: user.id, businessId } };
}

async function handleGET(request: Request) {
    const { denied, key } = await access(request);
    if (denied) return denied;
    const row = await prisma.dashboardPreference.findFirst({ where: { ...key, state: true }, select: { settings: true } });
    return Response.json(ApiResponse.success("Preferencias de Inicio.", { settings: readDashboard(row?.settings) }));
}

async function handlePUT(request: Request) {
    const { denied, key } = await access(request);
    if (denied) return denied;
    const settings = readDashboard(await request.json(), true);
    if (!settings) return Response.json(ApiResponse.invalidParameter("Revisa las tarjetas, el orden y el color elegidos."), { status: 400 });
    const data = { settings: settings as unknown as Prisma.InputJsonObject, state: true };
    await prisma.dashboardPreference.upsert({ where: { userId_businessId: key }, create: { ...key, ...data }, update: data });
    return Response.json(ApiResponse.success("Dashboard guardado.", { settings }));
}

export const GET = apiEndpoint(handleGET, "owner/dashboard", "GET");
export const PUT = apiEndpoint(handlePUT, "owner/dashboard", "PUT");
