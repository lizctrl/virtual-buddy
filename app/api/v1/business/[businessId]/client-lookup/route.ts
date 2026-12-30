import { apiEndpoint } from "@/app/lib/api/endpoint";
import { rateDenied } from "@/app/lib/api/rate-limit";
import { ApiResponse } from "@/app/lib/api/responses";
import { validEmail } from "@/app/lib/appointment-client";
import { getCurrentUser } from "@/app/lib/auth";
import { findAccountByEmail, isBanned, limitClientLookup } from "@/app/lib/business-clients";
import { requireCommercialBusiness } from "@/app/lib/commerce";
import { prisma } from "@/app/lib/db";

/** Busca una cuenta por su correo completo. Es POST para que el correo no quede en direcciones ni registros. */
async function handlePOST(request: Request, context: RouteContext<"/api/v1/business/[businessId]/client-lookup">) {
    const owner = await getCurrentUser();
    if (!owner) return Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });
    const businessId = Number((await context.params).businessId);
    const business = await prisma.business.findFirst({ where: { id: businessId, ownerId: owner.id, state: true }, select: { id: true } });
    if (!business) return Response.json(ApiResponse.notFound("Negocio no encontrado."), { status: 404 });
    await requireCommercialBusiness(owner.id, businessId);

    const email = (await request.json().catch(() => null))?.email;
    if (typeof email !== "string" || !validEmail(email.trim())) {
        return Response.json(ApiResponse.invalidParameter("Escribe el correo completo del cliente."), { status: 400 });
    }
    const denied = await limitClientLookup(owner.id);
    if (denied) return rateDenied(denied);
    const account = await findAccountByEmail(prisma, email, owner.id);
    // Antes de tener una cita con el negocio solo se muestra la inicial del apellido.
    const client = account && {
        name: `${account.name} ${account.last_name.trim().charAt(0)}${account.last_name.trim() ? "." : ""}`.trim(),
        email: account.email, blocked: await isBanned(prisma, businessId, account.id)
    };
    return Response.json(ApiResponse.success("Búsqueda de cliente.", { client }));
}

export const POST = apiEndpoint(handlePOST, "business/[businessId]/client-lookup", "POST");
