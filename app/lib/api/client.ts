import type { ApiResponseCode } from "./responses";
import { apiErrorMessage } from "./error-messages";
import { t } from "@/app/lib/i18n";
import { announceUnauthenticated } from "@/app/lib/session-ended";

/** Mirrors the `pagination` block every list route returns. */
export interface Pagination {
    page: number;
    limit: number;
    totalPages: number;
    totalItems: number;
    itemsOnPage: number;
    hasPreviousPage: boolean;
    hasNextPage: boolean;
}

export type ApiResult<T> =
    | {
        ok: true;
        data: T;
        message: string;
    }
    | {
        ok: false;
        data: null;
        message: string;
        code: ApiResponseCode | null;
        status: number;
    };

function isEnvelope(payload: unknown): payload is {
    code: ApiResponseCode;
    message: string;
    data: unknown;
} {
    return (
        typeof payload === "object" &&
        payload !== null &&
        "code" in payload &&
        "data" in payload
    );
}

function readMessage(payload: unknown): string | null {
    if (typeof payload !== "object" || payload === null) return null;
    const record = payload as { message?: unknown; error?: unknown };
    const message = record.message ?? record.error;
    return typeof message === "string" && message.length > 0
        ? message
        : null;
}

/**
 * Routes answer with the ApiResponse envelope `{ code, message, data }`,
 * but `/api/v1/auth/me` returns the bare user object. Normalize both by
 * pulling `data` out when the envelope is present, so callers can always
 * read the same shape regardless of the route.
 */
function unwrap<T>(payload: unknown): T {
    if (isEnvelope(payload)) return payload.data as T;
    return payload as T;
}

async function request<T>(
    url: string,
    init?: RequestInit
): Promise<ApiResult<T>> {
    let res: Response;

    try {
        res = await fetch(url, init);
    } catch {
        return {
            ok: false,
            data: null,
            message: t("No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo."),
            code: null,
            status: 0
        };
    }

    const payload = await res.json().catch(() => null);

    if (!res.ok) {
        // Auth routes answer 401 for wrong credentials and for the shell's own check.
        if (res.status === 401 && !url.startsWith("/api/v1/auth/")) announceUnauthenticated();
        return {
            ok: false,
            data: null,
            message: apiErrorMessage(res.status, isEnvelope(payload) ? payload.code : null, readMessage(payload)),
            code: isEnvelope(payload) ? payload.code : null,
            status: res.status
        };
    }

    return {
        ok: true,
        data: unwrap<T>(payload),
        message: readMessage(payload) ?? ""
    };
}

function jsonInit(method: string, body?: unknown): RequestInit {
    return {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body)
    };
}

export function apiGet<T>(url: string): Promise<ApiResult<T>> {
    return request<T>(url);
}

export function apiPost<T>(
    url: string,
    body?: unknown
): Promise<ApiResult<T>> {
    return request<T>(url, jsonInit("POST", body));
}

export function apiPut<T>(
    url: string,
    body?: unknown
): Promise<ApiResult<T>> {
    return request<T>(url, jsonInit("PUT", body));
}

/** El navegador declara el tipo del archivo; el servidor vuelve a comprobarlo. */
export function apiUpload<T>(url: string, file: Blob): Promise<ApiResult<T>> {
    return request<T>(url, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
}

export function apiPatch<T>(
    url: string,
    body?: unknown
): Promise<ApiResult<T>> {
    return request<T>(url, jsonInit("PATCH", body));
}

export function apiDelete<T>(url: string): Promise<ApiResult<T>> {
    return request<T>(url, { method: "DELETE" });
}
