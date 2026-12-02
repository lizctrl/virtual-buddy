import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { prisma } from "@/app/lib/db";
import { getCurrentUser } from "@/app/lib/auth";
import { toTimeOfDay } from "@/app/lib/api/times";
import type { User } from "@/app/types/types";

// TECH-003: bad input must get a controlled 4xx from the handler itself, never a 5xx or leaked Prisma text.
// Each probe starts from a valid request built on real fixtures and breaks one value at a time, so it
// passes the shared input boundary and reaches the route logic.
vi.mock("@/app/lib/auth", async original => ({ ...await original<object>(), getCurrentUser: vi.fn() }));

type Handler = (request: NextRequest, context: { params: Promise<Record<string, string>> }) => Promise<Response>;
const routes = import.meta.glob<Record<string, unknown>>("../app/api/**/route.ts", { eager: true });
const methods = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
const missingId = "2147483647";

// Anonymous callers may get a 2xx/4xx other than 401/403 here; every other handler must refuse them.
const publicHandlers = new Set([
    "GET /health", "POST /v1/auth/login", "POST /v1/auth/register", "POST /v1/auth/logout",
    "GET /v1/directory", "GET /v1/business/[businessId]", "GET /v1/service",
    "GET /v1/service/[serviceId]", "GET /v1/service/[serviceId]/slots"
]);

const badIds = ["abc", "-1", "0", "1.5", "99999999999", missingId];
const badValues: unknown[] = [{}, -1, 2_147_483_648, "x".repeat(2_000), "2026-02-30", null];
const queryNames = ["page", "limit", "sortBy", "sortOrder", "state", "mine", "business", "from", "to",
    "dueDateFrom", "dueDateTo", "idFrom", "idTo", "excludedIds", "ownerId", "businessId", "userId",
    "serviceId", "name", "catalog", "availability", "workingHours", "appointments", "user", "owner"];
const badQuery = ["-1", "abc", "99999999999999999999", ";drop", ""];

const cases = Object.entries(routes).flatMap(([file, module]) => {
    const route = file.replace("../app/api", "").replace("/route.ts", "");
    const params = [...route.matchAll(/\[(\w+)\]/g)].map(match => match[1]);
    return methods.filter(method => typeof module[method] === "function")
        .map(method => ({ route, method, params, key: `${method} ${route}`, handler: module[method] as Handler }));
});

let owner: User, client: User;
const ids: Record<string, number> = {};
let baseBody: Record<string, unknown>;

// A fresh set per handler: a valid DELETE archives its row (or deactivates the owner), which would turn
// every later handler's lookup into a 404 before it validated anything.
async function freshFixtures() {
    const run = randomUUID().slice(0, 8);
    const person = (label: string) => prisma.user.create({
        data: { name: "Fuzz", last_name: label, email: `fuzz-${label}-${run}@test`, phone: "1", password: "unused", state: true },
        select: { id: true, name: true, last_name: true, email: true, phone: true, state: true }
    }) as Promise<User>;
    [owner, client] = await Promise.all([person("owner"), person("client")]);
    const business = await prisma.business.create({ data: { name: "Fuzz", description: "Fuzz", ownerId: owner.id } });
    const catalog = await prisma.catalog.create({ data: { name: "Fuzz", businessId: business.id } });
    const service = await prisma.service.create({ data: { name: "Fuzz", catalogId: catalog.id, durationMinutes: 30 } });
    const inventory = await prisma.inventory.create({ data: { businessId: business.id } });
    const item = await prisma.item.create({ data: { name: "Fuzz", description: "", cost: 1, quantity: 1, inventoryId: inventory.id } });
    const venue = await prisma.venue.create({ data: { name: "Fuzz", businessId: business.id } });
    const hours = await prisma.workingHours.create({ data: {
        weekDay: "Monday", startTime: toTimeOfDay("09:00")!, endTime: toTimeOfDay("12:00")!, serviceId: service.id
    } });
    const dated = await prisma.availability.create({ data: {
        date: new Date("2026-12-21T00:00:00Z"), startTime: toTimeOfDay("09:00")!, endTime: toTimeOfDay("12:00")!,
        status: "available", serviceId: service.id
    } });
    const appointment = await prisma.appointment.create({ data: {
        userId: client.id, serviceId: service.id, status: "confirmed", dueDate: new Date(Date.now() + 30 * 864e5)
    } });
    const moderation = await prisma.moderation.create({ data: { userId: client.id, businessId: business.id, status: "active" } });
    const notification = await prisma.notification.create({ data: { title: "Fuzz", content: "Fuzz", appointmentId: appointment.id } });
    const profile = await prisma.profile.create({ data: { userId: owner.id, picture: "" } });
    Object.assign(ids, {
        appointmentId: appointment.id, availabilityId: dated.id, businessId: business.id, catalogId: catalog.id,
        inventoryId: inventory.id, itemId: item.id, moderationId: moderation.id, notificationId: notification.id,
        profileId: profile.id, serviceId: service.id, userId: owner.id, workingHoursId: hours.id
    });
    // Every field any route reads, with a valid value; probes break one at a time.
    baseBody = {
        name: "Fuzz", last_name: "Fuzz", description: "Fuzz", phone: "1", email: owner.email, password: "password123",
        businessId: business.id, catalogId: catalog.id, serviceId: service.id, inventoryId: inventory.id,
        venueId: venue.id, userId: client.id, id: venue.id, durationMinutes: 30, capacity: 2, cost: 1, quantity: 1,
        date: "2026-12-21", weekDay: "Monday", startTime: "09:00", endTime: "10:00", state: true,
        dueDate: new Date(Date.now() + 40 * 864e5).toISOString(), reason: "Fuzz",
        picture: "https://example.test/p.png", cantonCode: null, replacesWeekly: false, mode: "INTERVALS",
        hours: [{ startTime: "09:00", endTime: "10:00" }], services: [service.id], startsAt: "2026-12-21T15:00:00Z",
        endsAt: "2026-12-21T16:00:00Z"
    };
}

async function probe(c: (typeof cases)[number], change: { param?: [string, string]; query?: string; body?: unknown } = {}) {
    const values = Object.fromEntries(c.params.map(name => [name, String(ids[name] ?? missingId)]));
    if (change.param) values[change.param[0]] = change.param[1];
    const url = "http://test" + c.route.replace(/\[(\w+)\]/g, (_, name) => encodeURIComponent(values[name])) + (change.query ?? "");
    const body = c.method === "GET" ? undefined : "body" in change ? change.body : baseBody;
    const request = new NextRequest(url, {
        method: c.method,
        ...(body !== undefined && { headers: { "Content-Type": "application/json" }, body: typeof body === "string" ? body : JSON.stringify(body) })
    });
    const before = vi.mocked(getCurrentUser).mock.calls.length;
    const response = await c.handler(request, { params: Promise.resolve(values) });
    const text = await response.text();
    return { status: response.status, text, reached: vi.mocked(getCurrentUser).mock.calls.length > before };
}

const broken = (status: number, text: string) => status >= 500 || /\n\s+at\s|PrismaClient|Invalid `prisma/.test(text);

describe("API input validation", () => {
    it("sees every route file and every exported handler goes through apiEndpoint", () => {
        const root = path.resolve(__dirname, "../app/api");
        const files = readdirSync(root, { recursive: true }).map(String).filter(file => /(^|[\\/])route\.ts$/.test(file));
        expect(Object.keys(routes)).toHaveLength(files.length);
        for (const file of files) {
            const source = readFileSync(path.join(root, file), "utf8");
            const exported = [...source.matchAll(/export (?:async function|const) (GET|POST|PUT|PATCH|DELETE)\b/g)];
            const wrapped = [...source.matchAll(/export const (GET|POST|PUT|PATCH|DELETE) = apiEndpoint\(/g)];
            if (!file.startsWith("health")) expect(wrapped.length, file).toBe(exported.length);
        }
    });

    it("never answers a single bad value with 5xx, and private handlers are reached", async () => {
        const failures: string[] = [];
        const unreached: string[] = [];
        let reachedProbes = 0;
        const note = (c: (typeof cases)[number], label: string, r: Awaited<ReturnType<typeof probe>>) => {
            if (r.reached) reachedProbes++;
            if (broken(r.status, r.text)) failures.push(`${c.key} ${label} -> ${r.status} ${r.text.slice(0, 120)}`);
        };
        for (const c of cases) {
            await freshFixtures();
            vi.mocked(getCurrentUser).mockResolvedValue(owner);
            const base = await probe(c);
            note(c, "valid", base);
            // The valid request must find its fixtures; a 404 here means the probes below never test validation.
            if (!publicHandlers.has(c.key) && (!base.reached || base.status === 404)) unreached.push(`${c.key} -> ${base.status} ${base.text.slice(0, 80)}`);
            for (const name of c.params) for (const id of badIds) note(c, `${name}=${id}`, await probe(c, { param: [name, id] }));
            if (c.method === "GET") {
                for (const name of queryNames) for (const value of badQuery) {
                    note(c, `?${name}=${value}`, await probe(c, { query: `?${name}=${encodeURIComponent(value)}` }));
                }
            } else {
                for (const raw of ["{", "[]", "null"]) note(c, `body ${raw}`, await probe(c, { body: raw }));
                // status is route-specific (enum per resource), so it is only ever sent broken.
                for (const field of [...Object.keys(baseBody), "status"]) for (const value of [...badValues, "weird"]) {
                    note(c, `${field}=${JSON.stringify(value)?.slice(0, 20)}`, await probe(c, { body: { ...baseBody, [field]: value } }));
                }
            }
        }
        expect(failures).toEqual([]);
        expect(unreached).toEqual([]);
        // Most probes must get past the shared boundary; a regression that rejects everything early fails here.
        expect(reachedProbes).toBeGreaterThan(1_000);
    }, 300_000);

    it("refuses anonymous callers on every private handler", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);
        const leaks: string[] = [];
        for (const c of cases) {
            await freshFixtures();
            const { status, text } = await probe(c);
            if (broken(status, text)) leaks.push(`${c.key} -> ${status} ${text.slice(0, 80)}`);
            else if (!publicHandlers.has(c.key) && ![401, 403].includes(status)) leaks.push(`${c.key} -> ${status} ${text.slice(0, 80)}`);
        }
        expect(leaks).toEqual([]);
    }, 120_000);
});
