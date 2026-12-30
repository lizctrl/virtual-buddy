import ICAL from "ical.js";
import * as calendarFeed from "@/app/api/v1/calendar-feed/route";
import * as calendarFeedFile from "@/app/api/v1/calendar-feed/[token]/route";
import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/app/lib/db";
import { authorizeFixtureBusiness } from "./helpers/commercial-fixtures";
import { listBookingStarts } from "@/app/lib/booking";
import { comparePassword, generateToken, getCurrentUser, hashPassword, passwordResetToken } from "@/app/lib/auth";
import * as forgotPassword from "@/app/api/v1/auth/forgot-password/route";
import * as resetPassword from "@/app/api/v1/auth/reset-password/route";
import * as login from "@/app/api/v1/auth/login/route";
import type { User } from "@/app/types/types";
import * as businesses from "@/app/api/v1/business/route";
import * as businessDetail from "@/app/api/v1/business/[businessId]/route";
import * as directory from "@/app/api/v1/directory/route";
import * as catalogs from "@/app/api/v1/catalog/route";
import * as catalogDetail from "@/app/api/v1/catalog/[catalogId]/route";
import * as services from "@/app/api/v1/service/route";
import * as serviceDetail from "@/app/api/v1/service/[serviceId]/route";
import * as slots from "@/app/api/v1/service/[serviceId]/slots/route";
import * as inventory from "@/app/api/v1/inventory/route";
import * as inventoryDetail from "@/app/api/v1/inventory/[inventoryId]/route";
import * as items from "@/app/api/v1/item/route";
import * as itemDetail from "@/app/api/v1/item/[itemId]/route";
import * as working from "@/app/api/v1/workingHours/route";
import * as dated from "@/app/api/v1/availability/route";
import * as schedule from "@/app/api/v1/business-schedule/route";
import * as appointments from "@/app/api/v1/appointment/route";
import * as appointmentDetail from "@/app/api/v1/appointment/[appointmentId]/route";
import { calendarDate, calendarInstant, dayKey, parseDay } from "@/app/lib/calendar";
import * as rateLimits from "@/app/lib/api/rate-limit";
import { apiEndpoint } from "@/app/lib/api/endpoint";
import { consumeRateLimit, rateDenied, trustedRateAddress } from "@/app/lib/api/rate-limit";

// after() needs a running Next request; here its work is awaited by the test.
const deferred: Promise<unknown>[] = [];
vi.mock("next/server", async original => ({ ...await original<object>(), after: (task: () => Promise<unknown>) => { deferred.push(task()); } }));
vi.mock("@/app/lib/auth", async original => ({ ...await original<object>(), getCurrentUser: vi.fn() }));
const signIn = (user: User | null) => vi.mocked(getCurrentUser).mockResolvedValue(user);
const request = (path: string, method = "GET", body?: unknown) => new NextRequest("http://test" + path, {
    method, ...(body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
});
const context = <K extends string>(key: K, value: number) => ({ params: Promise.resolve({ [key]: String(value) } as Record<K, string>) });
// Unique per run: this file does not truncate, so fixed emails collide on a rerun.
const run = randomUUID().slice(0, 8);
let owner: User, other: User, client: User;
let businessId: number, catalogId: number, serviceId: number, inventoryId: number, itemId: number, venueId: number;

beforeAll(async () => {
    const make = (label: string) => prisma.user.create({
        data: { name: "Backend", last_name: label, email: "backend-" + label + "-" + run + "@test", phone: "1", password: "unused", state: true },
        select: { id: true, name: true, last_name: true, email: true, phone: true, state: true }
    });
    [owner, other, client] = await Promise.all([make("owner"), make("other"), make("client")]);
    businessId = (await prisma.business.create({ data: { name: "Backend business", description: "Synthetic", ownerId: owner.id } })).id;
    await authorizeFixtureBusiness(owner.id, businessId);
    catalogId = (await prisma.catalog.create({ data: { name: "Backend catalog", businessId } })).id;
    serviceId = (await prisma.service.create({ data: { name: "Backend service", catalogId, durationMinutes: 30 } })).id;
    inventoryId = (await prisma.inventory.create({ data: { businessId } })).id;
    itemId = (await prisma.item.create({ data: { name: "Backend item", description: "", cost: 1, quantity: 1, inventoryId } })).id;
    venueId = (await prisma.venue.create({ data: { name: "Backend venue", businessId } })).id;
});
beforeEach(() => signIn(owner));

describe("backend sprint input and isolation", () => {
    it("rejects malformed CRUD payloads with controlled 4xx responses", async () => {
        const cases = [
            () => catalogs.POST(request("/catalog", "POST", { name: {}, businessId })),
            () => services.POST(request("/service", "POST", { name: "x", catalogId: "1" })),
            () => inventory.POST(request("/inventory", "POST", { businessId: 1.2 })),
            () => items.POST(request("/item", "POST", { name: "x", description: "", inventoryId, cost: -1, quantity: 1 })),
            () => items.POST(request("/item", "POST", { name: "x", description: "", inventoryId, cost: 1, quantity: "one" })),
            () => working.POST(request("/hours", "POST", { serviceId, weekDay: "Monday", startTime: {}, endTime: "10:00" })),
            () => dated.POST(request("/dated", "POST", { serviceId, date: "2026-02-30", startTime: "09:00", endTime: "10:00" })),
            () => itemDetail.PUT(request("/item", "PUT", { inventoryId: [] }), context("itemId", itemId)),
            () => catalogDetail.PUT(request("/catalog", "PUT", { name: null }), context("catalogId", catalogId))
        ];
        for (const run of cases) {
            const response = await run();
            expect(response.status).toBe(400);
            expect((await response.json()).message).toBeTypeOf("string");
            expect(response.headers.get("x-request-id")).toBeTruthy();
        }
    });

    it("rejects invalid JSON, root values and bodies exceeding 64 KiB", async () => {
        for (const body of [null, [], "text", 123]) {
            expect((await catalogs.POST(request("/catalog", "POST", body))).status).toBe(400);
        }
        expect((await catalogs.POST(new NextRequest("http://test/catalog", {
            method: "POST", headers: { "Content-Type": "application/json" }, body: "{"
        }))).status).toBe(400);
        expect((await catalogs.POST(request("/catalog", "POST", { name: "x", businessId, extra: "x".repeat(66_000) }))).status).toBe(413);
    });

    it("rejects IDs outside PostgreSQL range and pathological pagination", async () => {
        expect((await itemDetail.GET(request("/item"), { params: Promise.resolve({ itemId: "999999999999999999" }) })).status).toBe(400);
        expect((await catalogs.GET(request("/catalog?businessId=999999999999999999"))).status).toBe(400);
        expect((await catalogs.GET(request("/catalog?page=999999999999&limit=100"))).status).toBe(400);
    });

    it("keeps valid CRUD response shapes and same-business relationships", async () => {
        const created = await catalogs.POST(request("/catalog", "POST", { name: "Valid", businessId }));
        expect(created.status).toBe(200);
        expect((await created.json()).data.catalog.name).toBe("Valid");
        expect((await itemDetail.GET(request("/item"), context("itemId", itemId))).status).toBe(200);
        signIn(other);
        expect((await itemDetail.GET(request("/item"), context("itemId", itemId))).status).toBe(404);
        expect((await inventoryDetail.GET(request("/inventory"), context("inventoryId", inventoryId))).status).toBe(404);
        const list = await items.GET(request("/item?state=true"));
        expect((await list.json()).data.items.some((row: { id: number }) => row.id === itemId)).toBe(false);
    });

    it("does not expose an active service through any inactive public ancestor", async () => {
        for (const level of ["owner", "business", "catalog", "service"]) {
            const account = await prisma.user.create({
                data: { name: "Public fixture", last_name: level, email: "backend-hidden-" + level + "-" + run + "@test",
                    phone: "1", password: "unused", state: level !== "owner" }
            });
            const business = await prisma.business.create({ data: {
                name: "Hidden " + level, description: "Synthetic", ownerId: account.id, state: level !== "business"
            } });
            await authorizeFixtureBusiness(account.id, business.id);
            const catalog = await prisma.catalog.create({ data: { name: "Hidden", businessId: business.id, state: level !== "catalog" } });
            const service = await prisma.service.create({ data: { name: "Hidden", catalogId: catalog.id, state: level !== "service" } });
            const list = await services.GET(request(`/service?state=true&idFrom=${service.id}&idTo=${service.id}`));
            expect((await list.json()).data.catalogs.some((row: { id: number }) => row.id === service.id)).toBe(false);
            expect((await serviceDetail.GET(request("/service"), context("serviceId", service.id))).status).toBe(404);
            expect((await slots.GET(request("/slots"), context("serviceId", service.id))).status).toBe(404);
            if (["owner", "business"].includes(level)) {
                expect((await businessDetail.GET(request("/business"), context("businessId", business.id))).status).toBe(404);
                const publicRows = await directory.GET(request("/directory?limit=100"));
                expect((await publicRows.json()).data.businesses.some((row: { id: number }) => row.id === business.id)).toBe(false);
            }
        }
    });

    it("filters archived relationships and refuses writes to archived items", async () => {
        const hiddenService = await prisma.service.create({ data: { name: "Archived", catalogId, state: false } });
        const detail = await catalogDetail.GET(request("/catalog?service=true"), context("catalogId", catalogId));
        expect((await detail.json()).data.catalog.services.some((row: { id: number }) => row.id === hiddenService.id)).toBe(false);
        const archivedInventory = await prisma.inventory.create({ data: { businessId, state: false } });
        const archivedItem = await prisma.item.create({ data: { name: "Hidden", description: "", cost: 0, quantity: 0, inventoryId: archivedInventory.id } });
        expect((await itemDetail.GET(request("/item"), context("itemId", archivedItem.id))).status).toBe(404);
        const disabled = await prisma.item.create({ data: { name: "Hidden", description: "", cost: 0, quantity: 0, inventoryId, state: false } });
        expect((await itemDetail.PUT(request("/item", "PUT", { inventoryId }), context("itemId", disabled.id))).status).toBe(404);
        const businessesList = await businesses.GET(request("/business?state=true&inventory=true"));
        expect(businessesList.status).toBe(200);
    });
});

describe("distributed rate limiting", () => {
    it("stops the handler on rate rejection and shared-store outages", async () => {
        const handler = vi.fn(async (request: Request) => Response.json({ reached: request.url }));
        const endpoint = apiEndpoint(handler, "probe", "GET");
        const limiter = vi.spyOn(rateLimits, "limitApiRequest");
        const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
        try {
            limiter.mockResolvedValueOnce({ allowed: false, limit: 1, remaining: 0, retryAfterSeconds: 5 });
            const denied = await endpoint(new Request("http://test/probe"));
            expect(denied.status).toBe(429);
            expect(denied.headers.get("retry-after")).toBe("5");
            limiter.mockRejectedValueOnce(new rateLimits.RateLimitUnavailable("Protección temporalmente no disponible."));
            const unavailable = await endpoint(new Request("http://test/probe"));
            expect(unavailable.status).toBe(503);
            expect(unavailable.headers.get("x-request-id")).toBeTruthy();
            expect((await unavailable.json()).code).toBe("ServiceUnavailable");
            expect(handler).not.toHaveBeenCalled();
        } finally { limiter.mockRestore(); log.mockRestore(); }
    });

    it("enforces one atomic budget across independent database connections", async () => {
        const second = new PrismaClient();
        try {
            const policy = { scope: "race-" + randomUUID(), limit: 3, windowMs: 60_000 };
            const results = await Promise.all(Array.from({ length: 12 }, (_, index) =>
                consumeRateLimit(policy, "synthetic-client@example.invalid", index % 2 ? second : prisma)));
            expect(results.filter(result => result.allowed)).toHaveLength(3);
            const denied = rateDenied(results.find(result => !result.allowed)!);
            expect(denied.status).toBe(429);
            expect(Number(denied.headers.get("retry-after"))).toBeGreaterThan(0);
            expect((await denied.json()).code).toBe("TooManyRequests");
            const rows = await prisma.requestRateLimit.findMany();
            expect(rows.some(row => row.id.includes("@") || row.id.includes("synthetic-client"))).toBe(false);
        } finally {
            await second.$disconnect();
        }
    });

    it("resets an expired budget while isolating identities and endpoint scopes", async () => {
        const scope = "expiry-" + randomUUID();
        const policy = { scope, limit: 1, windowMs: 20 };
        expect((await consumeRateLimit(policy, "first")).allowed).toBe(true);
        expect((await consumeRateLimit(policy, "other")).allowed).toBe(true);
        expect((await consumeRateLimit({ ...policy, scope: scope + "-other" }, "first")).allowed).toBe(true);
        await new Promise(resolve => setTimeout(resolve, 35));
        expect((await consumeRateLimit(policy, "first")).allowed).toBe(true);
    });

    it("ignores spoofed forwarded headers when no trusted proxy is configured", () => {
        vi.stubEnv("RATE_LIMIT_TRUST_PROXY", "");
        try {
            const a = trustedRateAddress(new Request("http://test", { headers: { "x-forwarded-for": "1.2.3.4" } }));
            const b = trustedRateAddress(new Request("http://test", { headers: { "x-forwarded-for": "4.3.2.1" } }));
            expect(a).toBe(b);
        } finally { vi.unstubAllEnvs(); }
    });

    it("groups IPv6 addresses by /64 and keeps IPv4 clients apart", () => {
        vi.stubEnv("RATE_LIMIT_TRUST_PROXY", "vercel");
        vi.stubEnv("VERCEL", "1");
        const address = (value: string) => trustedRateAddress(new Request("http://test", { headers: { "x-vercel-forwarded-for": value } }));
        try {
            expect(address("2001:db8:1:2:aaaa::1")).toBe(address("2001:0DB8:0001:0002::ffff"));
            expect(address("2001:db8::1")).toBe(address("2001:db8:0:0:9::"));
            expect(address("2001:db8:1:2::1")).not.toBe(address("2001:db8:1:3::1"));
            expect(address("::ffff:1.2.3.4")).toBe(address("1.2.3.4"));
            expect(address("1.2.3.4")).not.toBe(address("1.2.3.5"));
        } finally { vi.unstubAllEnvs(); }
    });

    describe("login attempts", () => {
        const password = "correct-password";
        let email: string;
        const attempt = (network: string, secret: string, address = email) => login.POST(new NextRequest("http://test/login", {
            method: "POST", headers: { "Content-Type": "application/json", "x-vercel-forwarded-for": network },
            body: JSON.stringify({ email: address, password: secret })
        }));
        // Fresh documentation addresses per run: buckets survive between runs.
        const network = () => "2001:db8:" + randomUUID().slice(0, 4) + ":" + randomUUID().slice(0, 4) + "::1";

        beforeEach(async () => {
            vi.stubEnv("RATE_LIMIT_TEST_BYPASS", "");
            vi.stubEnv("RATE_LIMIT_TRUST_PROXY", "vercel");
            vi.stubEnv("VERCEL", "1");
            email = "login-" + randomUUID() + "@test.example";
            await prisma.user.create({ data: { name: "Login", last_name: "Test", email, phone: "1", password: await hashPassword(password), state: true } });
        });
        afterEach(() => { vi.unstubAllEnvs(); });

        it("blocks the guessing network without locking the owner out", async () => {
            const attacker = network();
            for (let index = 0; index < 10; index++) expect((await attempt(attacker, "wrong-password")).status).toBe(401);
            // Changing the capitals of the email does not open a new budget.
            expect((await attempt(attacker, "wrong-password", email.toUpperCase())).status).toBe(429);
            expect((await attempt(attacker, password)).status).toBe(429);
            expect((await attempt(network(), password)).status).toBe(200);
        });

        it("does not spend the budget on correct passwords", async () => {
            const home = network();
            for (let index = 0; index < 12; index++) expect((await attempt(home, password)).status).toBe(200);
        });

        it("never lets parallel guesses exceed the budget", async () => {
            const attacker = network();
            const statuses = (await Promise.all(Array.from({ length: 20 }, () => attempt(attacker, "wrong-password")))).map(response => response.status);
            expect(statuses.filter(status => status === 401)).toHaveLength(10);
            expect(statuses.filter(status => status === 429)).toHaveLength(10);
        });

        it("still stops guesses spread over many networks", async () => {
            for (let index = 0; index < rateLimits.ratePolicies.loginAccount.limit; index++) {
                await consumeRateLimit(rateLimits.ratePolicies.loginAccount, email);
            }
            expect((await attempt(network(), password)).status).toBe(429);
        });
    });

    it("fails closed if the shared store is unavailable", async () => {
        const unavailable = new PrismaClient({ datasourceUrl: "postgresql://unused:unused@127.0.0.1:1/unavailable_test?connect_timeout=1" });
        try {
            await expect(consumeRateLimit({ scope: "outage", limit: 1, windowMs: 1000 }, "a", unavailable))
                .rejects.toThrow("Protección temporalmente no disponible.");
        } finally { await unavailable.$disconnect(); }
    });
});

describe("group booking participant contract", () => {
    it("shares capacity, protects participant reads and releases seats on owner cancellation", async () => {
        const today = parseDay(calendarDate(new Date()))!;
        const day = dayKey(new Date(+today + 25 * 86_400_000));
        expect((await schedule.POST(request("/schedule?businessId=" + businessId, "POST", {
            serviceId, venueId, dates: [day], mode: "GROUP", hours: [{ start: "15:00" }], durationMinutes: 60, capacity: 2
        }))).status).toBe(201);
        const offered = await slots.GET(request("/slots"), context("serviceId", serviceId));
        const { service: shown, slots: published } = (await offered.json()).data;
        // The booking page names the business; nothing private about it travels.
        expect(shown).toEqual({ id: serviceId, name: "Backend service", durationMinutes: 30, business: "Backend business", businessId, coverColor: null, logoVersion: null, priceAmount: null, currency: null });
        const slot = published.find((row: { mode: string }) => row.mode === "GROUP");
        expect(slot).toMatchObject({ capacity: 2, remaining: 2 });
        const body = { serviceId, dueDate: calendarInstant(day, "15:00").toISOString(), slotId: slot.id };
        signIn(client);
        const first = await appointments.POST(request("/appointment", "POST", body));
        expect(first.status).toBe(201);
        expect((await appointments.POST(request("/appointment", "POST", body))).status).toBe(409);
        const appointmentId = (await first.json()).data.appointment.id;
        signIn(other);
        expect((await appointments.POST(request("/appointment", "POST", body))).status).toBe(201);
        signIn(owner);
        expect((await appointments.POST(request("/appointment", "POST", body))).status).toBe(409);
        const url = "/appointment?ownerId=" + owner.id + "&businessId=" + businessId + "&flexibleSlotId=" + slot.id + "&state=true";
        const participants = await appointments.GET(request(url));
        const rows = (await participants.json()).data.appointments;
        expect(rows).toHaveLength(2);
        expect(rows.every((row: { flexibleSlotId: number }) => row.flexibleSlotId === slot.id)).toBe(true);
        expect(rows[0].user.email).toBeTypeOf("string");
        signIn(client);
        const personal = await appointments.GET(request(url + "&mine=true"));
        expect((await personal.json()).data.appointments).toHaveLength(1);
        signIn(other);
        expect((await appointmentDetail.DELETE(request("/appointment", "DELETE"), context("appointmentId", appointmentId))).status).toBe(404);
        signIn(owner);
        expect((await appointmentDetail.DELETE(request("/appointment", "DELETE"), context("appointmentId", appointmentId))).status).toBe(200);
        const free = await slots.GET(request("/slots"), context("serviceId", serviceId));
        expect((await free.json()).data.slots.find((row: { id: number }) => row.id === slot.id).remaining).toBe(1);
    });

    it("repeats a session on several dates with separate seats, all or none", async () => {
        const today = +parseDay(calendarDate(new Date()))!;
        const [first, second, third] = [40, 42, 44].map(offset => dayKey(new Date(today + offset * 86_400_000)));
        const url = "/schedule?businessId=" + businessId;
        const input = { serviceId, venueId, dates: [first, second], mode: "GROUP", hours: [{ start: "19:00" }], durationMinutes: 60, capacity: 1 };
        expect((await schedule.POST(request(url, "POST", input))).status).toBe(201);
        const rows = () => prisma.flexibleSlot.findMany({
            where: { state: true, startsAt: { in: [first, second, third].map(day => calendarInstant(day, "19:00")) } }, orderBy: { startsAt: "asc" }
        });
        const created = await rows();
        expect(created).toHaveLength(2);
        expect(new Set(created.map(row => row.availabilityId)).size).toBe(2);
        // The free third date is not saved when the second one overlaps.
        expect((await schedule.POST(request(url, "POST", { ...input, dates: [third, second] }))).status).toBe(409);
        expect(await rows()).toHaveLength(2);
        expect((await schedule.PUT(request(url, "PUT", { ...input, id: created[0].availabilityId }))).status).toBe(400);
        const book = (slot: { id: number; startsAt: Date }) => appointments.POST(request("/appointment", "POST", { serviceId, dueDate: slot.startsAt.toISOString(), slotId: slot.id }));
        signIn(client);
        expect((await book(created[0])).status).toBe(201);
        signIn(other);
        expect((await book(created[0])).status).toBe(409);
        expect((await book(created[1])).status).toBe(201);
        signIn(owner);
    });

    it("lets clients cancel only their own future booking, once, and frees the seat", async () => {
        const day = dayKey(new Date(+parseDay(calendarDate(new Date()))! + 27 * 86_400_000));
        expect((await schedule.POST(request("/schedule?businessId=" + businessId, "POST", {
            serviceId, venueId, dates: [day], mode: "GROUP", hours: [{ start: "18:00" }], durationMinutes: 60, capacity: 1
        }))).status).toBe(201);
        const startsAt = calendarInstant(day, "18:00").toISOString();
        const offered = async () => (await (await slots.GET(request("/slots"), context("serviceId", serviceId))).json()).data.slots
            .find((row: { startsAt: string }) => row.startsAt === startsAt);
        const slot = await offered();
        const book = () => appointments.POST(request("/appointment", "POST", { serviceId, dueDate: startsAt, slotId: slot.id }));
        const cancel = (id: number) => appointmentDetail.DELETE(request("/appointment", "DELETE"), context("appointmentId", id));
        const notices = (id: number) => prisma.notification.count({ where: { appointmentId: id, title: "Cita cancelada" } });

        signIn(client);
        const id = (await (await book()).json()).data.appointment.id as number;
        expect(await offered()).toBeUndefined();
        // Clients never gain the owner's changes, and other accounts learn nothing.
        for (const body of [{ status: "cancelled" }, { status: "rejected" }, { dueDate: startsAt }]) {
            expect((await appointmentDetail.PUT(request("/appointment", "PUT", body), context("appointmentId", id))).status).toBe(404);
        }
        signIn(other);
        expect((await cancel(id)).status).toBe(404);
        signIn(null);
        expect((await cancel(id)).status).toBe(401);
        expect((await prisma.appointment.findUniqueOrThrow({ where: { id } })).status).toBe("confirmed");

        // Even while the business is hidden, a client can free the seat. Simultaneous requests notify once.
        await prisma.business.update({ where: { id: businessId }, data: { state: false } });
        signIn(client);
        try {
            const results = await Promise.all([cancel(id), cancel(id), cancel(id)]);
            expect(results.map(row => row.status)).toEqual([200, 200, 200]);
            expect((await results[0].json()).data.appointment).toEqual({ id, status: "cancelled", dueDate: startsAt });
        } finally { await prisma.business.update({ where: { id: businessId }, data: { state: true } }); }
        expect(await notices(id)).toBe(1);
        const notice = await prisma.notification.findFirstOrThrow({ where: { appointmentId: id, title: "Cita cancelada" } });
        expect(notice.content).toContain(`#${id}.\nBackend client · Backend service · Backend business\n`);
        expect((await offered()).remaining).toBe(1);
        signIn(other);
        expect((await book()).status).toBe(201);
        // Repeating an old cancellation cannot touch whoever booked the seat afterwards.
        signIn(client);
        expect((await cancel(id)).status).toBe(200);
        expect(await notices(id)).toBe(1);
        expect(await offered()).toBeUndefined();
    });

    it("emails both parties once after a saved cancellation and never undoes it", async () => {
        const make = (userId = client.id) => prisma.appointment.create({
            data: { userId, serviceId, status: "confirmed", dueDate: new Date(Date.now() + 86_400_000), description: "Nota privada" }
        });
        const cancel = async (id: number) => {
            const response = await appointmentDetail.DELETE(request("/appointment", "DELETE"), context("appointmentId", id));
            return { status: response.status, data: (await response.json()).data };
        };
        const byClient = await make(), byOwner = await make(), own = await make(owner.id), failing = await make();
        const status: Record<number, string | undefined> = {};
        const mail = vi.fn(async (...args: Parameters<typeof fetch>) => {
            // The cancellation must already be committed when the provider is called.
            const id = Number(new Headers(args[1]?.headers).get("Idempotency-Key")?.split("/")[1]);
            status[id] = (await prisma.appointment.findUnique({ where: { id } }))?.status;
            return new Response(null, { status: id === failing.id ? 500 : 200 });
        });
        vi.stubEnv("RESEND_API_KEY", "test-key");
        vi.stubEnv("BOOKING_EMAIL_FROM", "citas@example.test");
        vi.stubGlobal("fetch", mail);
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        try {
            const sent = () => mail.mock.calls.map(call => ({ key: new Headers(call[1]?.headers).get("Idempotency-Key"), body: JSON.parse(String(call[1]?.body)) as { to: string[]; subject: string; text: string }[] }));
            signIn(client);
            expect(await cancel(byClient.id)).toMatchObject({ status: 200, data: { email: "accepted" } });
            const [first] = sent();
            expect(first.key).toBe(`booking-cancellation/${byClient.id}`);
            expect(first.body.map(row => row.to[0]).sort()).toEqual([client.email, owner.email].sort());
            expect(first.body[0].subject).toBe(`Cita cancelada · Reserva #${byClient.id}`);
            expect(first.body[0].text).toContain("El cliente canceló la cita.");
            expect(first.body[0].text).not.toMatch(/Nota privada|@test/);
            // Repeated, foreign and late requests send nothing.
            const repeated = await cancel(byClient.id);
            expect(repeated.status).toBe(200);
            expect(repeated.data).not.toHaveProperty("email");
            signIn(other);
            expect((await cancel(byOwner.id)).status).toBe(404);
            expect(mail).toHaveBeenCalledTimes(1);

            signIn(owner);
            expect(await cancel(byOwner.id)).toMatchObject({ status: 200, data: { email: "accepted" } });
            expect(sent()[1].body[0].text).toContain("El negocio canceló la cita.");
            await cancel(own.id);
            expect(sent()[2].body).toHaveLength(1);
            signIn(client);
            expect(await cancel(failing.id)).toMatchObject({ status: 200, data: { email: "failed", appointment: { status: "cancelled" } } });
            expect(Object.values(status)).toEqual(["cancelled", "cancelled", "cancelled", "cancelled"]);
        } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); log.mockRestore(); }
    });

    it("tells both parties the reason when the business cancels or moves a booking", async () => {
        const make = () => prisma.appointment.create({ data: { userId: client.id, serviceId, status: "confirmed", dueDate: new Date(Date.now() + 86_400_000) } });
        const put = async (id: number, body: object) => {
            const response = await appointmentDetail.PUT(request("/appointment", "PUT", body), context("appointmentId", id));
            return { status: response.status, data: (await response.json()).data };
        };
        const cancelled = await make(), moved = await make();
        const mail = vi.fn(async (...args: Parameters<typeof fetch>) => { void args; return new Response(null, { status: 200 }); });
        vi.stubEnv("RESEND_API_KEY", "test-key");
        vi.stubEnv("BOOKING_EMAIL_FROM", "citas@example.test");
        vi.stubGlobal("fetch", mail);
        try {
            signIn(owner);
            expect((await put(cancelled.id, { status: "cancelled", reason: "x".repeat(501) })).status).toBe(400);
            expect(await put(cancelled.id, { status: "cancelled", reason: " Emergencia " })).toMatchObject({ status: 200, data: { email: "accepted" } });
            const free = (await listBookingStarts(serviceId))!.slots[0];
            signIn(client);
            expect((await put(moved.id, { dueDate: free.startsAt, slotId: free.id ?? undefined })).status).toBe(404);
            signIn(owner);
            expect(await put(moved.id, { dueDate: free.startsAt, slotId: free.id ?? undefined, reason: "Cerramos antes" }))
                .toMatchObject({ status: 200, data: { email: "accepted", appointment: { status: "confirmed", dueDate: free.startsAt } } });
            const [first, second] = mail.mock.calls.map(call => ({ key: new Headers(call[1]?.headers).get("Idempotency-Key"), body: JSON.parse(String(call[1]?.body)) as { to: string[]; text: string }[] }));
            expect(mail).toHaveBeenCalledTimes(2);
            expect(first.body[0].text).toContain("Motivo: Emergencia\n");
            expect(second.key).toMatch(new RegExp(`^booking-reschedule/${moved.id}/\\d+$`));
            expect(second.body.map(row => row.to[0]).sort()).toEqual([client.email, owner.email].sort());
            expect(second.body[0].text).toMatch(/Motivo: Cerramos antes[\s\S]*Antes: [\s\S]*Ahora: /);
            const notice = await prisma.notification.findFirstOrThrow({ where: { appointmentId: moved.id } });
            expect(notice.title).toBe("Cita reprogramada");
            expect(notice.content).toContain("Motivo: Cerramos antes");
        } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
    });

    it("writes each email in the language its reader chose and keeps the stored notice in Spanish", async () => {
        const make = () => prisma.appointment.create({ data: { userId: client.id, serviceId, status: "confirmed", dueDate: new Date(Date.now() + 86_400_000) } });
        const cancel = async (id: number) => (await appointmentDetail.PUT(request("/appointment", "PUT", { status: "cancelled", reason: "Emergencia" }), context("appointmentId", id))).status;
        const before = await prisma.user.findMany({ where: { id: { in: [client.id, owner.id] } }, select: { id: true, locale: true } });
        const mail = vi.fn(async (...args: Parameters<typeof fetch>) => { void args; return new Response(null, { status: 200 }); });
        vi.stubEnv("RESEND_API_KEY", "test-key");
        vi.stubEnv("BOOKING_EMAIL_FROM", "citas@example.test");
        vi.stubGlobal("fetch", mail);
        try {
            await prisma.user.update({ where: { id: client.id }, data: { locale: "en" } });
            await prisma.user.update({ where: { id: owner.id }, data: { locale: null } });
            const booking = await make();
            signIn(owner);
            expect(await cancel(booking.id)).toBe(200);
            expect(mail).toHaveBeenCalledTimes(1);
            const [, options] = mail.mock.calls[0];
            expect(new Headers(options?.headers).get("Idempotency-Key")).toBe(`booking-cancellation/${booking.id}`);
            const copies = JSON.parse(String(options?.body)) as { to: string[]; subject: string; text: string }[];
            const to = (email: string) => copies.find(copy => copy.to.length === 1 && copy.to[0] === email)!;
            expect(to(client.email).subject).toBe(`Appointment canceled · Booking #${booking.id}`);
            // The reason is what the business wrote: it is never translated.
            expect(to(client.email).text).toMatch(/^The business canceled the appointment\.\nReason: Emergencia\n\n[\s\S]*\(Costa Rica time\)\nBooking #\d+$/);
            expect(to(owner.email).subject).toBe(`Cita cancelada · Reserva #${booking.id}`);
            expect(to(owner.email).text).toMatch(/^El negocio canceló la cita\.\nMotivo: Emergencia\n\n[\s\S]*\(hora de Costa Rica\)\nReserva #\d+$/);
            const notice = await prisma.notification.findFirstOrThrow({ where: { appointmentId: booking.id } });
            expect(notice.content).toMatch(/Motivo: Emergencia[\s\S]*\(hora de Costa Rica\)$/);

            // The language is a detail: if it cannot be read, the email still goes out.
            const second = await make(), log = vi.spyOn(console, "error").mockImplementation(() => {});
            const lookup = vi.spyOn(prisma.user, "findMany").mockRejectedValueOnce(new Error("offline"));
            try {
                expect(await cancel(second.id)).toBe(200);
                expect(JSON.parse(String(mail.mock.calls[1][1]?.body))[0].subject).toBe(`Cita cancelada · Reserva #${second.id}`);
            } finally { lookup.mockRestore(); log.mockRestore(); }
        } finally {
            vi.unstubAllGlobals(); vi.unstubAllEnvs();
            for (const { id, locale } of before) await prisma.user.update({ where: { id }, data: { locale } });
        }
    });

    it("serves only the owner of a private calendar link and stops at once when it is replaced or removed", async () => {
        const make = (userId: number, status: string, days: number, endsAt = true) => {
            const dueDate = new Date(Date.now() + days * 86_400_000);
            return prisma.appointment.create({ data: { userId, serviceId, status, dueDate, endsAt: endsAt ? new Date(+dueDate + 1_800_000) : null, description: "Nota privada" } });
        };
        const mine = await make(client.id, "confirmed", 40), open = await make(client.id, "pending", 41, false);
        const hidden = [await make(client.id, "cancelled", 42), await make(client.id, "confirmed", -200), await make(other.id, "confirmed", 43)];
        const read = async (path: string) => {
            const token = path.split("/").pop()!;
            const response = await calendarFeedFile.GET(request(path.replace("/api/v1", "")), { params: Promise.resolve({ token }) });
            return { response, text: await response.text() };
        };
        const link = async () => (await (await calendarFeed.POST()).json()).data.path as string;
        const active = async () => (await (await calendarFeed.GET()).json()).data.active;

        signIn(client);
        const first = await link();
        expect(await active()).toBe(true);
        const token = first.split("/").pop()!;
        const stored = await prisma.calendarFeed.findUniqueOrThrow({ where: { userId: client.id } });
        expect(JSON.stringify(stored)).not.toContain(token);

        // A calendar app has no session.
        signIn(null);
        const { response, text } = await read(first);
        expect(response.status).toBe(200);
        expect(response.headers.get("content-type")).toBe("text/calendar; charset=utf-8");
        expect(response.headers.get("cache-control")).toBe("private, no-store");
        const events = new ICAL.Component(ICAL.parse(text)).getAllSubcomponents("vevent");
        const byId = (id: number) => events.find(event => String(event.getFirstPropertyValue("uid")).startsWith(`appointment-${id}-`));
        expect(byId(mine.id)?.getFirstPropertyValue("dtend")?.toString()).toBeTruthy();
        expect(byId(open.id)?.getFirstProperty("dtend")).toBeNull();
        for (const row of hidden) expect(byId(row.id)).toBeUndefined();
        expect(text).not.toMatch(/Nota privada|@test|ATTENDEE|DESCRIPTION/);

        await prisma.appointment.update({ where: { id: mine.id }, data: { status: "cancelled" } });
        expect((await read(first)).text).not.toContain(`appointment-${mine.id}-`);
        for (const bad of ["x", "a".repeat(43)]) expect((await read(`/api/v1/calendar-feed/${bad}`)).response.status).toBe(404);
        for (const call of [calendarFeed.GET(), calendarFeed.POST(), calendarFeed.DELETE()])
            expect((await call).status).toBe(401);

        signIn(client);
        const second = await link();
        expect((await read(first)).response.status).toBe(404);
        expect((await read(second)).response.status).toBe(200);
        signIn(other);
        await calendarFeed.DELETE();
        expect((await read(second)).response.status).toBe(200);
        signIn(client);
        await calendarFeed.DELETE();
        expect((await read(second)).response.status).toBe(404);
        expect(await active()).toBe(false);
    });

    it("adds the managed business agenda to the owner calendar, without names in group sessions", async () => {
        const at = (days: number) => new Date(Date.now() + days * 86_400_000);
        const row = (userId: number, days: number, extra: object = {}) => prisma.appointment.create({ data: { userId, serviceId, status: "confirmed", dueDate: at(days), endsAt: new Date(+at(days) + 1_800_000), description: "Nota privada", ...extra } });
        const single = await row(client.id, 50), cancelled = await row(client.id, 51, { status: "cancelled" }), own = await row(owner.id, 52);
        const group = await prisma.flexibleAvailability.create({ data: {
            serviceId, venueId, date: parseDay(calendarDate(at(53)))!, mode: "GROUP", hours: [], durationMinutes: 30, capacity: 5,
            slots: { create: [{ startsAt: at(53), endsAt: new Date(+at(53) + 1_800_000) }] }
        }, include: { slots: true } });
        const slotId = group.slots[0].id;
        const seats = [await row(client.id, 53, { flexibleSlotId: slotId }), await row(other.id, 53, { flexibleSlotId: slotId })];
        await row(client.id, 53, { flexibleSlotId: slotId, status: "cancelled" });
        const feedOf = async (user: User) => {
            signIn(user);
            const token = ((await (await calendarFeed.POST()).json()).data.path as string).split("/").pop()!;
            signIn(null);
            return async () => {
                const text = await (await calendarFeedFile.GET(request("/calendar-feed"), { params: Promise.resolve({ token }) })).text();
                const events = new ICAL.Component(ICAL.parse(text)).getAllSubcomponents("vevent");
                return { text, titles: (key: string) => events.filter(event => String(event.getFirstPropertyValue("uid")).startsWith(`${key}-http`)).map(event => event.getFirstPropertyValue("summary")) };
            };
        };
        const readOwner = await feedOf(owner), agenda = await readOwner();
        expect(agenda.titles(`appointment-${single.id}`)).toEqual(["Backend client · Backend service · Backend business"]);
        expect(agenda.titles(`appointment-${own.id}`)).toHaveLength(1);
        expect(agenda.titles(`appointment-${cancelled.id}`)).toEqual([]);
        expect(agenda.titles(`session-${slotId}`)).toEqual(["2 reservas · Backend service · Backend business"]);
        for (const seat of seats) expect(agenda.titles(`appointment-${seat.id}`)).toEqual([]);
        expect(agenda.text).not.toMatch(/Nota privada|@test/);

        // A client still sees only their own seat and never other people's names.
        const mine = await (await feedOf(client))();
        expect(mine.titles(`appointment-${seats[0].id}`)).toEqual(["Backend service · Backend business"]);
        expect(mine.titles(`appointment-${seats[1].id}`)).toEqual([]);
        expect(mine.titles(`session-${slotId}`)).toEqual([]);
        expect(mine.text).not.toMatch(/Backend (owner|other|client)/);

        // The same link loses the agenda as soon as the owner loses access to the business.
        const access = { where: { userId_businessId: { userId: owner.id, businessId } } };
        await prisma.ownerAuthorization.update({ ...access, data: { revokedAt: new Date() } });
        try {
            const revoked = await readOwner();
            expect(revoked.titles(`appointment-${single.id}`)).toEqual([]);
            expect(revoked.titles(`session-${slotId}`)).toEqual([]);
            expect(revoked.titles(`appointment-${own.id}`)).toEqual(["Backend service · Backend business"]);
        } finally { await prisma.ownerAuthorization.update({ ...access, data: { revokedAt: null } }); }
    });

    it("recovers a password with a private, expiring, single-use link and never reveals which emails exist", async () => {
        const email = `recover-${run}@test`;
        const user = await prisma.user.create({ data: { name: "Backend", last_name: "recover", email, phone: "1", password: await hashPassword("old-password"), state: true } });
        const ask = async (value: unknown) => {
            const response = await forgotPassword.POST(request("/auth/forgot-password", "POST", { email: value }));
            const text = await response.text();
            await Promise.all(deferred.splice(0));
            return { status: response.status, text };
        };
        const reset = async (token: unknown, password: unknown = "new-password") => {
            const response = await resetPassword.POST(request("/auth/reset-password", "POST", { token, password }));
            await Promise.all(deferred.splice(0));
            return response.status;
        };
        const works = async (password: string) => comparePassword(password, (await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).password);
        const mail = vi.fn(async (...args: Parameters<typeof fetch>) => { void args; return new Response(null, { status: 200 }); });
        const sent = () => mail.mock.calls.map(call => ({ key: new Headers(call[1]?.headers).get("Idempotency-Key")!, body: JSON.parse(String(call[1]?.body)) as { to: string[]; text: string }[] }));
        vi.stubGlobal("fetch", mail);
        try {
            expect(JSON.parse((await ask(email)).text).data).toEqual({ email: "unconfigured" });
            expect(mail).not.toHaveBeenCalled();
            vi.stubEnv("RESEND_API_KEY", "test-key");
            vi.stubEnv("BOOKING_EMAIL_FROM", "citas@example.test");
            const unknown = await ask(`nobody-${run}@test`);
            expect(mail).not.toHaveBeenCalled();
            const known = await ask(`  ${email.toUpperCase()} `);
            expect(known).toEqual(unknown);
            expect(known.status).toBe(200);
            expect(sent()[0].body.map(row => row.to)).toEqual([[email]]);
            const link = new URL(sent()[0].body[0].text.match(/https?:\S+/)![0]);
            const token = link.hash.slice(1);
            expect(link.pathname + link.search).toBe("/reset-password");
            expect(sent()[0].key).not.toContain(token);
            expect((await ask("not-an-email")).status).toBe(400);

            // Forged, expired, foreign and session tokens change nothing.
            const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
            const [head, , signature] = token.split(".");
            const forged = [head, Buffer.from(JSON.stringify({ userId: other.id, aud: "password-reset", exp: 9_999_999_999 })).toString("base64url"), signature].join(".");
            vi.useFakeTimers({ toFake: ["Date"], now: Date.now() - 31 * 60_000 });
            const expired = passwordResetToken(row);
            vi.useRealTimers();
            for (const bad of [forged, expired, await generateToken(user.id), passwordResetToken({ id: user.id, password: "other-hash" }), "x", "", null, 1])
                expect(await reset(bad)).toBe(400);
            for (const bad of ["short", "x".repeat(101), null]) expect(await reset(token, bad)).toBe(400);
            expect(await works("old-password")).toBe(true);

            // Two simultaneous uses: only one wins, and the link is dead afterwards.
            expect((await Promise.all([reset(token, "first-password"), reset(token, "second-password")])).sort()).toEqual([200, 400]);
            expect([await works("first-password"), await works("second-password")].filter(Boolean)).toHaveLength(1);
            expect(await works("old-password")).toBe(false);
            expect(await reset(token)).toBe(400);
            expect(sent().filter(row => row.key.startsWith("password-changed/"))).toHaveLength(1);

            const late = passwordResetToken(await prisma.user.findUniqueOrThrow({ where: { id: user.id } }));
            await prisma.user.update({ where: { id: user.id }, data: { state: false } });
            expect(await reset(late)).toBe(400);

            // The same hourly budget applies to an address with or without an account.
            vi.stubEnv("RATE_LIMIT_TEST_BYPASS", "");
            for (const address of [email, `ghost-${run}@test`]) {
                const statuses: number[] = [];
                for (let i = 0; i < 6; i++) statuses.push((await ask(address)).status);
                expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
            }
        } finally { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
    });

    it("rejects client cancellation once the appointment starts or is closed", async () => {
        const make = (status: string, minutes: number) => prisma.appointment.create({
            data: { userId: client.id, serviceId, status, dueDate: new Date(Date.now() + minutes * 60_000) }
        });
        const cancel = (id: number) => appointmentDetail.DELETE(request("/appointment", "DELETE"), context("appointmentId", id));
        const [started, rejected, pending, soon, old] = await Promise.all([make("confirmed", -1), make("rejected", 60), make("pending", 60), make("confirmed", 1), make("cancelled", -60)]);
        signIn(client);
        const late = await cancel(started.id);
        expect(late.status).toBe(409);
        expect((await late.json()).message).toBe("La cita ya empezó y no se puede cancelar. Comunícate con el negocio.");
        expect((await cancel(rejected.id)).status).toBe(409);
        for (const row of [pending, soon, old]) expect((await cancel(row.id)).status).toBe(200);
        const rows = await prisma.appointment.findMany({ where: { id: { in: [started.id, rejected.id, pending.id, soon.id] } }, orderBy: { id: "asc" } });
        const status = (id: number) => rows.find(row => row.id === id)?.status;
        expect([started, rejected, pending, soon].map(row => status(row.id))).toEqual(["confirmed", "rejected", "cancelled", "cancelled"]);
        expect(await prisma.notification.count({ where: { appointmentId: { in: [started.id, rejected.id, old.id] } } })).toBe(0);
        await prisma.appointment.deleteMany({ where: { id: { in: [started.id, rejected.id, old.id] } } });
    });

    it("accepts two of three simultaneous bookings for two seats and frees one on cancellation (VB-45)", async () => {
        const today = parseDay(calendarDate(new Date()))!;
        const day = dayKey(new Date(+today + 27 * 86_400_000));
        expect((await schedule.POST(request("/schedule?businessId=" + businessId, "POST", {
            serviceId, venueId, dates: [day], mode: "GROUP", hours: [{ start: "17:00" }], durationMinutes: 60, capacity: 2
        }))).status).toBe(201);
        const offered = await (await slots.GET(request("/slots"), context("serviceId", serviceId))).json();
        const dueDate = calendarInstant(day, "17:00").toISOString();
        const slot = offered.data.slots.find((row: { startsAt: string }) => row.startsAt === dueDate);
        expect(slot).toMatchObject({ mode: "GROUP", capacity: 2, remaining: 2 });
        const third = await prisma.user.create({
            data: { name: "Backend", last_name: "third", email: "backend-third-" + run + "@test", phone: "1", password: "unused", state: true },
            select: { id: true, name: true, last_name: true, email: true, phone: true, state: true }
        });
        // Each POST reads the session once, so every concurrent request gets its own participant.
        const queue = [client, other, third];
        vi.mocked(getCurrentUser).mockImplementation(async () => queue.shift()!);
        const body = { serviceId, dueDate, slotId: slot.id };
        const results = await Promise.all([1, 2, 3].map(() => appointments.POST(request("/appointment", "POST", body))));
        expect(results.map(response => response.status).sort()).toEqual([201, 201, 409]);
        const confirmed = await prisma.appointment.findMany({ where: { flexibleSlotId: slot.id, status: "confirmed", state: true } });
        expect(confirmed).toHaveLength(2);
        expect(new Set(confirmed.map(row => row.userId)).size).toBe(2);
        const remaining = async () => (await (await slots.GET(request("/slots"), context("serviceId", serviceId))).json())
            .data.slots.find((row: { id: number }) => row.id === slot.id)?.remaining;
        expect(await remaining()).toBeUndefined();

        signIn(owner);
        expect((await appointmentDetail.DELETE(request("/appointment", "DELETE"), context("appointmentId", confirmed[0].id))).status).toBe(200);
        expect(await remaining()).toBe(1);
    });

    describe("VB-92 concurrent group capacity", () => {
        // Concurrent handlers each read the session; AsyncLocalStorage gives every call its own user.
        const session = new AsyncLocalStorage<User>();
        const as = <T,>(user: User, call: () => Promise<T>) => session.run(user, call);
        const book = (body: object) => appointments.POST(request("/appointment", "POST", body));
        const cancel = (id: number) => appointmentDetail.DELETE(request("/appointment", "DELETE"), context("appointmentId", id));
        const participant = (label: string) => prisma.user.create({
            data: { name: "Backend", last_name: label, email: "backend-" + label + "-" + run + "@test", phone: "1", password: "unused", state: true },
            select: { id: true, name: true, last_name: true, email: true, phone: true, state: true }
        });
        async function groupSlot(offset: number, start: string) {
            signIn(owner);
            const day = dayKey(new Date(+parseDay(calendarDate(new Date()))! + offset * 86_400_000));
            expect((await schedule.POST(request("/schedule?businessId=" + businessId, "POST", {
                serviceId, venueId, dates: [day], mode: "GROUP", hours: [{ start }], durationMinutes: 60, capacity: 2
            }))).status).toBe(201);
            const dueDate = calendarInstant(day, start).toISOString();
            const offered = await (await slots.GET(request("/slots"), context("serviceId", serviceId))).json();
            const slot = offered.data.slots.find((row: { startsAt: string }) => row.startsAt === dueDate);
            expect(slot).toMatchObject({ mode: "GROUP", capacity: 2, remaining: 2 });
            vi.mocked(getCurrentUser).mockImplementation(async () => session.getStore() ?? null);
            return { body: { serviceId, dueDate, slotId: slot.id }, slotId: slot.id as number };
        }
        const confirmed = (slotId: number) => prisma.appointment.findMany({ where: { flexibleSlotId: slotId, status: "confirmed", state: true } });

        it("gives one seat to a client sending the same booking twice at once", async () => {
            const { body, slotId } = await groupSlot(28, "17:00");
            const results = await Promise.all([as(client, () => book(body)), as(client, () => book(body))]);
            expect(results.map(response => response.status).sort()).toEqual([201, 409]);
            const rows = await confirmed(slotId);
            expect(rows).toHaveLength(1);
            expect(rows[0].userId).toBe(client.id);
        });

        it("never oversells when a cancellation races two new bookings", async () => {
            const { body, slotId } = await groupSlot(29, "17:00");
            expect((await as(client, () => book(body))).status).toBe(201);
            expect((await as(other, () => book(body))).status).toBe(201);
            const [leaving] = (await confirmed(slotId)).filter(row => row.userId === client.id);
            const [fourth, fifth] = await Promise.all([participant("fourth"), participant("fifth")]);
            const [cancelled, ...bookings] = await Promise.all([
                as(owner, () => cancel(leaving.id)), as(fourth, () => book(body)), as(fifth, () => book(body))
            ]);
            expect(cancelled.status).toBe(200);
            const statuses = bookings.map(response => response.status).sort();
            // Bookings that ran before the cancellation found the session full; at most one fits after it.
            expect([[201, 409], [409, 409]]).toContainEqual(statuses);
            const rows = await confirmed(slotId);
            expect(rows).toHaveLength(1 + statuses.filter(status => status === 201).length);
            expect(rows.length).toBeLessThanOrEqual(2);
            expect(rows.some(row => row.userId === client.id)).toBe(false);
        });
    });

    it("adds session metadata to authorized appointment reads only", async () => {
        const today = parseDay(calendarDate(new Date()))!;
        const at = (offset: number) => dayKey(new Date(+today + offset * 86_400_000));
        const publish = async (day: string, mode: string, start: string, capacity: number) => {
            signIn(owner);
            expect((await schedule.POST(request("/schedule?businessId=" + businessId, "POST", {
                serviceId, venueId, dates: [day], mode, hours: [{ start }], durationMinutes: 60, capacity
            }))).status).toBe(201);
            const offered = await (await slots.GET(request("/slots"), context("serviceId", serviceId))).json();
            return offered.data.slots.find((row: { startsAt: string }) => row.startsAt === calendarInstant(day, start).toISOString());
        };
        const book = async (user: User, day: string, start: string, slotId: number) => {
            signIn(user);
            const response = await appointments.POST(request("/appointment", "POST", {
                serviceId, dueDate: calendarInstant(day, start).toISOString(), slotId
            }));
            expect(response.status).toBe(201);
            return (await response.json()).data.appointment.id as number;
        };
        const detail = async (user: User, id: number) => {
            signIn(user);
            const response = await appointmentDetail.GET(request("/appointment/" + id), context("appointmentId", id));
            return { status: response.status, session: response.ok ? (await response.json()).data.appointment.session : undefined };
        };
        const stranger = await prisma.user.create({
            data: { name: "Backend", last_name: "stranger", email: "backend-stranger-" + run + "@test", phone: "1", password: "unused", state: true },
            select: { id: true, name: true, last_name: true, email: true, phone: true, state: true }
        });

        // Full group: the client still sees its seat and the full session, without other participants.
        const groupDay = at(26);
        const group = await publish(groupDay, "GROUP", "16:00", 2);
        const mine = await book(client, groupDay, "16:00", group.id);
        const theirs = await book(other, groupDay, "16:00", group.id);
        const full = { id: group.id, mode: "GROUP", capacity: 2, occupied: 2, remaining: 0, startsAt: group.startsAt, endsAt: group.endsAt };
        expect(await detail(client, mine)).toEqual({ status: 200, session: full });
        signIn(client);
        const personal = await (await appointments.GET(request("/appointment?mine=true&business=true&state=true&flexibleSlotId=" + group.id))).json();
        expect(personal.data.appointments).toHaveLength(1);
        expect(personal.data.appointments[0].session).toEqual(full);
        expect(Object.keys(personal.data.appointments[0].session).sort())
            .toEqual(["capacity", "endsAt", "id", "mode", "occupied", "remaining", "startsAt"]);
        expect((await detail(stranger, mine)).status).toBe(404);
        signIn(stranger);
        expect((await (await appointments.GET(request("/appointment?flexibleSlotId=" + group.id))).json()).data.appointments).toHaveLength(0);

        // Cancellation frees a seat; a retired service keeps the historical session.
        signIn(owner);
        expect((await appointmentDetail.DELETE(request("/appointment", "DELETE"), context("appointmentId", theirs))).status).toBe(200);
        expect((await detail(client, mine)).session).toMatchObject({ occupied: 1, remaining: 1 });
        await prisma.service.update({ where: { id: serviceId }, data: { state: false } });
        try {
            expect((await detail(client, mine)).session).toMatchObject({ id: group.id, mode: "GROUP", capacity: 2 });
        } finally {
            await prisma.service.update({ where: { id: serviceId }, data: { state: true } });
        }

        // EXACT: a cancelled seat stops counting once someone else books it.
        const exactDay = at(27);
        const exact = await publish(exactDay, "EXACT", "10:00", 1);
        const cancelled = await book(client, exactDay, "10:00", exact.id);
        signIn(owner);
        expect((await appointmentDetail.DELETE(request("/appointment", "DELETE"), context("appointmentId", cancelled))).status).toBe(200);
        const rebooked = await book(other, exactDay, "10:00", exact.id);
        expect((await detail(client, cancelled)).session).toMatchObject({ mode: "EXACT", capacity: 1, occupied: 1, remaining: 0 });
        expect((await detail(other, rebooked)).session).toMatchObject({ mode: "EXACT", occupied: 1 });

        // Appointments without a dated slot carry session: null.
        const weekly = await prisma.appointment.create({
            data: { userId: client.id, serviceId, dueDate: calendarInstant(at(28), "09:00"), status: "confirmed" }
        });
        expect(await detail(client, weekly.id)).toEqual({ status: 200, session: null });
    });
});
