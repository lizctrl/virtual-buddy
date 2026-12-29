import { createHash } from "node:crypto";
import { apiEndpoint } from "@/app/lib/api/endpoint";
import { positiveId } from "@/app/lib/api/input";
import { ApiResponse } from "@/app/lib/api/responses";
import { getCurrentUser } from "@/app/lib/auth";
import { imageError, imageType, isImageKind, type ImageKind } from "@/app/lib/business-image";
import { ownerAuthorizationWhere } from "@/app/lib/commerce";
import { prisma } from "@/app/lib/db";
import { publicBusinessWhere } from "@/app/lib/public-business";

type Context = RouteContext<"/api/v1/business/[businessId]/image/[kind]">;
const notFound = () => Response.json(ApiResponse.notFound("Imagen no encontrada."), { status: 404 });
const signIn = () => Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });

async function target(context: Context) {
    const { businessId, kind } = await context.params;
    const id = Number(businessId);
    return positiveId(id) && isImageKind(kind) ? { id, kind } : null;
}
const owned = (id: number, userId: number) => ({ id, ownerId: userId, state: true, AND: [ownerAuthorizationWhere(userId)] });
const versionField = (kind: ImageKind) => kind === "logo" ? "logoVersion" as const : "bannerVersion" as const;

/** El logo es público mientras el negocio lo sea. El banner es solo de quien administra. */
async function handleGET(request: Request, context: Context) {
    const image = await target(context);
    if (!image) return notFound();
    const isPublic = image.kind === "logo" && await prisma.business.count({ where: { id: image.id, ...publicBusinessWhere() } }) > 0;
    if (!isPublic) {
        const user = await getCurrentUser();
        if (!user) return signIn();
        if (!await prisma.business.count({ where: owned(image.id, user.id) })) return notFound();
    }
    const row = await prisma.businessImage.findFirst({
        where: { businessId: image.id, kind: image.kind, state: true },
        select: { mime: true, data: true, business: { select: { logoVersion: true, bannerVersion: true } } }
    });
    if (!row) return notFound();
    const current = new URL(request.url).searchParams.get("v") === row.business[versionField(image.kind)];
    return new Response(row.data, { headers: {
        "Content-Type": row.mime, "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cache-Control": current ? `${isPublic ? "public" : "private"}, max-age=31536000, immutable` : "private, no-cache"
    } });
}

async function handlePUT(request: Request, context: Context) {
    const user = await getCurrentUser();
    if (!user) return signIn();
    const image = await target(context);
    if (!image) return notFound();
    // apiEndpoint ya midió el archivo; aquí se mira qué es en realidad.
    const data = new Uint8Array(await request.arrayBuffer());
    const mime = imageType(data);
    if (!mime) return Response.json(ApiResponse.invalidParameter(imageError), { status: 400 });

    const version = createHash("sha256").update(data).digest("hex").slice(0, 16);
    const saved = await prisma.$transaction(async tx => {
        const { count } = await tx.business.updateMany({ where: owned(image.id, user.id), data: { [versionField(image.kind)]: version } });
        if (!count) return false;
        await tx.businessImage.upsert({
            where: { businessId_kind: { businessId: image.id, kind: image.kind } },
            create: { businessId: image.id, kind: image.kind, mime, data }, update: { mime, data, state: true }
        });
        return true;
    });
    if (!saved) return Response.json(ApiResponse.notFound("Negocio no encontrado."), { status: 404 });
    return Response.json(ApiResponse.success("Imagen guardada.", { version }));
}

async function handleDELETE(_request: Request, context: Context) {
    const user = await getCurrentUser();
    if (!user) return signIn();
    const image = await target(context);
    if (!image) return notFound();
    const removed = await prisma.$transaction(async tx => {
        const { count } = await tx.business.updateMany({
            where: owned(image.id, user.id),
            data: image.kind === "logo" ? { logoVersion: null } : { bannerVersion: null, bannerStyle: null, bannerX: null, bannerY: null, bannerZoom: null }
        });
        if (!count) return false;
        // La fila queda inactiva y sin la imagen: quitarla la borra de verdad.
        await tx.businessImage.updateMany({ where: { businessId: image.id, kind: image.kind }, data: { state: false, data: new Uint8Array() } });
        return true;
    });
    if (!removed) return Response.json(ApiResponse.notFound("Negocio no encontrado."), { status: 404 });
    return Response.json(ApiResponse.success("Imagen eliminada.", { version: null }));
}

export const GET = apiEndpoint(handleGET, "business/[businessId]/image/[kind]", "GET");
export const PUT = apiEndpoint(handlePUT, "business/[businessId]/image/[kind]", "PUT");
export const DELETE = apiEndpoint(handleDELETE, "business/[businessId]/image/[kind]", "DELETE");
