import { NextRequest } from "next/server";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "@/app/types/types";
import { prisma } from "@/app/lib/db";
import { authorizeFixtureBusiness, grantFixtureSuperAdmin } from "./helpers/commercial-fixtures";
import { toTimeOfDay } from "@/app/lib/api/times";
import { generateToken, getCurrentUser, hashPassword } from "@/app/lib/auth";
import * as appointments from "@/app/api/v1/appointment/route";
import * as appointmentById from "@/app/api/v1/appointment/[appointmentId]/route";
import * as login from "@/app/api/v1/auth/login/route";
import { acceptedLegal } from "./helpers/legal";
import * as legal from "@/app/api/v1/auth/legal/route";
import * as me from "@/app/api/v1/auth/me/route";
import * as register from "@/app/api/v1/auth/register/route";
import * as businesses from "@/app/api/v1/business/route";
import * as businessById from "@/app/api/v1/business/[businessId]/route";
import * as notifications from "@/app/api/v1/notification/route";
import * as notificationById from "@/app/api/v1/notification/[notificationId]/route";
import * as catalogs from "@/app/api/v1/catalog/route";
import * as catalogById from "@/app/api/v1/catalog/[catalogId]/route";
import * as directory from "@/app/api/v1/directory/route";
import * as inventories from "@/app/api/v1/inventory/route";
import * as inventoryById from "@/app/api/v1/inventory/[inventoryId]/route";
import * as items from "@/app/api/v1/item/route";
import * as itemById from "@/app/api/v1/item/[itemId]/route";
import * as serviceById from "@/app/api/v1/service/[serviceId]/route";
import * as slots from "@/app/api/v1/service/[serviceId]/slots/route";
import * as schedule from "@/app/api/v1/business-schedule/route";
import * as weeklySchedule from "@/app/api/v1/business-schedule/weekly/route";
import * as venues from "@/app/api/v1/business-schedule/venues/route";
import * as blocks from "@/app/api/v1/schedule-block/route";
import { calendarDate, calendarInstant, dayKey, parseDay, weekDays } from "@/app/lib/calendar";
import type { AvailabilityEntry, BookingSlot } from "@/app/lib/flexible-schedule";
import * as users from "@/app/api/v1/user/route";
import * as userById from "@/app/api/v1/user/[userId]/route";

vi.mock("@/app/lib/auth", async original => ({ ...await original<object>(), getCurrentUser: vi.fn() }));
const signIn = (user: User | null) => vi.mocked(getCurrentUser).mockResolvedValue(user);

function req(path: string, method = "GET", body?: unknown) {
    return new NextRequest(`http://test${path}`, { method, ...(body !== undefined && { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }) });
}
const ctx = <K extends string>(key: K, id: number) => ({ params: Promise.resolve({ [key]: String(id) } as Record<K, string>) });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const call = (handler: (...args: any[]) => Promise<Response>, ...args: unknown[]) => handler(...args);

let ownerA: User, ownerB: User, client: User;
let bizA: number, bizB: number, catalogB: number, serviceB: number, invA: number, invB: number, itemA: number, itemB: number, appointmentB: number;

async function user(email: string): Promise<User> {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...rest } = await prisma.user.create({
        data: { name: email, last_name: "Test", email, phone: "8888-0000", password: "x", state: true }
    });
    return rest as User;
}

beforeAll(async () => {
    const tables = await prisma.$queryRaw<{ tablename: string }[]>`
        SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
    await prisma.$executeRawUnsafe(`TRUNCATE ${tables.map(t => `"${t.tablename}"`).join(", ")} RESTART IDENTITY CASCADE`);

    [ownerA, ownerB, client] = await Promise.all([user("a@test"), user("b@test"), user("client@test")]);
    bizA = (await prisma.business.create({ data: { name: "A", description: "", ownerId: ownerA.id } })).id;
    bizB = (await prisma.business.create({ data: { name: "B", description: "", ownerId: ownerB.id } })).id;
    await authorizeFixtureBusiness(ownerA.id, bizA);
    await authorizeFixtureBusiness(ownerB.id, bizB);
    catalogB = (await prisma.catalog.create({ data: { name: "Cat B", businessId: bizB } })).id;
    serviceB = (await prisma.service.create({ data: { name: "Uñas", catalogId: catalogB, durationMinutes: 30 } })).id;
    await prisma.workingHours.createMany({
        data: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map(weekDay => ({
            weekDay, serviceId: serviceB, startTime: toTimeOfDay("08:00")!, endTime: toTimeOfDay("18:00")!
        }))
    });
    invA = (await prisma.inventory.create({ data: { businessId: bizA } })).id;
    invB = (await prisma.inventory.create({ data: { businessId: bizB } })).id;
    itemA = (await prisma.item.create({ data: { name: "Lima", description: "", cost: 1, quantity: 1, inventoryId: invA } })).id;
    itemB = (await prisma.item.create({ data: { name: "Esmalte", description: "", cost: 1, quantity: 1, inventoryId: invB } })).id;
    appointmentB = (await prisma.appointment.create({
        data: { userId: client.id, serviceId: serviceB, status: "confirmed", dueDate: new Date(Date.now() + 90 * 864e5) }
    })).id;
});

describe("owner A cannot touch business B", () => {
    beforeEach(() => signIn(ownerA));

    it("catalog", async () => {
        expect((await call(catalogs.POST, req("/catalog", "POST", { name: "x", businessId: bizB }))).status).toBe(404);
        expect((await call(catalogById.PUT, req("/catalog", "PUT", { name: "x" }), ctx("catalogId", catalogB))).status).toBe(404);
        expect((await call(catalogById.DELETE, req("/catalog", "DELETE"), ctx("catalogId", catalogB))).status).toBe(404);
        expect(await prisma.catalog.findUnique({ where: { id: catalogB } })).toMatchObject({ name: "Cat B", state: true });
        expect((await call(catalogs.POST, req("/catalog", "POST", { name: "mine", businessId: bizA }))).status).toBe(200);
        expect((await call(catalogById.GET, req("/c?business=true"), ctx("catalogId", catalogB))).status).toBe(404);
        const list = await (await call(catalogs.GET, req(`/catalog?businessId=${bizB}&state=true`))).json();
        expect(list.data.catalogs).toEqual([]);
        signIn(null);
        expect((await call(catalogs.GET, req("/catalog?state=true"))).status).toBe(401);
    });

    it("business and service", async () => {
        expect((await call(businessById.PATCH, req("/b", "PATCH", { cantonCode: null }), ctx("businessId", bizB))).status).toBe(404);
        expect((await call(serviceById.PUT, req("/s", "PUT", { durationMinutes: 60 }), ctx("serviceId", serviceB))).status).toBe(404);
        expect((await call(serviceById.DELETE, req("/s", "DELETE"), ctx("serviceId", serviceB))).status).toBe(404);
        expect(await prisma.service.findUnique({ where: { id: serviceB } })).toMatchObject({ durationMinutes: 30, state: true, name: "Uñas" });
    });

    it("renames and deletes only its own service, never one with upcoming appointments", async () => {
        const catalogA = await prisma.catalog.create({ data: { name: "Temporal", businessId: bizA } });
        const own = await prisma.service.create({ data: { name: "Antes", catalogId: catalogA.id, durationMinutes: 30 } });
        const put = (body: unknown) => call(serviceById.PUT, req("/s", "PUT", body), ctx("serviceId", own.id));
        const remove = () => call(serviceById.DELETE, req("/s", "DELETE"), ctx("serviceId", own.id));
        const stored = () => prisma.service.findUniqueOrThrow({ where: { id: own.id } });
        expect((await put({ name: "  Después ", durationMinutes: 45 })).status).toBe(200);
        expect(await stored()).toMatchObject({ name: "Después", durationMinutes: 45 });
        expect((await put({ durationMinutes: 30 })).status).toBe(200);
        expect((await stored()).name).toBe("Después");
        for (const name of ["   ", "x".repeat(101), 5, null]) expect((await put({ name, durationMinutes: 30 })).status).toBe(400);
        const book = (status: string, days: number) => prisma.appointment.create({ data: {
            userId: client.id, serviceId: own.id, status, dueDate: new Date(Date.now() + days * 864e5)
        } });
        const past = await book("confirmed", -5);
        const next = await book("pending", 5);
        const refused = await remove();
        expect(refused.status).toBe(409);
        expect((await refused.json()).message).toContain("citas próximas");
        expect((await stored()).state).toBe(true);
        await prisma.appointment.update({ where: { id: next.id }, data: { status: "cancelled" } });
        signIn(null);
        expect((await remove()).status).toBe(401);
        signIn(ownerA);
        const replies = await Promise.all([remove(), remove()]);
        expect(replies.map(reply => reply.status).sort()).toEqual([200, 404]);
        expect((await stored()).state).toBe(false);
        expect(await prisma.appointment.findUnique({ where: { id: past.id } })).toMatchObject({ state: true, status: "confirmed" });
        await prisma.appointment.deleteMany({ where: { serviceId: own.id } });
        await prisma.service.delete({ where: { id: own.id } });
        await prisma.catalog.delete({ where: { id: catalogA.id } });
    });

    it("business contact: only its owner edits it and only the public detail shows it", async () => {
        const patch = (id: number, body: unknown) => call(businessById.PATCH, req("/b", "PATCH", body), ctx("businessId", id));
        const before = await prisma.business.findUniqueOrThrow({ where: { id: bizA } });
        await prisma.business.update({ where: { id: bizA }, data: { cantonCode: 101, pilotAccess: true } });
        expect((await patch(bizB, { whatsapp: "8888 7777" })).status).toBe(404);
        expect((await prisma.business.findUnique({ where: { id: bizB } }))?.whatsapp).toBeNull();
        for (const whatsapp of ["123", "", " ", 88887777, "javascript:alert(1)"]) {
            const response = await patch(bizA, { whatsapp });
            // An empty text removes the number, like null; everything else is rejected.
            expect(response.status, String(whatsapp)).toBe(typeof whatsapp === "string" && !whatsapp.trim() ? 200 : 400);
        }
        expect((await patch(bizA, {})).status).toBe(400);
        expect((await patch(bizA, { whatsapp: "8888 7777" })).status).toBe(200);
        expect(await prisma.business.findUnique({ where: { id: bizA } })).toMatchObject({ whatsapp: "50688887777", cantonCode: 101 });
        expect((await patch(bizA, { cantonCode: 102 })).status).toBe(200);
        expect(await prisma.business.findUnique({ where: { id: bizA } })).toMatchObject({ whatsapp: "50688887777", cantonCode: 102 });
        const detail = await (await call(businessById.GET, req("/b"), ctx("businessId", bizA))).json();
        expect(detail.data.business.whatsapp).toBe("50688887777");
        const list = await (await call(directory.GET, req("/directory"))).text();
        expect(list).not.toContain("50688887777");
        await prisma.business.update({ where: { id: bizA }, data: { cantonCode: before.cantonCode, pilotAccess: before.pilotAccess, whatsapp: null } });
    });

    it("business cover: only its owner edits it, only listed options, and it is public", async () => {
        const patch = (id: number, body: unknown) => call(businessById.PATCH, req("/b", "PATCH", body), ctx("businessId", id));
        const read = (id: number) => prisma.business.findUniqueOrThrow({ where: { id } });
        const before = await read(bizA);
        await prisma.business.update({ where: { id: bizA }, data: { cantonCode: 101, pilotAccess: true, whatsapp: "50688887777" } });
        expect((await patch(bizB, { coverColor: "azul" })).status).toBe(404);
        expect((await read(bizB)).coverColor).toBeNull();
        for (const body of [{ coverColor: "#fff" }, { coverColor: "toString" }, { coverArt: 3 }, { coverArt: "" }, { tagline: ["x"] }, { tagline: "x".repeat(81) }, { tagline: "a\u0000b" }, { coverColor: "azul", cantonCode: 999999 }])
            expect((await patch(bizA, body)).status, JSON.stringify(body)).toBe(400);
        expect(await read(bizA)).toMatchObject({ coverColor: null, coverArt: null, tagline: null });
        expect((await patch(bizA, { coverColor: "ciruela", coverArt: "spa", tagline: "  Tu   pausa " })).status).toBe(200);
        expect(await read(bizA)).toMatchObject({ coverColor: "ciruela", coverArt: "spa", tagline: "Tu pausa", cantonCode: 101, whatsapp: "50688887777" });
        expect((await patch(bizA, { tagline: " " })).status).toBe(200);
        expect(await read(bizA)).toMatchObject({ coverColor: "ciruela", tagline: null });
        const detail = await (await call(businessById.GET, req("/b"), ctx("businessId", bizA))).json();
        expect(detail.data.business).toMatchObject({ coverColor: "ciruela", coverArt: "spa", tagline: null });
        signIn(null);
        expect((await patch(bizA, { coverColor: "azul" })).status).toBe(401);
        await prisma.business.update({ where: { id: bizA }, data: { cantonCode: before.cantonCode, pilotAccess: before.pilotAccess, whatsapp: before.whatsapp, coverColor: null, coverArt: null } });
    });

    it("appointment", async () => {
        expect((await call(appointmentById.DELETE, req("/a", "DELETE"), ctx("appointmentId", appointmentB))).status).toBe(404);
        expect((await call(appointmentById.GET, req("/a"), ctx("appointmentId", appointmentB))).status).toBe(404);
        expect((await prisma.appointment.findUnique({ where: { id: appointmentB } }))?.status).toBe("confirmed");
    });

    it("inventory", async () => {
        const list = await (await call(inventories.GET, req("/inventory?state=true"))).json();
        expect(list.data.inventories.map((i: { id: number }) => i.id)).toEqual([invA]);
        expect((await call(inventories.POST, req("/inventory", "POST", { businessId: bizB }))).status).toBe(404);
        expect((await call(inventoryById.GET, req("/i"), ctx("inventoryId", invB))).status).toBe(404);
        expect((await call(inventoryById.PUT, req("/i", "PUT", { businessId: bizA }), ctx("inventoryId", invB))).status).toBe(404);
        expect((await call(inventoryById.PUT, req("/i", "PUT", { businessId: bizB }), ctx("inventoryId", invA))).status).toBe(404);
        expect((await call(inventoryById.DELETE, req("/i", "DELETE"), ctx("inventoryId", invB))).status).toBe(404);
        expect(await prisma.inventory.findUnique({ where: { id: invB } })).toMatchObject({ businessId: bizB, state: true });
    });

    it("item", async () => {
        const list = await (await call(items.GET, req("/item?state=true"))).json();
        expect(list.data.items.map((i: { id: number }) => i.id)).toEqual([itemA]);
        expect((await call(items.POST, req("/item", "POST", { inventoryId: invB, name: "x", description: "", cost: 1, quantity: 1 }))).status).toBe(404);
        expect((await call(itemById.GET, req("/i"), ctx("itemId", itemB))).status).toBe(404);
        expect((await call(itemById.PUT, req("/i", "PUT", { inventoryId: invA }), ctx("itemId", itemB))).status).toBe(404);
        expect((await call(itemById.DELETE, req("/i", "DELETE"), ctx("itemId", itemB))).status).toBe(404);
        expect(await prisma.item.findUnique({ where: { id: itemB } })).toMatchObject({ inventoryId: invB, state: true });
        expect((await call(itemById.PUT, req("/i", "PUT", { inventoryId: invB }), ctx("itemId", itemA))).status).toBe(404);
        expect((await prisma.item.findUnique({ where: { id: itemA } }))?.inventoryId).toBe(invA);
    });

    it("user account", async () => {
        expect((await call(userById.DELETE, req("/u", "DELETE"), ctx("userId", ownerB.id))).status).toBe(403);
        expect((await call(userById.GET, req("/u"), ctx("userId", ownerB.id))).status).toBe(403);
        expect((await prisma.user.findUnique({ where: { id: ownerB.id } }))?.state).toBe(true);
        const list = await (await call(users.GET, req("/user"))).json();
        expect(list.data.users.map((u: { id: number }) => u.id)).toEqual([ownerA.id]);
    });
});

describe("account data", () => {
    it("business list needs a session and only returns the caller's businesses", async () => {
        signIn(null);
        expect((await call(businesses.GET, req("/business"))).status).toBe(401);
        signIn(ownerA);
        const ids = async (q: string) => (await (await call(businesses.GET, req(`/business?state=true&owner=true${q}`))).json())
            .data.businesses.map((b: { id: number }) => b.id);
        expect(await ids("")).toEqual([bizA]);
        expect(await ids(`&ownerId=${ownerB.id}`)).toEqual([]);
    });

    it("business create caps name at 100 and description at 1000 characters", async () => {
        signIn(ownerA);
        const create = (name: string, description: string) =>
            call(businesses.POST, req("/business", "POST", { name, description })).then(r => r.status);
        expect(await create("ok", "ok")).toBe(403);
        const grant = await grantFixtureSuperAdmin(ownerA.id);
        expect(await create("x".repeat(101), "ok")).toBe(400);
        expect(await create("ok", "x".repeat(1001))).toBe(400);
        expect(await create("x".repeat(100), "x".repeat(1000))).toBe(200);
        await prisma.platformRoleGrant.update({ where: { id: grant.id }, data: { state: false, revokedAt: new Date() } });
    });

    it("register returns neither the password hash nor the token, and rejects a recased duplicate", async () => {
        const body = { ...acceptedLegal, name: "N", last_name: "L", phone: "8888-1111", password: "password123" };
        const created = await call(register.POST, req("/register", "POST", { ...body, email: "new@test" }));
        expect(created.status).toBe(201);
        const json = await created.json();
        expect(json.user).not.toHaveProperty("password");
        expect(json).not.toHaveProperty("token");
        expect(created.headers.get("set-cookie")).toContain("token=");
        expect((await call(register.POST, req("/register", "POST", { ...body, email: "NEW@test" }))).status).toBe(400);
        expect((await call(login.POST, req("/login", "POST", { email: " NEW@Test ", password: body.password }))).status).toBe(200);
    });

    it("register requires both current legal versions and stores them with the account", async () => {
        const body = { ...acceptedLegal, name: "N", last_name: "L", phone: "1", password: "password123", email: "legal@test" };
        for (const broken of [{ privacyVersion: undefined }, { termsVersion: null }, { termsVersion: true }, { privacyVersion: "anterior" }]) {
            const rejected = await call(register.POST, req("/register", "POST", { ...body, ...broken }));
            expect(rejected.status).toBe(400);
            expect((await rejected.json()).message).toContain("Acepta la política");
        }
        expect(await prisma.user.count({ where: { email: body.email } })).toBe(0);

        const before = Date.now();
        expect((await call(register.POST, req("/register", "POST", body))).status).toBe(201);
        const { legalAcceptances } = await prisma.user.findUniqueOrThrow({ where: { email: body.email }, select: { legalAcceptances: { orderBy: { document: "asc" } } } });
        expect(legalAcceptances.map(row => [row.document, row.version, row.state])).toEqual([
            ["privacy", acceptedLegal.privacyVersion, true], ["terms", acceptedLegal.termsVersion, true]
        ]);
        for (const row of legalAcceptances) expect(Math.abs(row.acceptedAt.getTime() - before)).toBeLessThan(10_000);
    });

    it("an earlier account accepts the current legal versions once, for itself only", async () => {
        const token = await generateToken(client.id);
        const timed = await (await call(me.GET, new NextRequest("http://test/me", { headers: { cookie: `token=${token}` } }))).json();
        expect(timed.sessionSeconds).toBeGreaterThan(3590);
        expect(timed.sessionSeconds).toBeLessThanOrEqual(3600);
        const pending = async () => (await (await call(me.GET, req("/me"))).json()).legalPending;
        const accept = (body: unknown) => call(legal.POST, req("/legal", "POST", body));
        const rows = (userId: number) => prisma.legalAcceptance.findMany({ where: { userId }, orderBy: { id: "asc" } });
        await prisma.legalAcceptance.create({ data: { userId: client.id, document: "privacy", version: "anterior" } });
        signIn(client);
        expect(await pending()).toEqual(["privacy", "terms"]);
        expect((await accept({ ...acceptedLegal, termsVersion: null })).status).toBe(400);
        expect(await pending()).toEqual(["privacy", "terms"]);

        // A body userId is ignored: the session decides whose acceptance it is.
        expect((await Promise.all([1, 2].map(() => accept({ ...acceptedLegal, userId: ownerA.id })))).map(r => r.status)).toEqual([200, 200]);
        const saved = await rows(client.id);
        expect(saved.map(row => row.version).sort()).toEqual(["anterior", acceptedLegal.privacyVersion, acceptedLegal.termsVersion].sort());
        expect(await rows(ownerA.id)).toEqual([]);
        expect((await accept(acceptedLegal)).status).toBe(200);
        expect(await rows(client.id)).toEqual(saved);
        expect(await pending()).toEqual([]);
        signIn(ownerA);
        expect(await pending()).toEqual(["privacy", "terms"]);
        signIn(null);
        expect((await accept(acceptedLegal)).status).toBe(401);
    });

    it("emails are stored lowercase, login ignores case and treats % and _ literally", async () => {
        const password = await hashPassword("password123");
        const make = (email: string) => prisma.user.create({ data: { name: "L", last_name: "L", phone: "1", email, password, state: true } });
        await expect(make("Old@Test.com")).rejects.toThrow();
        await make("old@test.com");
        await make("a_b@test.com");
        const signInAs = (email: string) => call(login.POST, req("/login", "POST", { email, password: "password123" })).then(r => r.status);
        const signUp = (email: string) => call(register.POST, req("/register", "POST",
            { ...acceptedLegal, name: "N", last_name: "L", phone: "1", password: "password123", email })).then(r => r.status);

        expect(await signInAs("OLD@TEST.COM")).toBe(200);
        expect(await signUp("Old@test.com")).toBe(400);
        expect(await signInAs("a%@test.com")).toBe(401);
        expect(await signInAs("aXb@test.com")).toBe(401);
        expect(await signUp("a%@test.com")).toBe(201);
    });

    // PATCH only stores the caller's own read and archive marks (tests/notification-api.test.ts).
    it("notifications cannot be written through the API", () => {
        expect(["POST", "PUT", "DELETE"].filter(m => m in notifications || m in notificationById)).toEqual([]);
    });
});

describe("booking", () => {
    it("two simultaneous requests for one slot create a single appointment", async () => {
        signIn(client);
        const { data } = await (await call(slots.GET, req("/slots"), ctx("serviceId", serviceB))).json();
        const dueDate = data.starts[0];
        expect(dueDate).toBeTypeOf("string");

        const statuses = await Promise.all(Array.from({ length: 5 }, () =>
            call(appointments.POST, req("/appointment", "POST", { serviceId: serviceB, dueDate })).then(r => r.status)));
        expect(statuses.sort()).toEqual([201, 409, 409, 409, 409]);
        expect(await prisma.appointment.count({ where: { serviceId: serviceB, dueDate: new Date(dueDate), state: true } })).toBe(1);
    });
});

describe("unified business schedule", () => {
    const today = parseDay(calendarDate(new Date()))!;
    const day = (offset: number) => dayKey(new Date(+today + offset * 86_400_000));
    const range = () => `/schedule?businessId=${bizB}&from=${day(0)}&to=${day(30)}`;
    const venueUrl = () => `/venues?businessId=${bizB}`;
    const weeklyUrl = () => `/weekly?businessId=${bizB}`;
    let main: number, other: number, secondService: number;

    async function options(serviceId = serviceB) {
        const response = await call(slots.GET, req("/slots"), ctx("serviceId", serviceId));
        expect(response.status).toBe(200);
        return (await response.json()).data.slots as BookingSlot[];
    }

    async function entries() {
        const response = await schedule.GET(req(range()));
        expect(response.status).toBe(200);
        return (await response.json()).data.entries as AvailabilityEntry[];
    }

    beforeAll(async () => {
        signIn(ownerB);
        for (const name of ["San José", "Heredia"]) {
            const response = await venues.POST(req(venueUrl(), "POST", { name, address: `Dirección de ${name}` }));
            expect(response.status).toBe(201);
            const id = (await response.json()).data.venue.id as number;
            if (name === "San José") main = id;
            else other = id;
        }
        secondService = (await prisma.service.create({ data: { name: "Grupo", catalogId: catalogB, durationMinutes: 60 } })).id;
    });
    beforeEach(() => signIn(ownerB));

    it("combines managed weekly hours, multiple independent dates, additions, and replacements", async () => {
        const days = weekDays.map(weekDay => ({ weekDay, hours: [{ start: "09:00", end: "12:00" }, { start: "13:00", end: "17:00" }] }));
        const initialWeekly = await weeklySchedule.PUT(req(weeklyUrl(), "PUT", { venueId: main, serviceIds: [serviceB, secondService], days }));
        expect(initialWeekly.status).toBe(200);

        const recurring = (await options()).find(slot => slot.startsAt === calendarInstant(day(7), "09:00").toISOString());
        expect(recurring).toMatchObject({ id: null, venue: { id: main, name: "San José" } });
        expect((await options()).some(slot => slot.startsAt === calendarInstant(day(7), "12:00").toISOString())).toBe(false);

        const input = {
            serviceId: serviceB, venueId: other, dates: [day(7), day(8)], mode: "INTERVALS",
            hours: [{ start: "09:00", end: "10:00" }, { start: "17:00", end: "18:00" }]
        };
        const added = await schedule.POST(req(range(), "POST", input));
        expect(added.status).toBe(201);
        const [first, second] = (await entries()).filter(entry => [day(7), day(8)].includes(entry.date));
        expect(first.slots).toHaveLength(4);
        expect(second.venue.id).toBe(other);
        const published = await options();
        const overlap = published.filter(slot => slot.startsAt === calendarInstant(day(7), "09:00").toISOString());
        expect(overlap).toHaveLength(1);
        expect(overlap[0]).toMatchObject({ id: first.slots[0].id, venue: { id: other } });
        expect(published).toEqual(expect.arrayContaining([expect.objectContaining({ startsAt: calendarInstant(day(7), "17:30").toISOString() })]));

        const update = await schedule.PUT(req(range(), "PUT", {
            ...input, id: first.id, dates: [day(7)], mode: "EXACT", replacesWeekly: true,
            hours: [{ start: "14:15" }, { start: "16:30" }]
        }));
        expect(update.status).toBe(200);
        const updated = await entries();
        expect(updated.find(entry => entry.id === second.id)).toEqual(second);
        const after = (await options()).filter(slot => calendarDate(new Date(slot.startsAt)) === day(7));
        expect(after.map(slot => slot.startsAt)).toEqual(["14:15", "16:30"].map(hour => calendarInstant(day(7), hour).toISOString()));
        expect((await options(secondService)).some(slot => calendarDate(new Date(slot.startsAt)) === day(7))).toBe(false);
        expect((await options(secondService)).some(slot => calendarDate(new Date(slot.startsAt)) === day(8))).toBe(true);
        expect(await prisma.workingHours.count({ where: { serviceId: serviceB, state: true, venueId: null } })).toBe(7);
        signIn(ownerA);
        expect((await schedule.GET(req(range()))).status).toBe(404);
    });

    it("keeps the reason of a block private to its business", async () => {
        const url = `/schedule-block?businessId=${bizB}`;
        const range = { startsAt: `${day(25)}T12:00`, endsAt: `${day(25)}T13:00` };
        for (const reason of ["x".repeat(101), 7]) expect((await blocks.POST(req(url, "POST", { ...range, reason }))).status).toBe(400);
        const first = await blocks.POST(req(url, "POST", range));
        expect((await first.json()).data.block.reason).toBeNull();
        // Repetir el mismo bloqueo no lo duplica; solo completa el motivo.
        const second = await (await blocks.POST(req(url, "POST", { ...range, reason: " Cita médica " }))).json();
        expect(second.data.block.reason).toBe("Cita médica");
        const saved = (await (await blocks.GET(req(`${url}&from=${day(25)}&to=${day(26)}`))).json()).data.blocks as { id: number }[];
        expect(saved).toHaveLength(1);
        expect(JSON.stringify(await (await slots.GET(req("/slots"), ctx("serviceId", serviceB))).json())).not.toContain("Cita médica");
        signIn(ownerA);
        expect((await blocks.GET(req(`${url}&from=${day(25)}&to=${day(26)}`))).status).toBe(404);
        signIn(ownerB);
        expect((await blocks.DELETE(req(`${url}&id=${saved[0].id}`, "DELETE"))).status).toBe(200);
    });

    it("saves a selection of blocks together, without duplicates or silent conflicts", async () => {
        const business = await prisma.business.create({ data: { name: "Bloqueos", description: "", ownerId: ownerB.id } });
        await authorizeFixtureBusiness(ownerB.id, business.id);
        const catalog = await prisma.catalog.create({ data: { name: "Bloqueos", businessId: business.id } });
        const service = await prisma.service.create({ data: { name: "Cita", catalogId: catalog.id, durationMinutes: 30 } });
        const url = `/schedule-block?businessId=${business.id}`;
        const period = (from: string, to: string) => ({ startsAt: from, endsAt: to });
        const post = (body: object) => blocks.POST(req(url, "POST", body));
        const stored = () => prisma.scheduleBlock.findMany({ where: { businessId: business.id, state: true }, orderBy: { startsAt: "asc" } });
        await post(period(`${day(30)}T12:00`, `${day(30)}T14:00`));
        const appointment = await prisma.appointment.create({ data: { userId: client.id, serviceId: service.id, dueDate: calendarInstant(day(31), "10:00"), endsAt: calendarInstant(day(31), "10:30"), status: "confirmed" } });
        const selection = { reason: "Vacaciones", blocks: [period(`${day(30)}T00:00`, `${day(31)}T00:00`), period(`${day(30)}T20:00`, `${day(32)}T00:00`), period(`${day(40)}T09:00`, `${day(40)}T10:00`)] };

        for (const bad of [{ blocks: [] }, { blocks: "x" }, { blocks: [null] }, { blocks: [period(`${day(-3)}T00:00`, `${day(-2)}T00:00`)] },
            { blocks: Array(401).fill(selection.blocks[0]) }, { ...selection, keepReservations: 1 }]) expect((await post(bad)).status).toBe(400);
        const review = await post({ ...selection, dryRun: true });
        expect((await review.json()).data).toMatchObject({ blocks: [], reservations: 1, firstReservations: [calendarInstant(day(31), "10:00").toISOString()] });
        expect((await post(selection)).status).toBe(409);
        expect(await stored()).toHaveLength(1);

        const saved = await post({ ...selection, keepReservations: true });
        expect(saved.status).toBe(201);
        const created = (await saved.json()).data.blocks as { id: number }[];
        // El día 30 queda antes y después del bloqueo que ya existía; lo demás se une.
        expect((await stored()).map(row => [row.startsAt, row.endsAt, row.reason])).toEqual([
            [calendarInstant(day(30), "00:00"), calendarInstant(day(30), "12:00"), "Vacaciones"], [calendarInstant(day(30), "12:00"), calendarInstant(day(30), "14:00"), null],
            [calendarInstant(day(30), "14:00"), calendarInstant(day(32), "00:00"), "Vacaciones"], [calendarInstant(day(40), "09:00"), calendarInstant(day(40), "10:00"), "Vacaciones"]
        ]);
        expect((await prisma.appointment.findUniqueOrThrow({ where: { id: appointment.id } })).status).toBe("confirmed");
        const again = await post({ ...selection, keepReservations: true });
        expect((await again.json()).data.blocks).toEqual([]);

        const undo = `${url}&ids=${created.map(block => block.id).join(",")}`;
        expect((await blocks.DELETE(req(`${url}&ids=${created[0].id},x`, "DELETE"))).status).toBe(400);
        signIn(ownerA);
        expect((await post(selection)).status).toBe(404);
        expect((await blocks.DELETE(req(`/schedule-block?businessId=${bizA}&ids=${created.map(block => block.id).join(",")}`, "DELETE"))).status).toBe(404);
        signIn(ownerB);
        expect((await blocks.DELETE(req(undo, "DELETE"))).status).toBe(200);
        expect(await stored()).toHaveLength(1);
    });

    it("saves the weekly schedule without a service or venue for every service", async () => {
        const fresh = await prisma.business.create({ data: { name: "Horario abierto", description: "", ownerId: ownerB.id } });
        await authorizeFixtureBusiness(ownerB.id, fresh.id);
        const catalog = await prisma.catalog.create({ data: { name: "Abierto", businessId: fresh.id } });
        const [short, long] = await Promise.all([30, 240].map(durationMinutes => prisma.service.create({ data: { name: `Servicio de ${durationMinutes}`, catalogId: catalog.id, durationMinutes } })));
        const venue = await prisma.venue.create({ data: { name: "Limón", businessId: fresh.id } });
        // Horas antiguas de un servicio: se conservan guardadas, pero el horario habitual manda.
        const legacy = await prisma.workingHours.create({ data: { serviceId: short.id, weekDay: "Monday", startTime: new Date("1970-01-01T01:00:00Z"), endTime: new Date("1970-01-01T02:00:00Z") } });
        const week = (start: string, end: string) => weekDays.map(weekDay => ({ weekDay, hours: [{ start, end }] }));
        const put = (body: object) => weeklySchedule.PUT(req(`/weekly?businessId=${fresh.id}`, "PUT", body));
        const starts = async (id: number) => (await options(id)).filter(slot => calendarDate(new Date(slot.startsAt)) === day(22));
        const at = (hour: string) => calendarInstant(day(22), hour).toISOString();

        for (const bad of [{ serviceIds: null, days: week("20:00", "22:00") }, { venueId: null, days: week("20:00", "22:00") },
            { venueId: null, serviceIds: [], days: week("20:00", "22:00") }, { venueId: null, serviceIds: null, days: week("20:00", "20:10") }]) expect((await put(bad)).status).toBe(400);
        // Al servicio largo no le alcanzan dos horas; no impide guardar y no ofrece turnos.
        expect((await put({ venueId: null, serviceIds: null, days: week("20:00", "22:00") })).status).toBe(200);
        expect((await starts(short.id)).map(slot => slot.startsAt)).toEqual(["20:00", "20:30", "21:00", "21:30"].map(at));
        expect((await starts(short.id))[0]).toMatchObject({ id: null, venue: null });
        expect(await starts(long.id)).toEqual([]);
        expect((await prisma.workingHours.findUniqueOrThrow({ where: { id: legacy.id } })).state).toBe(true);

        // Volver a guardar reemplaza todo, también para los servicios que ya no se eligen, con o sin lugar.
        expect((await put({ venueId: null, serviceIds: [long.id], days: week("08:00", "12:00") })).status).toBe(200);
        expect((await starts(long.id)).map(slot => slot.startsAt)).toEqual([at("08:00")]);
        expect(await prisma.workingHours.count({ where: { state: true, managed: true, serviceId: short.id } })).toBe(0);
        expect((await put({ venueId: venue.id, serviceIds: null, days: week("08:00", "12:00") })).status).toBe(200);
        expect(await prisma.workingHours.count({ where: { state: true, managed: true, venueId: null, service: { catalogId: catalog.id } } })).toBe(0);
        expect((await starts(short.id))[0]).toMatchObject({ venue: { name: "Limón" } });

        const remove = () => weeklySchedule.DELETE(req(`/weekly?businessId=${fresh.id}`, "DELETE"));
        const others = () => prisma.workingHours.count({ where: { state: true, service: { catalog: { businessId: { not: fresh.id } } } } });
        signIn(ownerA);
        expect((await put({ venueId: null, serviceIds: null, days: week("08:00", "12:00") })).status).toBe(404);
        expect((await remove()).status).toBe(404);
        expect(await starts(short.id)).not.toEqual([]);

        // Eliminarlo deja al negocio sin horario: las horas antiguas no vuelven a regir.
        signIn(ownerB);
        const appointment = await prisma.appointment.create({ data: { userId: client.id, serviceId: short.id, dueDate: new Date(at("08:00")), endsAt: new Date(at("08:30")), status: "confirmed" } });
        const kept = await others();
        expect((await remove()).status).toBe(200);
        expect(await options(short.id)).toEqual([]);
        expect((await prisma.workingHours.findUniqueOrThrow({ where: { id: legacy.id } })).state).toBe(false);
        expect((await prisma.appointment.findUniqueOrThrow({ where: { id: appointment.id } })).status).toBe("confirmed");
        expect(await others()).toBe(kept);
        expect((await remove()).status).toBe(404);
    });

    it("opens dates without a defined service or venue for every service, and removes them together", async () => {
        const date = day(20), nextDate = day(21);
        const body = { serviceId: null, venueId: null, dates: [date, nextDate], mode: "INTERVALS", hours: [{ start: "19:00", end: "24:00" }], replacesWeekly: true };
        const starts = async (service: number, on = date) => (await options(service)).filter(slot => calendarDate(new Date(slot.startsAt)) === on);
        const before = (await starts(serviceB)).length;
        for (const bad of [{ ...body, serviceId: undefined }, { ...body, venueId: undefined }, { ...body, mode: "EXACT" },
            { ...body, hours: [{ start: "19:00", end: "19:10" }] }, { ...body, hours: [{ start: "19:00", end: "21:00" }, { start: "20:00", end: "22:00" }] },
            { ...body, dates: [day(-1)] }]) expect((await schedule.POST(req(range(), "POST", bad))).status).toBe(400);
        expect((await schedule.PUT(req(range(), "PUT", { ...body, id: 1, dates: [date] }))).status).toBe(400);
        expect((await schedule.POST(req(range(), "POST", { ...body, serviceId: 999_999 }))).status).toBe(404);
        signIn(ownerA);
        expect((await schedule.POST(req(range(), "POST", body))).status).toBe(404);
        signIn(ownerB);
        // Repeating the same hours does not duplicate them.
        for (let i = 0; i < 2; i++) expect((await schedule.POST(req(range(), "POST", body))).status).toBe(201);
        const services = await prisma.service.count({ where: { state: true, catalog: { businessId: bizB, state: true } } });
        expect(await prisma.availability.count({ where: { state: true, date: parseDay(date)! } })).toBe(services);
        expect((await starts(serviceB)).map(slot => slot.venue)).toEqual(Array(10).fill(null));
        expect((await starts(secondService)).map(slot => slot.durationMinutes)).toEqual(Array(5).fill(60));
        // One client takes the hour for every service.
        const [slot] = await starts(secondService);
        signIn(client);
        const booked = await call(appointments.POST, req("/a", "POST", { serviceId: secondService, dueDate: slot.startsAt, venueId: null }));
        expect(booked.status).toBe(201);
        expect((await starts(serviceB)).length).toBe(8);
        signIn(ownerB);
        const { dated } = (await (await schedule.GET(req(range()))).json()).data;
        const opening = dated.find((row: { date: string }) => row.date === date);
        expect(opening).toMatchObject({ venueId: null, replacesWeekly: true, endTime: "24:00" });
        const remove = (id: number) => schedule.DELETE(req(`/schedule?businessId=${bizB}&openingId=${id}`, "DELETE"));
        signIn(ownerA);
        expect((await schedule.DELETE(req(`/schedule?businessId=${bizA}&openingId=${opening.id}`, "DELETE"))).status).toBe(404);
        signIn(ownerB);
        expect((await remove(0)).status).toBe(400);
        expect((await remove(opening.id)).status).toBe(200);
        expect((await remove(opening.id)).status).toBe(404);
        expect(await prisma.availability.count({ where: { state: true, date: parseDay(date)! } })).toBe(0);
        expect(await prisma.availability.count({ where: { state: true, date: parseDay(nextDate)! } })).toBe(services);
        expect((await starts(serviceB)).length).toBe(before);
        // Only the venue defined: it travels with every slot.
        expect((await schedule.POST(req(range(), "POST", { ...body, venueId: other, dates: [date], replacesWeekly: false }))).status).toBe(201);
        expect((await starts(secondService)).find(item => item.startsAt === calendarInstant(date, "20:00").toISOString())?.venue?.id).toBe(other);
        await prisma.appointment.updateMany({ where: { serviceId: secondService, dueDate: new Date(slot.startsAt) }, data: { state: false } });
        await prisma.availability.updateMany({ where: { service: { catalog: { businessId: bizB } } }, data: { state: false } });
    });

    it("reserves a shared event atomically, protects reservations, and releases cancelled seats", async () => {
        const date = day(10);
        const dueDate = calendarInstant(date, "15:00").toISOString();
        const input = {
            serviceId: secondService, venueId: other, dates: [date], mode: "GROUP",
            hours: [{ start: "15:00" }], durationMinutes: 180, capacity: 15
        };
        expect((await schedule.POST(req(range(), "POST", input))).status).toBe(201);
        const [entry] = (await entries()).filter(entry => entry.date === date);
        expect(entry.slots).toHaveLength(1);
        const slotId = entry.slots[0].id;
        expect((await options(secondService)).find(slot => slot.id === slotId)).toMatchObject({
            startsAt: dueDate, remaining: 15, venue: { name: "Heredia" }, durationMinutes: 180
        });
        expect((await options()).some(slot => slot.startsAt === dueDate)).toBe(false);
        expect((await schedule.POST(req(range(), "POST", {
            ...input, serviceId: serviceB, venueId: main, mode: "EXACT", hours: [{ start: "15:30" }]
        }))).status).toBe(409);
        expect((await schedule.POST(req(range(), "POST", {
            ...input, mode: "INTERVALS", hours: [{ start: "18:00", end: "18:15" }]
        }))).status).toBe(400);

        const participants = await Promise.all(Array.from({ length: 16 }, (_, i) => user(`event-${i}@test`)));
        function reserve(participant: User, selectedId?: number) {
            signIn(participant);
            return appointments.POST(req("/appointment", "POST", { serviceId: secondService, dueDate, slotId: selectedId }));
        }
        expect((await reserve(participants[0])).status).toBe(409);
        for (const participant of participants.slice(0, 14)) {
            expect((await reserve(participant, slotId)).status).toBe(201);
        }
        expect((await reserve(participants[0], slotId)).status).toBe(409);
        const last = await Promise.all(participants.slice(14).map(participant => reserve(participant, slotId)));
        expect(last.map(response => response.status).sort()).toEqual([201, 409]);
        expect((await options(secondService)).some(slot => slot.id === slotId)).toBe(false);
        expect(await prisma.appointment.count({ where: { flexibleSlotId: slotId, status: "confirmed" } })).toBe(15);

        signIn(ownerB);
        expect((await schedule.PUT(req(range(), "PUT", { ...input, id: entry.id, capacity: 16 }))).status).toBe(409);
        expect((await schedule.DELETE(req(`${range()}&id=${entry.id}`, "DELETE"))).status).toBe(409);
        expect((await venues.PUT(req(venueUrl(), "PUT", { id: other, name: "Heredia", state: false }))).status).toBe(409);
        const booking = await prisma.appointment.findFirstOrThrow({ where: { flexibleSlotId: slotId, userId: participants[0].id } });
        expect((await appointmentById.DELETE(req("/appointment", "DELETE"), ctx("appointmentId", booking.id))).status).toBe(200);
        expect((await options(secondService)).find(slot => slot.id === slotId)?.remaining).toBe(1);
        const block = await blocks.POST(req(`/blocks?businessId=${bizB}`, "POST", { startsAt: `${date}T15:00`, endsAt: `${date}T16:00` }));
        expect(block.status).toBe(201);
        expect((await options(secondService)).some(slot => slot.id === slotId)).toBe(false);
        expect((await reserve(participants[0], slotId)).status).toBe(409);
    });
    it("validates stale venue choices and prevents overlap across an owner’s businesses", async () => {
        const date = day(14);
        const at = calendarInstant(date, "09:00").toISOString();
        const recurring = (await options()).find(slot => slot.startsAt === at)!;
        expect(recurring.venue?.id).toBe(main);
        signIn(client);
        const stale = await appointments.POST(req("/appointment", "POST", {
            serviceId: serviceB, dueDate: at, venueId: other
        }));
        expect(stale.status).toBe(409);
        const booking = await appointments.POST(req("/appointment", "POST", {
            serviceId: serviceB, dueDate: at, venueId: main
        }));
        expect(booking.status).toBe(201);

        signIn(ownerB);
        const another = await prisma.business.create({ data: { name: "Mismo profesional", description: "", ownerId: ownerB.id } });
        await authorizeFixtureBusiness(ownerB.id, another.id);
        const catalog = await prisma.catalog.create({ data: { name: "Otros", businessId: another.id } });
        const service = await prisma.service.create({ data: { name: "Otra consulta", catalogId: catalog.id, durationMinutes: 30 } });
        const venue = await prisma.venue.create({ data: { name: "Puntarenas", businessId: another.id } });
        const weekly = await weeklySchedule.PUT(req(`/weekly?businessId=${another.id}`, "PUT", {
            venueId: venue.id, serviceIds: [service.id],
            days: [{ weekDay: weekDays[parseDay(date)!.getUTCDay()], hours: [{ start: "09:00", end: "12:00" }] }]
        }));
        expect(weekly.status).toBe(200);
        expect((await options(service.id)).some(slot => slot.startsAt === at)).toBe(false);
        // Un día completo publica turnos desde la medianoche hasta la medianoche siguiente.
        const wholeDay = await weeklySchedule.PUT(req(`/weekly?businessId=${another.id}`, "PUT", {
            venueId: venue.id, serviceIds: [service.id], days: weekDays.map(weekDay => ({ weekDay, hours: [{ start: "00:00", end: "24:00" }] }))
        }));
        expect(wholeDay.status).toBe(200);
        const open = (await options(service.id)).map(slot => slot.startsAt);
        expect(open).toContain(calendarInstant(day(20), "00:00").toISOString());
        expect(open).toContain(calendarInstant(day(20), "23:30").toISOString());
        const stored = await (await schedule.GET(req(`/schedule?businessId=${another.id}&from=${day(20)}&to=${day(21)}`))).json();
        expect(stored.data.weekly[0]).toMatchObject({ startTime: "00:00", endTime: "24:00" });
        await weeklySchedule.PUT(req(`/weekly?businessId=${another.id}`, "PUT", {
            venueId: venue.id, serviceIds: [service.id],
            days: [{ weekDay: weekDays[parseDay(date)!.getUTCDay()], hours: [{ start: "09:00", end: "12:00" }] }]
        }));
        const conflict = await schedule.POST(req(`/schedule?businessId=${another.id}`, "POST", {
            serviceId: service.id, venueId: venue.id, dates: [date], mode: "EXACT", hours: [{ start: "09:00" }]
        }));
        expect(conflict.status).toBe(409);

        const freeDate = day(16);
        const created = await schedule.POST(req(range(), "POST", {
            serviceId: serviceB, venueId: main, dates: [freeDate], mode: "EXACT",
            hours: [{ start: "09:15" }, { start: "11:30" }, { start: "16:00" }]
        }));
        expect(created.status).toBe(201);
        const entry = (await entries()).find(entry => entry.date === freeDate)!;
        expect(entry.slots).toHaveLength(3);
        expect((await schedule.DELETE(req(`${range()}&id=${entry.id}`, "DELETE"))).status).toBe(200);
        signIn(client);
        const unavailable = await appointments.POST(req("/appointment", "POST", {
            serviceId: serviceB, dueDate: entry.slots[0].startsAt, slotId: entry.slots[0].id
        }));
        expect(unavailable.status).toBe(409);

        signIn(ownerB);
        const id = (await booking.json()).data.appointment.id;
        const moved = await appointmentById.PUT(req("/appointment", "PUT", { dueDate: calendarInstant(date, "10:00").toISOString() }), ctx("appointmentId", id));
        expect(moved.status).toBe(200);
        expect((await prisma.appointment.findUniqueOrThrow({ where: { id } })).venueId).toBe(main);
    });

    it("VB-40 keeps dated slots and bookings unchanged after 409 and unauthorized edits", async () => {
        const date = day(22);
        const input = { serviceId: serviceB, venueId: main, dates: [date], mode: "EXACT",
            replacesWeekly: true, hours: [{ start: "09:15" }] };
        expect((await schedule.POST(req(range(), "POST", input))).status).toBe(201);
        const entry = (await entries()).find(row => row.date === date)!;
        const selected = (await options()).find(slot => slot.id === entry.slots[0].id)!;
        expect(selected.startsAt).toBe(calendarInstant(date, "09:15").toISOString());
        signIn(client);
        expect((await appointments.POST(req("/appointment", "POST", {
            serviceId: serviceB, slotId: selected.id, dueDate: selected.startsAt
        }))).status).toBe(201);
        async function snapshot() {
            return Promise.all([
                prisma.flexibleAvailability.findMany({ orderBy: { id: "asc" }, include: { slots: { orderBy: { id: "asc" } } } }),
                prisma.appointment.findMany({ orderBy: { id: "asc" } }),
                prisma.workingHours.findMany({ orderBy: { id: "asc" } }),
                prisma.venue.findMany({ orderBy: { id: "asc" } })
            ]);
        }
        const before = await snapshot();
        signIn(ownerB);
        expect((await schedule.PUT(req(range(), "PUT", { ...input, id: entry.id, hours: [{ start: "10:15" }] }))).status).toBe(409);
        expect(await snapshot()).toEqual(before);
        expect((await schedule.DELETE(req(`${range()}&id=${entry.id}`, "DELETE"))).status).toBe(409);
        expect(await snapshot()).toEqual(before);
        signIn(ownerA);
        expect((await schedule.GET(req(range()))).status).toBe(404);
        expect((await schedule.PUT(req(range(), "PUT", { ...input, id: entry.id }))).status).toBe(404);
        expect((await schedule.DELETE(req(`${range()}&id=${entry.id}`, "DELETE"))).status).toBe(404);
        // Supplying the intruder's own business must not authorize the target row.
        expect((await schedule.PUT(req(`/schedule?businessId=${bizA}`, "PUT", { ...input, id: entry.id }))).status).toBe(404);
        expect(await snapshot()).toEqual(before);
        signIn(null);
        expect((await schedule.GET(req(range()))).status).toBe(401);
        expect((await schedule.PUT(req(range(), "PUT", { ...input, id: entry.id }))).status).toBe(401);
        expect((await schedule.DELETE(req(`${range()}&id=${entry.id}`, "DELETE"))).status).toBe(401);
        expect(await snapshot()).toEqual(before);
    });

});
