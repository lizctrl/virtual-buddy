import { apiEndpoint } from "@/app/lib/api/endpoint";
import { ApiResponse } from "@/app/lib/api/responses";
import { getCurrentUser } from "@/app/lib/auth";
import { coverError, parseCover } from "@/app/lib/business-cover";
import { businessLocation } from "@/app/lib/costa-rica-locations";
import { whatsappDigits, whatsappError } from "@/app/lib/whatsapp";
import { prisma } from "@/app/lib/db";
import { publicBusiness, publicBusinessSelect, publicBusinessWhere } from "@/app/lib/public-business";

async function handleGET(_request: Request, context: RouteContext<"/api/v1/business/[businessId]">) {
    const id = Number((await context.params).businessId);
    if (!Number.isInteger(id) || id <= 0 || id > 2_147_483_647) {
        return Response.json(ApiResponse.invalidParameter("Emprendimiento inválido."), { status: 400 });
    }

    const business = await prisma.business.findFirst({
        where: { id, ...publicBusinessWhere() },
        // Only the detail exposes the contact; the directory list stays without numbers.
        select: { ...publicBusinessSelect, whatsapp: true }
    });
    if (!business) {
        return Response.json(ApiResponse.notFound("Emprendimiento no encontrado."), { status: 404 });
    }

    return Response.json(ApiResponse.success("Emprendimiento encontrado.", { business: { ...publicBusiness(business), whatsapp: business.whatsapp } }));
}

async function handlePATCH(request: Request, context: RouteContext<"/api/v1/business/[businessId]">) {
    const user = await getCurrentUser();
    if (!user) return Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });

    const id = Number((await context.params).businessId);
    const body = await request.json().catch(() => null);
    const cantonCode = body?.cantonCode;
    const changesContact = body?.whatsapp !== undefined;
    const cover = parseCover(body ?? {});
    const changesCover = !cover || Object.keys(cover).length > 0;
    if (!Number.isInteger(id) || id <= 0 || id > 2_147_483_647 ||
        (!((changesContact || changesCover) && cantonCode === undefined) && cantonCode !== null && (typeof cantonCode !== "number" || !businessLocation(cantonCode)))) {
        return Response.json(ApiResponse.invalidParameter("Selecciona un negocio y un cantón válidos."), { status: 400 });
    }

    const whatsapp = body.whatsapp === null ? null : typeof body.whatsapp === "string" ? whatsappDigits(body.whatsapp) : undefined;
    if (changesContact && whatsapp === undefined) return Response.json(ApiResponse.invalidParameter(whatsappError), { status: 400 });
    if (!cover) return Response.json(ApiResponse.invalidParameter(coverError), { status: 400 });
    // Only the fields sent change: saving the contact or the cover never touches the location.
    const data = { ...(cantonCode !== undefined && { cantonCode }), ...(changesContact && { whatsapp }), ...cover };

    const { count } = await prisma.business.updateMany({
        where: { id, ownerId: user.id, state: true },
        data
    });
    if (!count) return Response.json(ApiResponse.notFound("Negocio no encontrado."), { status: 404 });
    return Response.json(ApiResponse.success(changesCover ? "Portada guardada." : changesContact ? "Contacto guardado." : "Ubicación guardada.", data));
}

export const GET = apiEndpoint(handleGET, "business/[businessId]", "GET");
export const PATCH = apiEndpoint(handlePATCH, "business/[businessId]", "PATCH");
