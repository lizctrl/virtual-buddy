import { NextRequest, NextResponse } from "next/server";
import { ApiResponse } from "@/app/lib/api/responses";

/** Cookie-based API writes are same-origin. Route handlers still enforce ownership. */
export function proxy(request: NextRequest) {
    const requestHeaders = new Headers(request.headers);
    const requestId = crypto.randomUUID();
    requestHeaders.set("x-request-id", requestId);
    const writing = !["GET", "HEAD", "OPTIONS"].includes(request.method);
    if (writing) {
        const origin = request.headers.get("origin");
        if (request.headers.get("sec-fetch-site") === "cross-site" ||
            (origin !== null && origin !== request.nextUrl.origin)) {
            return NextResponse.json(ApiResponse.unauthorized("Origen de solicitud no permitido."), {
                status: 403, headers: { "x-request-id": requestId }
            });
        }
    }
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set("x-request-id", requestId);
    // La ruta de imágenes decide su propia caché: su dirección cambia con cada versión.
    const image = !writing && /^\/api\/v1\/business\/\d+\/image\/\w+$/.test(request.nextUrl.pathname);
    if ((request.cookies.has("token") || writing) && !image) {
        response.headers.set("Cache-Control", "private, no-store");
    }
    return response;
}

export const config = { matcher: "/api/v1/:path*" };
