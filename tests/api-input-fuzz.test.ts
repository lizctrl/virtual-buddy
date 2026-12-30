import { feedTokenHash, newFeedToken } from "@/app/lib/calendar-feed";
import { acceptedLegal } from "./helpers/legal";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { prisma } from "@/app/lib/db";
import { getCurrentUser, hashPassword, passwordResetToken } from "@/app/lib/auth";
import { toTimeOfDay } from "@/app/lib/api/times";
import { calendarDate, calendarInstant, dayKey, parseDay } from "@/app/lib/calendar";
import { defaultDashboard } from "@/app/lib/dashboard-layout";
import type { User } from "@/app/types/types";
import { authorizeFixtureBusiness, grantFixtureSuperAdmin } from "./helpers/commercial-fixtures";

// TECH-003: bad input must get a controlled 4xx from the handler itself, never a 5xx or leaked Prisma text.
// Each probe starts from a valid request built on real fixtures and breaks one value at a time, so it
// passes the shared input boundary and reaches the route logic.
vi.stubEnv("CRON_SECRET", "fuzz-cron-secret");
vi.mock("@/app/lib/auth", async original => ({ ...await original<object>(), getCurrentUser: vi.fn() }));

type Handler = (request: NextRequest, context: { params: Promise<Record<string, string>> }) => Promise<Response>;
const routes = import.meta.glob<Record<string, unknown>>("../app/api/**/route.ts", { eager: true });
const methods = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
const missingId = "2147483647";

// Anonymous callers may get a 2xx/4xx other than 401/403 here; every other handler must refuse them.
const publicHandlers = new Set([
    "GET /health", "POST /v1/auth/login", "POST /v1/auth/register", "POST /v1/auth/logout",
    "POST /v1/auth/forgot-password", "POST /v1/auth/reset-password",
    "GET /v1/directory", "GET /v1/business/[businessId]", "GET /v1/service",
    "GET /v1/service/[serviceId]", "GET /v1/service/[serviceId]/slots",
    // A public business shows its logo; the banner still needs its owner (tests/dashboard-api.test.ts).
    "GET /v1/business/[businessId]/image/[kind]",
    // The unguessable link is the credential: calendar apps cannot sign in.
    "GET /v1/calendar-feed/[token]",
    // The scheduler has no session: it sends CRON_SECRET (tests/whatsapp-reminders.test.ts).
    "GET /v1/reminders/send"
]);

const badIds = ["abc", "-1", "0", "1.5", "99999999999", missingId];
// The first group breaks the shape (the shared boundary rejects it); the second keeps a valid shape with a
// wrong meaning (missing id, past instant, text over a route's own limit, arrays of broken items) so the
// probe reaches the route logic.
const badValues: unknown[] = [{}, -1, 2_147_483_648, "x".repeat(2_000), "2026-02-30", null,
    Number(missingId), "2020-01-01T00:00:00.000Z", "x".repeat(600), [{}], [null]];
const queryNames = ["page", "limit", "sortBy", "sortOrder", "state", "mine", "business", "from", "to",
    "dueDateFrom", "dueDateTo", "idFrom", "idTo", "excludedIds", "ownerId", "businessId", "userId",
    "serviceId", "name", "catalog", "availability", "workingHours", "appointments", "user", "owner"];
const badQuery = ["-1", "abc", "99999999999999999999", ";drop", "", missingId];

const cases = Object.entries(routes).flatMap(([file, module]) => {
    const route = file.replace("../app/api", "").replace("/route.ts", "");
    const params = [...route.matchAll(/\[(\w+)\]/g)].map(match => match[1]);
    return methods.filter(method => typeof module[method] === "function")
        .map(method => ({ route, method, params, key: `${method} ${route}`, handler: module[method] as Handler }));
});

let owner: User, client: User;
const ids: Record<string, number | string> = {};
let baseBody: Record<string, unknown>;
const fx: Record<string, number> = {};
const password = "password123";
// Only its signature matters to the server.
const png = new Uint8Array(40);
png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
// Costa Rica calendar day `offset` days from today, as YYYY-MM-DD.
const day = (offset: number) => dayKey(new Date(+parseDay(calendarDate(new Date()))! + offset * 86_400_000));

// A fresh set per handler: a valid DELETE archives its row (or deactivates the owner), which would turn
// every later handler's lookup into a 404 before it validated anything.
async function freshFixtures() {
    const run = randomUUID().slice(0, 8);
    const hash = await hashPassword(password);
    const person = (label: string) => prisma.user.create({
        data: { name: "Fuzz", last_name: label, email: `fuzz-${label}-${run}@test`, phone: "1", password: hash, state: true },
        select: { id: true, name: true, last_name: true, email: true, phone: true, state: true }
    }) as Promise<User>;
    [owner, client] = await Promise.all([person("owner"), person("client")]);
    const business = await prisma.business.create({ data: { name: "Fuzz", description: "Fuzz", ownerId: owner.id } });
    await authorizeFixtureBusiness(owner.id, business.id);
    await prisma.business.update({ where: { id: business.id }, data: { logoVersion: "fuzz", images: { create: { kind: "logo", mime: "image/png", data: png } } } });
    const catalog = await prisma.catalog.create({ data: { name: "Fuzz", businessId: business.id } });
    const service = await prisma.service.create({ data: { name: "Fuzz", catalogId: catalog.id, durationMinutes: 30 } });
    const inventory = await prisma.inventory.create({ data: { businessId: business.id } });
    const item = await prisma.item.create({ data: { name: "Fuzz", description: "", cost: 1, quantity: 1, inventoryId: inventory.id } });
    const venue = await prisma.venue.create({ data: { name: "Fuzz", businessId: business.id } });
    const hours = await prisma.workingHours.create({ data: {
        weekDay: "Monday", startTime: toTimeOfDay("09:00")!, endTime: toTimeOfDay("12:00")!, serviceId: service.id
    } });
    const dated = await prisma.availability.create({ data: {
        date: new Date(day(30) + "T00:00:00Z"), startTime: toTimeOfDay("09:00")!, endTime: toTimeOfDay("12:00")!,
        status: "available", serviceId: service.id
    } });
    const appointment = await prisma.appointment.create({ data: {
        userId: client.id, serviceId: service.id, status: "confirmed", dueDate: new Date(Date.now() + 30 * 864e5)
    } });
    const moderation = await prisma.moderation.create({ data: { userId: client.id, businessId: business.id, status: "active" } });
    const notification = await prisma.notification.create({ data: { title: "Fuzz", content: "Fuzz", appointmentId: appointment.id } });
    const profile = await prisma.profile.create({ data: { userId: owner.id, picture: "" } });
    const flexible = await prisma.flexibleAvailability.create({ data: {
        serviceId: service.id, venueId: venue.id, date: new Date(day(20) + "T00:00:00Z"), mode: "INTERVALS",
        hours: [{ start: "09:00", end: "10:00" }], durationMinutes: 30, capacity: 1,
        slots: { create: [{ startsAt: calendarInstant(day(20), "09:00"), endsAt: calendarInstant(day(20), "09:30") }] }
    } });
    const block = await prisma.scheduleBlock.create({ data: {
        businessId: business.id, startsAt: calendarInstant(day(80), "09:00"), endsAt: calendarInstant(day(80), "10:00")
    } });
    Object.assign(fx, { businessId: business.id, serviceId: service.id, venueId: venue.id, flexibleId: flexible.id, blockId: block.id });
    const token = newFeedToken();
    await prisma.calendarFeed.create({ data: { userId: client.id, tokenHash: feedTokenHash(token) } });
    Object.assign(ids, {
        token, kind: "logo",
        appointmentId: appointment.id, availabilityId: dated.id, businessId: business.id, catalogId: catalog.id,
        inventoryId: inventory.id, itemId: item.id, moderationId: moderation.id, notificationId: notification.id,
        profileId: profile.id, serviceId: service.id, userId: owner.id, workingHoursId: hours.id
    });
    // Every field any route reads, with a valid value; probes break one at a time.
    baseBody = {
        name: "Fuzz", last_name: "Fuzz", description: "Fuzz", phone: "1", email: owner.email, password: "password123",
        businessId: business.id, catalogId: catalog.id, serviceId: service.id, inventoryId: inventory.id,
        venueId: venue.id, userId: client.id, id: venue.id, durationMinutes: 30, capacity: 2, cost: 1, quantity: 1,
        date: day(30), weekDay: "Monday", startTime: "09:00", endTime: "10:00", state: true,
        dueDate: new Date(Date.now() + 40 * 864e5).toISOString(), reason: "Fuzz",
        picture: "https://example.test/p.png", cantonCode: null, whatsapp: "88887777", coverColor: "azul", coverArt: "spa", tagline: "Fuzz", replacesWeekly: false, mode: "INTERVALS",
        hours: [{ startTime: "09:00", endTime: "10:00" }], services: [service.id], startsAt: `${day(30)}T15:00:00Z`,
        endsAt: `${day(30)}T16:00:00Z`
    };
}

type Base = { query: string; body: Record<string, unknown> | undefined; headers?: Record<string, string>; /** A binary body, sent as it is. */ file?: Uint8Array<ArrayBuffer> };
type Change = { param?: [string, string]; query?: [string, string]; body?: unknown };

async function freeSlot(dated: boolean) {
    const list = routes["../app/api/v1/service/[serviceId]/slots/route.ts"].GET as Handler;
    const response = await list(new NextRequest("http://test/slots"), { params: Promise.resolve({ serviceId: String(fx.serviceId) }) });
    const slots = (await response.json()).data.slots as { id: number | null; startsAt: string }[];
    // Weekly turns have no slot row (id null) and come first; a dated slot exercises the slotId path.
    const slot = dated ? slots.find(row => row.id !== null)! : slots[0];
    return { dueDate: slot.startsAt, ...(slot.id !== null && { slotId: slot.id }) };
}

// A request that each route accepts with a 2xx, built from its own contract on fresh fixtures.
async function baseFor(c: (typeof cases)[number]): Promise<Base> {
    const scope = `?businessId=${fx.businessId}`;
    const body = (value: Record<string, unknown>) => ({ query: "", body: value });
    switch (c.key) {
        case "GET /v1/commerce": return { query: "", body: undefined };
        case "POST /v1/commerce": return body({ name: "Fuzz request", description: "Fuzz", cantonCode: null });
        case "GET /v1/admin/commerce":
            await grantFixtureSuperAdmin(owner.id);
            return { query: "", body: undefined };
        case "POST /v1/admin/commerce":
            await grantFixtureSuperAdmin(owner.id);
            return body({ action: "plan", name: "Fuzz plan", amount: "100.00", currency: "CRC", intervalMonths: 1 });
        case "PUT /v1/appearance": return body({ theme: "dark" });
        case "PUT /v1/language": return body({ locale: "en" });
        case "PUT /v1/reminders": return body({ active: false });
        case "GET /v1/reminders/send": return { query: "", body: undefined, headers: { Authorization: "Bearer fuzz-cron-secret" } };
        case "PATCH /v1/notification": return body({ ids: [ids.notificationId], read: true });
        case "GET /v1/owner/insights":
        case "GET /v1/owner/overview": return { query: scope, body: undefined };
        case "GET /v1/owner/dashboard": return { query: scope, body: undefined };
        case "PUT /v1/owner/dashboard": return { query: scope, body: { ...defaultDashboard() } };
        case "PUT /v1/business/[businessId]/image/[kind]": return { query: "", body: undefined, file: png };
        case "POST /v1/business":
            await grantFixtureSuperAdmin(owner.id);
            return body({ name: "Fuzz", description: "Fuzz", ownerId: owner.id });
        case "GET /v1/business-schedule": return { query: `${scope}&from=${day(0)}&to=${day(30)}`, body: undefined };
        case "POST /v1/business-schedule": return { query: scope, body: {
            serviceId: fx.serviceId, venueId: fx.venueId, dates: [day(50)], mode: "INTERVALS", hours: [{ start: "09:00", end: "10:00" }] } };
        case "PUT /v1/business-schedule": return { query: scope, body: {
            id: fx.flexibleId, serviceId: fx.serviceId, venueId: fx.venueId, dates: [day(20)], mode: "INTERVALS", hours: [{ start: "11:00", end: "12:00" }] } };
        case "DELETE /v1/business-schedule": return { query: `${scope}&id=${fx.flexibleId}`, body: undefined };
        case "POST /v1/business-schedule/venues": return { query: scope, body: { name: "Fuzz venue", address: "Centro" } };
        case "PUT /v1/business-schedule/venues": return { query: scope, body: { id: fx.venueId, name: "Fuzz", state: true } };
        case "PUT /v1/business-schedule/weekly": return { query: scope, body: {
            venueId: fx.venueId, serviceIds: [fx.serviceId], days: [{ weekDay: "Monday", hours: [{ start: "09:00", end: "12:00" }] }] } };
        case "DELETE /v1/business-schedule/weekly": return { query: scope, body: undefined };
        case "GET /v1/schedule-block": return { query: scope, body: undefined };
        case "POST /v1/schedule-block": return { query: scope, body: { startsAt: `${day(70)}T09:00`, endsAt: `${day(70)}T10:00`, reason: "Fuzz" } };
        case "DELETE /v1/schedule-block": return { query: `${scope}&id=${fx.blockId}`, body: undefined };
        case "DELETE /v1/service/[serviceId]":
            // A service with upcoming appointments answers 409.
            await prisma.appointment.updateMany({ where: { serviceId: fx.serviceId }, data: { status: "cancelled" } });
            return { query: "", body: undefined };
        case "GET /v1/availability": return { query: `?serviceId=${fx.serviceId}`, body: undefined };
        case "POST /v1/appointment": return body({ serviceId: fx.serviceId, ...await freeSlot(true) });
        case "POST /v1/business/[businessId]/appointments":
            return body({ serviceId: fx.serviceId, ...await freeSlot(true), client: { type: "external", name: "Fuzz", phone: "88887777", email: "fuzz@example.test" }, source: "PHONE", internalNote: "Fuzz", notify: true });
        case "POST /v1/business/[businessId]/client-lookup": return body({ email: "fuzz@example.test" });
        case "PUT /v1/appointment/[appointmentId]": return body(await freeSlot(false));
        case "POST /v1/moderation": return body({ businessId: fx.businessId, userId: client.id, status: "banned", reason: "Fuzz" });
        case "PUT /v1/moderation/[moderationId]": return body({ status: "banned", reason: "Fuzz" });
        case "POST /v1/profile": return body({ ...baseBody, userId: owner.id });
        case "POST /v1/auth/login": return body({ email: owner.email, password });
        case "POST /v1/auth/forgot-password": return body({ email: owner.email });
        case "POST /v1/auth/reset-password":
            return body({ password: "password456", token: passwordResetToken(await prisma.user.findUniqueOrThrow({ where: { id: owner.id }, select: { id: true, password: true } })) });
        case "POST /v1/auth/legal": return body({ ...acceptedLegal });
        case "POST /v1/auth/register": return body({ ...acceptedLegal, name: "Fuzz", last_name: "Fuzz", phone: "1", password, email: `new-${randomUUID().slice(0, 8)}@test` });
        default: return { query: "", body: c.method === "GET" || c.method === "DELETE" ? undefined : baseBody };
    }
}

async function probe(c: (typeof cases)[number], base: Base, change: Change = {}) {
    const values = Object.fromEntries(c.params.map(name => [name, String(ids[name] ?? missingId)]));
    if (change.param) values[change.param[0]] = change.param[1];
    const query = new URLSearchParams(base.query);
    if (change.query) query.set(...change.query);
    const search = query.toString() ? "?" + query : "";
    const url = "http://test" + c.route.replace(/\[(\w+)\]/g, (_, name) => encodeURIComponent(values[name])) + search;
    const body = c.method === "GET" ? undefined : "body" in change ? change.body : base.body;
    const request = new NextRequest(url, {
        method: c.method, headers: base.headers,
        ...(base.file && { headers: { "Content-Type": "image/png" }, body: base.file }),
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

    it("never answers a single bad value with 5xx, and every valid request succeeds", async () => {
        const failures: string[] = [];
        const notOk: string[] = [];
        const uncovered: string[] = [];
        let reachedProbes = 0;
        const note = (c: (typeof cases)[number], label: string, r: Awaited<ReturnType<typeof probe>>) => {
            if (r.reached) reachedProbes++;
            if (broken(r.status, r.text)) failures.push(`${c.key} ${label} -> ${r.status} ${r.text.slice(0, 120)}`);
        };
        for (const c of cases) {
            await freshFixtures();
            vi.mocked(getCurrentUser).mockResolvedValue(owner);
            const base = await baseFor(c);
            // The valid request runs first (later probes may reuse what it created) except DELETE, which runs it
            // last because it archives the row the probes need.
            const checkValid = async () => {
                const valid = await probe(c, base);
                note(c, "valid", valid);
                // Only a 2xx proves the request was complete and matched the route's contract.
                if (valid.status < 200 || valid.status > 299) notOk.push(`${c.key} -> ${valid.status} ${valid.text.slice(0, 100)}`);
            };
            if (c.method !== "DELETE") await checkValid();
            // Coverage counts only probes that keep the base's route ids and businessId: those are not refused
            // by the ownership lookup right after getCurrentUser, so reaching it means reaching the route logic.
            let inScope = 0, reachedInScope = 0;
            const mutated = async (label: string, change: Change) => {
                const r = await probe(c, base, change);
                // Only the query's businessId and id are excluded; the same names in the body still count.
                const scoped = !change.param && !["businessId", "id"].includes(change.query?.[0] ?? "");
                if (scoped) inScope++;
                if (scoped && r.reached) reachedInScope++;
                note(c, label, r);
            };
            for (const name of c.params) for (const id of badIds) await mutated(`${name}=${id}`, { param: [name, id] });
            if (c.method === "GET" || c.method === "DELETE") {
                const names = [...new Set([...new URLSearchParams(base.query).keys(), ...(c.method === "GET" ? queryNames : [])])];
                for (const name of names) for (const value of badQuery) await mutated(`?${name}=${value}`, { query: [name, value] });
            }
            if (c.method !== "GET" && base.body) {
                for (const raw of ["{", "[]", "null"]) await mutated(`body ${raw}`, { body: raw });
                // status is route-specific (enum per resource), so it is also sent broken where the base omits it.
                for (const field of [...new Set([...Object.keys(base.body), "status"])]) for (const value of [...badValues, "weird"]) {
                    await mutated(`${field}=${JSON.stringify(value)?.slice(0, 20)}`, { body: { ...base.body, [field]: value } });
                }
            }
            if (c.method === "DELETE") await checkValid();
            if (!publicHandlers.has(c.key) && inScope > 0 && reachedInScope === 0) uncovered.push(c.key);
        }
        expect(failures).toEqual([]);
        expect(notOk).toEqual([]);
        // Per handler: at least one broken-value probe must get past the shared boundary into the route.
        expect(uncovered).toEqual([]);
        expect(reachedProbes).toBeGreaterThan(1_000);
    }, 600_000);

    it("refuses another owner on every schedule handler", async () => {
        const leaks: string[] = [];
        const scheduleCases = cases.filter(c => /^\/v1\/(business-schedule|schedule-block)/.test(c.route));
        // Update deliberately when a schedule handler is added or removed; 0 would make this pass untested.
        expect(scheduleCases).toHaveLength(11);
        // These touch only their own business, so with the intruder's own businessId a 2xx is legitimate.
        const ownOnly = new Set(["GET /v1/business-schedule", "GET /v1/schedule-block",
            "POST /v1/business-schedule/venues", "POST /v1/schedule-block"]);
        for (const c of scheduleCases) {
            await freshFixtures();
            const base = await baseFor(c);
            const intruder = await prisma.user.create({
                data: { name: "Fuzz", last_name: "intruder", email: `fuzz-intruder-${randomUUID().slice(0, 8)}@test`, phone: "1", password: "unused", state: true },
                select: { id: true, name: true, last_name: true, email: true, phone: true, state: true }
            }) as User;
            const other = await prisma.business.create({ data: { name: "Fuzz other", description: "Fuzz", ownerId: intruder.id } });
            await authorizeFixtureBusiness(intruder.id, other.id);
            vi.mocked(getCurrentUser).mockResolvedValue(intruder);
            // The first owner's valid request, sent by an owner of another business.
            const foreign = await probe(c, base);
            if (![403, 404].includes(foreign.status)) leaks.push(`${c.key} -> ${foreign.status} ${foreign.text.slice(0, 80)}`);
            if (!ownOnly.has(c.key)) {
                // The intruder's own businessId with the first owner's venue, service, slot or block ids.
                const own = await probe(c, base, { query: ["businessId", String(other.id)] });
                if (own.status >= 200 && own.status < 300) leaks.push(`${c.key} own businessId -> ${own.status} ${own.text.slice(0, 80)}`);
            }
            // Positive control on the same rows: the owner still succeeds, so the intruder changed nothing.
            vi.mocked(getCurrentUser).mockResolvedValue(owner);
            const control = await probe(c, base);
            if (control.status < 200 || control.status > 299) leaks.push(`${c.key} owner control -> ${control.status} ${control.text.slice(0, 80)}`);
        }
        expect(leaks).toEqual([]);
    }, 120_000);

    it("refuses anonymous callers on every private handler", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null);
        const leaks: string[] = [];
        for (const c of cases) {
            await freshFixtures();
            const { status, text } = await probe(c, await baseFor(c));
            if (broken(status, text)) leaks.push(`${c.key} -> ${status} ${text.slice(0, 80)}`);
            else if (!publicHandlers.has(c.key) && ![401, 403].includes(status)) leaks.push(`${c.key} -> ${status} ${text.slice(0, 80)}`);
        }
        expect(leaks).toEqual([]);
    }, 120_000);
});
