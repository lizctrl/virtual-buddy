import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/app/lib/db";
import { getCurrentUser } from "@/app/lib/auth";
import { ApiResponse, ApiResponseCode } from "./responses";

export interface RatePolicy { scope: string; limit: number; windowMs: number }
export interface RateResult { allowed: boolean; remaining: number; retryAfterSeconds: number; limit: number }
export class RateLimitUnavailable extends Error {}

export const ratePolicies = {
    login: { scope: "login-network", limit: 30, windowMs: 15 * 60_000 },
    loginAccount: { scope: "login-account", limit: 10, windowMs: 15 * 60_000 },
    register: { scope: "register-network", limit: 10, windowMs: 60 * 60_000 },
    slots: { scope: "public-slots", limit: 60, windowMs: 60_000 },
    booking: { scope: "booking-account", limit: 60, windowMs: 60 * 60_000 },
    write: { scope: "api-write", limit: 120, windowMs: 5 * 60_000 },
    read: { scope: "api-read", limit: 300, windowMs: 5 * 60_000 }
} satisfies Record<string, RatePolicy>;

/** One atomic, parameterized statement serializes the bucket across connections. */
export async function consumeRateLimit(
    policy: RatePolicy, identity: string, db: Prisma.TransactionClient = prisma
): Promise<RateResult> {
    if (!Number.isInteger(policy.limit) || policy.limit < 1 || policy.limit >= 2_147_483_647 ||
        !Number.isInteger(policy.windowMs) || policy.windowMs < 1 || policy.windowMs > 86_400_000) {
        throw new RateLimitUnavailable("Configuración de límites inválida.");
    }
    const secret = process.env.RATE_LIMIT_SECRET || process.env.JWT_SECRET;
    if (!secret) throw new RateLimitUnavailable("Protección temporalmente no disponible.");
    const key = createHmac("sha256", secret).update(JSON.stringify(["virtual-buddy/rate/v1", policy.scope, identity])).digest("hex");
    try {
        const rows = await db.$queryRaw<{ hits: number; retry_after: number }[]>`
            WITH bucket AS (
                INSERT INTO request_rate_limits (id, hits, expires_at, state)
                VALUES (${key}, 1, CURRENT_TIMESTAMP + (${policy.windowMs}::int * interval '1 millisecond'), true)
                ON CONFLICT (id) DO UPDATE SET
                    hits = CASE WHEN request_rate_limits.expires_at <= CURRENT_TIMESTAMP OR NOT request_rate_limits.state
                        THEN 1 ELSE LEAST(request_rate_limits.hits + 1, ${policy.limit + 1}) END,
                    expires_at = CASE WHEN request_rate_limits.expires_at <= CURRENT_TIMESTAMP OR NOT request_rate_limits.state
                        THEN CURRENT_TIMESTAMP + (${policy.windowMs}::int * interval '1 millisecond')
                        ELSE request_rate_limits.expires_at END,
                    state = true
                RETURNING hits, expires_at
            )
            SELECT hits, GREATEST(1, CEIL(EXTRACT(EPOCH FROM (expires_at - CURRENT_TIMESTAMP))))::int AS retry_after
            FROM bucket
        `;
        const row = rows[0];
        if (!row) throw new Error("Missing bucket");
        return { allowed: row.hits <= policy.limit, remaining: Math.max(0, policy.limit - row.hits),
            retryAfterSeconds: row.retry_after, limit: policy.limit };
    } catch {
        throw new RateLimitUnavailable("Protección temporalmente no disponible.");
    }
}

/** Forwarded headers require an explicitly configured trusted deployment. */
export function trustedRateAddress(request: Request) {
    const mode = process.env.RATE_LIMIT_TRUST_PROXY;
    let value: string | null = null;
    if (mode === "vercel" && process.env.VERCEL === "1") value = request.headers.get("x-vercel-forwarded-for");
    if (mode === "custom" && process.env.RATE_LIMIT_IP_HEADER) value = request.headers.get(process.env.RATE_LIMIT_IP_HEADER);
    const address = value?.split(",")[0].trim();
    return address && isIP(address) ? "network:" + address : "network:shared";
}

export function rateHeaders(result: RateResult) {
    return { "RateLimit-Limit": String(result.limit), "RateLimit-Remaining": String(result.remaining),
        "RateLimit-Reset": String(result.retryAfterSeconds) };
}

export function rateDenied(result: RateResult) {
    return Response.json(new ApiResponse(ApiResponseCode.TooManyRequests,
        "Demasiados intentos. Intenta de nuevo en " + result.retryAfterSeconds + " segundos.",
        { retryAfterSeconds: result.retryAfterSeconds }), {
        status: 429,
        headers: { ...rateHeaders(result), "Retry-After": String(result.retryAfterSeconds), "Cache-Control": "private, no-store" }
    });
}

export function rateTestBypass() {
    return process.env.NODE_ENV === "test" && process.env.RATE_LIMIT_TEST_BYPASS === "1";
}

export async function limitApiRequest(request: Request, resource: string, method: string) {
    if (rateTestBypass()) return null;
    const network = trustedRateAddress(request);
    if (resource === "auth/login") return consumeRateLimit(ratePolicies.login, network);
    if (resource === "auth/register") return consumeRateLimit(ratePolicies.register, network);
    const user = request.headers.get("cookie")?.includes("token=") ? await getCurrentUser() : null;
    const identity = user ? "account:" + user.id : network;
    if (resource.endsWith("/slots")) return consumeRateLimit(ratePolicies.slots, identity);
    if (resource === "appointment" && method === "POST") return consumeRateLimit(ratePolicies.booking, identity);
    return consumeRateLimit(["GET", "HEAD"].includes(method) ? ratePolicies.read : ratePolicies.write, identity);
}
