import { guardCommercialRequest } from "./commercial-access";
import { CommerceError } from "../commerce";
import { Prisma } from "@prisma/client";
import { ApiResponse, ApiResponseCode } from "./responses";
import { ApiInputError, readJsonObject, readUpload, validateRouteParameters, validateWriteBody } from "./input";

import { limitApiRequest, limitLoginAccount, rateDenied, rateHeaders, rateTestBypass, RateLimitUnavailable, refundLoginAccount } from "./rate-limit";
export function apiEndpoint<T extends unknown[]>(
    handler: (...args: T) => Promise<Response>, resource: string, method: string
) {
    return async (...args: T): Promise<Response> => {
        const request = args[0] instanceof Request ? args[0] : undefined;
        const requestId = request?.headers.get("x-request-id") ?? crypto.randomUUID();
        try {
            const rate = request ? await limitApiRequest(request, resource, method) : null;
            if (rate && !rate.allowed) {
                const denied = rateDenied(rate);
                denied.headers.set("x-request-id", requestId);
                return denied;
            }
            let loginEmail: string | null = null;
            if (request) {
                await validateRouteParameters(request, args[1]);
                // Las imágenes viajan como archivo, no como JSON: solo se mide su tamaño.
                if (method === "PUT" && resource === "business/[businessId]/image/[kind]") await readUpload(request);
                else if (["POST", "PUT", "PATCH"].includes(method) && resource !== "auth/logout") {
                    const body = validateWriteBody(await readJsonObject(request), resource, method);
                    if (resource === "auth/login" && typeof body.email === "string" && !rateTestBypass()) {
                        loginEmail = body.email;
                        const accountRate = await limitLoginAccount(request, loginEmail);
                        if (accountRate) {
                            const denied = rateDenied(accountRate);
                            denied.headers.set("x-request-id", requestId);
                            return denied;
                        }
                    }
                }
            }
            if (request) await guardCommercialRequest(request, resource, method, args[1]);
            const response = await handler(...args);
            if (request && loginEmail !== null && response.ok) await refundLoginAccount(request, loginEmail);
            if (rate) for (const [key, value] of Object.entries(rateHeaders(rate))) response.headers.set(key, value);
            response.headers.set("x-request-id", requestId);
            return response;
        } catch (error) {
            let status = 500;
            let message = "No se pudo completar la operación.";
            if (error instanceof CommerceError) { status = error.status; message = error.message; }
            else if (error instanceof RateLimitUnavailable) { status = 503; message = error.message; }
            else if (error instanceof Prisma.PrismaClientInitializationError) { status = 503; message = "Servicio temporalmente no disponible."; }
            else if (error instanceof ApiInputError) { status = error.status; message = error.message; }
            else if (error instanceof Prisma.PrismaClientValidationError) { status = 400; message = "Revisa los datos enviados."; }
            else if (error instanceof Prisma.PrismaClientKnownRequestError) {
                if (error.code === "P2025") { status = 404; message = "Recurso no encontrado."; }
                if (["P2000", "P2003", "P2020", "P2023"].includes(error.code)) { status = 400; message = "Revisa los datos enviados."; }
                if (error.code === "P2002") { status = 409; message = "Ya existe un registro con esos datos."; }
                if (["P1001", "P1002", "P2024"].includes(error.code)) { status = 503; message = "Servicio temporalmente no disponible."; }
            }
            if (status >= 500) console.error("API operation failed", { requestId, resource, method, code: error instanceof Prisma.PrismaClientKnownRequestError ? error.code : "internal" });
            const payload = status === 404 ? ApiResponse.notFound(message)
                : status === 409 ? ApiResponse.error(message)
                : status === 503 ? new ApiResponse(ApiResponseCode.ServiceUnavailable, message, null)
                : status < 500 ? ApiResponse.invalidParameter(message) : ApiResponse.internalServerError(message);
            return Response.json(payload, {
                status, headers: { "x-request-id": requestId }
            });
        }
    };
}
