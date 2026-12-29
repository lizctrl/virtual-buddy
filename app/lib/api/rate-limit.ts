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
    /** Failed logins for one email from one network. */
    loginAccountNetwork: { scope: "login-account-network", limit: 10, windowMs: 15 * 60_000 },
    /** Failed logins for one email from every network: high, so one stranger cannot lock the owner out. */
    loginAccount: { scope: "login-account", limit: 100, windowMs: 15 * 60_000 },
    register: { scope: "register-network", limit: 10, windowMs: 60 * 60_000 },
    recovery: { scope: "recovery-network", limit: 30, windowMs: 15 * 60_000 },
    /** Counts any address, existing or not, so the answer reveals nothing. */
    recoveryAccount: { scope: "recovery-account", limit: 5, windowMs: 60 * 60_000 },
    slots: { scope: "public-slots", limit: 60, windowMs: 60_000 },
    booking: { scope: "booking-account", limit: 60, windowMs: 60 * 60_000 },
    /** Accounts an owner looks up by exact email: enough for a day at the desk, too few to test a list. */
    clientLookup: { scope: "client-lookup", limit: 30, windowMs: 60 * 60_000 },
    /** A directory page asks for many logos at once; the browser keeps each one. */
    image: { scope: "business-image", limit: 900, windowMs: 5 * 60_000 },
    write: { scope: "api-write", limit: 120, windowMs: 5 * 60_000 },
    read: { scope: "api-read", limit: 300, windowMs: 5 * 60_000 }
} satisfies Record<string, RatePolicy>;

function bucketKey(secret: string, policy: RatePolicy, identity: string) {
    return createHmac("sha256", secret).update(JSON.stringify(["virtual-buddy/rate/v1", policy.scope, identity])).digest("hex");
}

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
    const key = bucketKey(secret, policy, identity);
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

async function refundRateLimit(policy: RatePolicy, identity: string) {
    const secret = process.env.RATE_LIMIT_SECRET || process.env.JWT_SECRET;
    if (!secret) return;
    await prisma.$executeRaw`
        UPDATE request_rate_limits SET hits = hits - 1
        WHERE id = ${bucketKey(secret, policy, identity)} AND hits > 0 AND expires_at > CURRENT_TIMESTAMP
    `;
}

function loginBuckets(request: Request, email: string): [RatePolicy, string][] {
    const account = email.toLowerCase().trim();
    return [
        [ratePolicies.loginAccountNetwork, JSON.stringify([account, trustedRateAddress(request)])],
        [ratePolicies.loginAccount, account]
    ];
}

/**
 * Counts the attempt before checking the password, so parallel guesses cannot
 * slip through. A blocked network stops at the first bucket and does not
 * spend the budget shared by every network.
 */
export async function limitLoginAccount(request: Request, email: string) {
    for (const [policy, identity] of loginBuckets(request, email)) {
        const result = await consumeRateLimit(policy, identity);
        if (!result.allowed) return result;
    }
    return null;
}

/** A correct password gives its attempt back: only failures use the budget. */
export async function refundLoginAccount(request: Request, email: string) {
    try {
        for (const [policy, identity] of loginBuckets(request, email)) await refundRateLimit(policy, identity);
    } catch {
        // The login already succeeded; the unreturned attempt expires on its own.
        console.error("Login rate refund failed");
    }
}

/** One IPv6 customer owns a whole /64, so its addresses share one budget. */
function networkOf(address: string) {
    if (isIP(address) === 4) return address;
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
    if (mapped) return mapped[1];
    const [head, tail] = address.split("::").map(part => part.split(":").filter(Boolean));
    const groups = tail ? [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), ...tail] : head;
    return groups.slice(0, 4).map(group => parseInt(group, 16).toString(16)).join(":") + "::/64";
}

/** Forwarded headers require an explicitly configured trusted deployment. */
export function trustedRateAddress(request: Request) {
    const mode = process.env.RATE_LIMIT_TRUST_PROXY;
    let value: string | null = null;
    if (mode === "vercel" && process.env.VERCEL === "1") value = request.headers.get("x-vercel-forwarded-for");
    if (mode === "custom" && process.env.RATE_LIMIT_IP_HEADER) value = request.headers.get(process.env.RATE_LIMIT_IP_HEADER);
    const address = value?.split(",")[0].trim();
    return address && isIP(address) ? "network:" + networkOf(address) : "network:shared";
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
    if (["auth/forgot-password", "auth/reset-password"].includes(resource)) return consumeRateLimit(ratePolicies.recovery, network);
    const user = request.headers.get("cookie")?.includes("token=") ? await getCurrentUser() : null;
    const identity = user ? "account:" + user.id : network;
    if (resource.endsWith("/slots")) return consumeRateLimit(ratePolicies.slots, identity);
    if (resource.endsWith("/image/[kind]") && method === "GET") return consumeRateLimit(ratePolicies.image, identity);
    if (method === "POST" && (resource === "appointment" || resource === "business/[businessId]/appointments")) return consumeRateLimit(ratePolicies.booking, identity);
    return consumeRateLimit(["GET", "HEAD"].includes(method) ? ratePolicies.read : ratePolicies.write, identity);
}
