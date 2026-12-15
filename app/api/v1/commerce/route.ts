import { apiEndpoint } from "@/app/lib/api/endpoint";
import { ApiResponse } from "@/app/lib/api/responses";
import { getCurrentUser } from "@/app/lib/auth";
import { commerceCapabilities, commerceResponse, CommerceError } from "@/app/lib/commerce";
import { businessLocation } from "@/app/lib/costa-rica-locations";
import { prisma } from "@/app/lib/db";

async function handleGET(_request: Request) {
    void _request;
    return commerceResponse(async () => {
        const user = await getCurrentUser();
        if (!user) return Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });
        const [capabilities, requests] = await Promise.all([
            commerceCapabilities(user.id),
            prisma.ownerActivationRequest.findMany({ where: { userId: user.id, state: true }, orderBy: { id: "desc" }, take: 50 })
        ]);
        return Response.json(ApiResponse.success("Permisos comerciales.", { capabilities, requests }));
    });
}
async function handlePOST(request: Request) {
    return commerceResponse(async () => {
        const user = await getCurrentUser();
        if (!user) return Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });
        const data = await request.json();
        if (typeof data.name !== "string" || !data.name.trim() || data.name.trim().length > 100 || typeof data.description !== "string" || data.description.trim().length > 1000) throw new CommerceError("Revisa el nombre y la descripción del negocio.");
        const cantonCode = data.cantonCode ?? null;
        if (cantonCode !== null && (typeof cantonCode !== "number" || !businessLocation(cantonCode))) throw new CommerceError("Selecciona un cantón válido.");
        // Dos envíos a la vez esperan su turno para no crear dos solicitudes iguales de esta cuenta.
        const row = await prisma.$transaction(async db => {
            await db.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(67204, ${user.id}::int)`;
            const existing = await db.ownerActivationRequest.findFirst({ where: { userId: user.id, state: true, status: "PENDING", name: data.name.trim() } });
            if (existing) return existing;
            // Esto solo crea una solicitud pendiente. No crea un negocio ni concede permisos de dueño.
            return db.ownerActivationRequest.create({ data: { userId: user.id, name: data.name.trim(), description: data.description.trim(), cantonCode } });
        });
        return Response.json(ApiResponse.success("Solicitud recibida. TI verificará el pago antes de activar el negocio.", row));
    });
}
export const GET = apiEndpoint(handleGET, "commerce", "GET");
export const POST = apiEndpoint(handlePOST, "commerce", "POST");
