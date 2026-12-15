import { ownerAuthorizationWhere, requireCommercialBusiness } from "./commerce";
import { Prisma } from "@prisma/client";
import { ApiResponse } from "./api/responses";
import { getCurrentUser } from "./auth";
import { lockCalendar } from "./booking";
import { prisma } from "./db";
import { validId } from "./flexible-schedule";

export function scheduleError(message: string, status: 400 | 404 | 409) {
    const response = status === 400 ? ApiResponse.invalidParameter(message)
        : status === 404 ? ApiResponse.notFound(message) : ApiResponse.error(message);
    return Response.json(response, { status });
}

export async function scheduleAccess(request: Request) {
    const user = await getCurrentUser();
    if (!user) return { response: Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 }) };
    const businessId = Number(new URL(request.url).searchParams.get("businessId"));
    if (!validId(businessId)) return { response: scheduleError("Negocio inválido.", 400) };
    const where = { id: businessId, ...ownerAuthorizationWhere(user.id) };
    const business = await prisma.business.findFirst({ where, select: { id: true } });
    if (!business) return { response: scheduleError("Negocio no encontrado.", 404) };
    return { businessId, ownerId: user.id, where };
}

export async function changeSchedule(
    access: Extract<Awaited<ReturnType<typeof scheduleAccess>>, { businessId: number }>,
    change: (tx: Prisma.TransactionClient) => Promise<Response>
) {
    return prisma.$transaction(async tx => {
        await lockCalendar(tx, access.businessId);
        await requireCommercialBusiness(access.ownerId, access.businessId, tx);
        if (!await tx.business.findFirst({ where: access.where, select: { id: true } })) {
            return scheduleError("Negocio no encontrado.", 404);
        }
        return change(tx);
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 15_000 });
}
