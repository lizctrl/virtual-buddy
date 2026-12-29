import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { DELETE, PUT } from "@/app/api/v1/appointment/[appointmentId]/route";
import { GET as list, POST as clientBook } from "@/app/api/v1/appointment/route";
import { POST as ownerBook } from "@/app/api/v1/business/[businessId]/appointments/route";
import { POST as lookup } from "@/app/api/v1/business/[businessId]/client-lookup/route";
import { GET as clientsOf } from "@/app/api/v1/business/[businessId]/clients/route";
import { GET as feed } from "@/app/api/v1/calendar-feed/[token]/route";
import { GET as notices } from "@/app/api/v1/notification/route";
import { GET as overview } from "@/app/api/v1/owner/overview/route";
import { GET as serviceDetail } from "@/app/api/v1/service/[serviceId]/route";
import { GET as slotsOf } from "@/app/api/v1/service/[serviceId]/slots/route";
import { GET as account } from "@/app/api/v1/user/[userId]/route";
import { getCurrentUser } from "@/app/lib/auth";
import { feedTokenHash, newFeedToken } from "@/app/lib/calendar-feed";
import { calendarDate, calendarInstant, dayKey, parseDay } from "@/app/lib/calendar";
import { prisma } from "@/app/lib/db";
import type { BookingSlot } from "@/app/lib/flexible-schedule";
import type { User } from "@/app/types/types";
import { authorizeFixtureBusiness } from "./helpers/commercial-fixtures";

vi.mock("@/app/lib/auth", async original => ({ ...await original<object>(), getCurrentUser: vi.fn() }));
const as = (user: User | null) => vi.mocked(getCurrentUser).mockResolvedValue(user);
const secret = "NOTA-PRIVADA";
type Shop = { id: number; service: number; long: number; venue: number };
const json = (body: unknown) => new NextRequest("http://test/x", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const params = <T extends object>(value: T) => ({ params: Promise.resolve(value) });
async function read(response: Response) { const body = await response.json(); return { status: response.status, data: body.data, message: body.message as string }; }
const book = async (shop: Shop, body: object) => read(await ownerBook(json({ serviceId: shop.service, ...body }), params({ businessId: String(shop.id) })));
const agenda = async (owner: User, shop: Shop, extra = "") => (await read(await list(new NextRequest(`http://test/a?ownerId=${owner.id}&businessId=${shop.id}&business=true&limit=100${extra}`)))).data.appointments as Record<string, never>[];
async function free(service: number) {
    const { data } = await read(await slotsOf(new NextRequest("http://test/s"), params({ serviceId: String(service) })));
    return data.slots as BookingSlot[];
}
/** The next unused exact slot. */
async function next(service: number) {
    const slot = (await free(service)).find(row => row.mode !== "GROUP")!;
    return { dueDate: slot.startsAt, ...(slot.id !== null && { slotId: slot.id }) };
}
const external = (name: string, extra: object = {}) => ({ type: "external", name, ...extra });

let owner: User, client: User, outsider: User, rival: User;
let shop: Shop, other: Shop, groupSlot: number, groupDate: string;
const day = (offset: number) => dayKey(new Date(+parseDay(calendarDate(new Date()))! + offset * 86_400_000));

beforeAll(async () => {
    const run = randomUUID().slice(0, 8);
    const person = (name: string, last_name: string, phone = "88880000") => prisma.user.create({ data: { name, last_name, email: `own-${name.toLowerCase()}-${run}@example.test`, phone, password: "x", state: true } }) as Promise<User>;
    [owner, client, outsider, rival] = [await person("Olga", "Rojas"), await person("Carla", "Mora"), await person("Nora", "Quesada", "87776655"), await person("Raul", "Vega")];
    const open = async (user: User, name: string): Promise<Shop> => {
        const business = await prisma.business.create({ data: { name, description: "", ownerId: user.id, venues: { create: { name: "Local" } }, catalogs: { create: { name: "C", services: { create: [
            { name: "Corte", durationMinutes: 30, priceAmount: "12000", currency: "CRC" }, { name: "Tinte", durationMinutes: 60 }] } } } }, include: { venues: true, catalogs: { include: { services: { orderBy: { id: "asc" } } } } } });
        await authorizeFixtureBusiness(user.id, business.id);
        const [short, long] = business.catalogs[0].services, venue = business.venues[0].id;
        for (const service of [short, long]) await prisma.flexibleAvailability.create({ data: {
            serviceId: service.id, venueId: venue, date: new Date(`${day(service === short ? 5 : 6)}T00:00:00Z`), mode: "INTERVALS", hours: [{ start: "08:00", end: "18:00" }], durationMinutes: service.durationMinutes, capacity: 1,
            slots: { create: Array.from({ length: 10 }, (_, index) => { const startsAt = calendarInstant(day(service === short ? 5 : 6), `${String(8 + index).padStart(2, "0")}:00`); return { startsAt, endsAt: new Date(+startsAt + service.durationMinutes * 60_000) }; }) }
        } });
        return { id: business.id, service: short.id, long: long.id, venue };
    };
    shop = await open(owner, "Barbería Don Juan");
    other = await open(rival, "Otro negocio");
    const starts = calendarInstant(day(7), "10:00");
    const group = await prisma.flexibleAvailability.create({ data: { serviceId: shop.service, venueId: shop.venue, date: new Date(`${day(7)}T00:00:00Z`), mode: "GROUP", hours: [{ start: "10:00", end: "11:00" }], durationMinutes: 60, capacity: 3,
        slots: { create: [{ startsAt: starts, endsAt: new Date(+starts + 3_600_000) }] } }, include: { slots: true } });
    groupSlot = group.slots[0].id; groupDate = starts.toISOString();
});

describe("appointments created by the business", () => {
    it("stores one external client, the channel, the author and a private note, without an account or a notice", async () => {
        as(owner);
        const users = await prisma.user.count();
        const result = await book(shop, { ...await next(shop.service), client: external("  Ana   Solís ", { phone: "8888-1234", email: "ANA@example.test" }), source: "WHATSAPP", internalNote: ` ${secret} ` });
        expect(result).toMatchObject({ status: 201, data: { notified: false, email: null, appointment: { status: "confirmed" } } });
        expect(JSON.stringify(result)).not.toContain(secret);
        const row = await prisma.appointment.findUniqueOrThrow({ where: { id: result.data.appointment.id }, include: { externalClient: true, notifications: true } });
        expect(row).toMatchObject({ userId: null, createdById: owner.id, origin: "OWNER_MANUAL", bookingSource: "WHATSAPP", internalNote: secret, notifications: [],
            externalClient: { businessId: shop.id, name: "Ana Solís", phone: "8888-1234", email: "ana@example.test" } });
        expect(String(row.priceAmount)).toBe("12000");
        expect(await prisma.user.count()).toBe(users);
        // The same person again: another format of the same phone reuses the record.
        const again = await book(shop, { ...await next(shop.service), client: external("ana solis", { phone: "+506 88881234" }) });
        expect(again.status).toBe(201);
        expect((await prisma.appointment.findUniqueOrThrow({ where: { id: again.data.appointment.id } })).externalClientId).toBe(row.externalClientId);
        // The name alone is not enough to say it is the same person.
        const namesake = await book(shop, { ...await next(shop.service), client: external("Ana Solís") });
        expect((await prisma.appointment.findUniqueOrThrow({ where: { id: namesake.data.appointment.id } })).externalClientId).not.toBe(row.externalClientId);
        const seen = (await agenda(owner, shop, `&externalClientId=${row.externalClientId}`));
        expect(seen).toHaveLength(2);
        expect(seen[0]).toMatchObject({ user: null, externalClient: { name: "Ana Solís", phone: "8888-1234" }, createdBy: { name: "Olga" } });
    });

    it("links a registered client by exact email, notifies them and never shows them the note", async () => {
        as(owner);
        const found = await read(await lookup(json({ email: ` ${client.email.toUpperCase()} ` }), params({ businessId: String(shop.id) })));
        expect(found.data.client).toEqual({ name: "Carla M.", email: client.email, blocked: false });
        const result = await book(shop, { ...await next(shop.service), client: { type: "account", email: client.email }, source: "PHONE", internalNote: secret });
        expect(result).toMatchObject({ status: 201, data: { notified: true, email: "unconfigured" } });
        const id = result.data.appointment.id as number;
        const token = newFeedToken();
        await prisma.calendarFeed.create({ data: { userId: client.id, tokenHash: feedTokenHash(token) } });

        as(client);
        const mine = await (await list(new NextRequest("http://test/a?mine=true&business=true"))).text();
        expect(JSON.parse(mine).data.appointments).toMatchObject([{ id, userId: client.id }]);
        const inbox = await (await notices(new NextRequest("http://test/n?appointment=true&summary=true"))).text();
        expect(JSON.parse(inbox).data).toMatchObject({ unread: { total: 1, personal: 1 }, notifications: [{ title: "Cita agendada por el negocio", read: false }] });
        const profile = await (await account(new NextRequest("http://test/u?appointments=true"), params({ userId: String(client.id) }))).text();
        const service = await (await serviceDetail(new NextRequest("http://test/s?appointments=true"), params({ serviceId: String(shop.service) }))).text();
        expect(JSON.parse(profile).data.user.appointments).toHaveLength(1);
        expect(JSON.parse(service).data.service.appointments).toHaveLength(1);
        const calendar = await (await feed(new NextRequest("http://test/f"), params({ token }))).text();
        for (const text of [mine, inbox, profile, service, calendar]) {
            expect(text).not.toContain(secret);
            expect(text).not.toMatch(/"(internalNote|bookingSource|createdById)"/);
        }
        const cancelled = await (await DELETE(new NextRequest("http://test/a", { method: "DELETE" }), params({ appointmentId: String(id) }))).text();
        expect(JSON.parse(cancelled).data.appointment.status).toBe("cancelled");
        expect(cancelled).not.toContain(secret);

        as(owner);
        // The author already knows: the notice is unread only for the client.
        const own = (await read(await notices(new NextRequest("http://test/n?kind=scheduled")))).data.notifications;
        expect(own).toMatchObject([{ read: true }]);
        // Their phone was never shared with this business.
        expect((await agenda(owner, shop, `&userId=${client.id}`))[0]).toMatchObject({ user: { name: "Carla", phone: "" }, internalNote: secret });
    });

    it("can skip the notice, and keeps the owner's own visits free of private fields", async () => {
        as(owner);
        const result = await book(shop, { ...await next(shop.service), client: { type: "account", userId: client.id }, notify: false });
        expect(result.data).toMatchObject({ notified: false, email: null });
        expect(await prisma.notification.count({ where: { appointmentId: result.data.appointment.id } })).toBe(0);
        expect((await book(shop, { ...await next(shop.service), client: { type: "account", email: owner.email } })).status).toBe(404);
    });

    it("does not reveal accounts: ids need a relation and partial emails are refused", async () => {
        as(owner);
        expect(await book(shop, { ...await next(shop.service), client: { type: "account", userId: outsider.id } })).toMatchObject({ status: 404, message: "No encontramos a ese cliente." });
        expect((await read(await lookup(json({ email: "own-nora" }), params({ businessId: String(shop.id) })))).status).toBe(400);
        expect((await read(await lookup(json({ email: "nadie@example.test" }), params({ businessId: String(shop.id) })))).data.client).toBeNull();
        const { data } = await read(await clientsOf(new NextRequest("http://test/c"), params({ businessId: String(shop.id) })));
        expect(data.clients.map((row: { id: number }) => row.id)).toEqual([client.id]);
        expect(data.external.map((row: { name: string }) => row.name)).toEqual(["Ana Solís", "Ana Solís"]);
    });

    it("refuses a blocked client", async () => {
        as(owner);
        const ban = await prisma.moderation.create({ data: { userId: client.id, businessId: shop.id, status: "banned", reason: "x" } });
        expect((await book(shop, { ...await next(shop.service), client: { type: "account", userId: client.id } })).status).toBe(403);
        expect((await book(shop, { ...await next(shop.service), client: { type: "account", email: client.email } })).status).toBe(403);
        await prisma.moderation.delete({ where: { id: ban.id } });
    });

    it("isolates businesses whatever ids are sent", async () => {
        const mine = await prisma.externalClient.findFirstOrThrow({ where: { businessId: shop.id } });
        const slot = await next(shop.service);
        as(rival);
        expect((await book(shop, { ...slot, client: external("Intruso") })).status).toBe(404);
        // Their own business with someone else's service, client or venue.
        expect((await book(other, { ...slot, serviceId: shop.service, client: external("Intruso") })).status).toBe(404);
        expect((await book(other, { ...await next(other.service), client: { type: "external", id: mine.id } })).status).toBe(404);
        expect((await book(other, { ...await next(other.service), venueId: shop.venue, client: external("Intruso") })).status).toBe(409);
        expect((await read(await clientsOf(new NextRequest("http://test/c"), params({ businessId: String(shop.id) })))).status).toBe(404);
        expect((await read(await lookup(json({ email: client.email }), params({ businessId: String(shop.id) })))).status).toBe(404);
        expect((await read(await list(new NextRequest(`http://test/a?externalClientId=${mine.id}`)))).data.appointments).toEqual([]);
        as(client);
        expect((await book(shop, { ...slot, client: external("Intruso") })).status).toBe(404);
        as(null);
        expect((await book(shop, { ...slot, client: external("Intruso") })).status).toBe(401);
        expect(await prisma.externalClient.count({ where: { name: "Intruso" } })).toBe(0);
    });

    it("follows the same availability rules and leaves no client behind when it fails", async () => {
        as(owner);
        const slot = await next(shop.service);
        const refused = async (body: object, status: number) => expect((await book(shop, { ...slot, client: external("Sin cupo", { phone: "22223333" }), ...body })).status, JSON.stringify(body)).toBe(status);
        await refused({ dueDate: calendarInstant(day(5), "03:00").toISOString(), slotId: undefined }, 409);
        await refused({ dueDate: "2020-01-01T10:00:00.000Z", slotId: undefined }, 400);
        const block = await prisma.scheduleBlock.create({ data: { businessId: shop.id, startsAt: new Date(slot.dueDate), endsAt: new Date(+new Date(slot.dueDate) + 60_000) } });
        await refused({}, 409);
        await prisma.scheduleBlock.delete({ where: { id: block.id } });
        await prisma.service.update({ where: { id: shop.service }, data: { state: false } });
        await refused({}, 404);
        await prisma.service.update({ where: { id: shop.service }, data: { state: true } });
        await prisma.subscription.updateMany({ where: { businessId: shop.id }, data: { status: "SUSPENDED" } });
        expect([403, 404]).toContain((await book(shop, { ...slot, client: external("Sin cupo") })).status);
        await prisma.subscription.updateMany({ where: { businessId: shop.id }, data: { status: "ACTIVE" } });
        for (const bad of [{ client: external("") }, { client: external("A", { email: "no" }) }, { client: external("A", { phone: "abc" }) }, { client: { type: "x" } }, { client: undefined }, { source: "TIKTOK" }, { internalNote: "x".repeat(1001) }, { notify: "sí" }]) await refused(bad, 400);
        expect(await prisma.externalClient.count({ where: { name: "Sin cupo" } })).toBe(0);
    });

    it("gives one place to a single winner when the business and clients book at once", async () => {
        const slot = await next(shop.long);
        as(owner);
        const race = await Promise.all([
            ...["Uno", "Dos", "Tres"].map(name => book(shop, { serviceId: shop.long, ...slot, client: external(name) }).then(result => result.status)),
            ...[1, 2].map(() => clientBook(json({ serviceId: shop.long, ...slot })).then(result => result.status))
        ]);
        expect(race.filter(status => status === 201)).toHaveLength(1);
        expect(race.filter(status => status === 409)).toHaveLength(4);
        expect(await prisma.appointment.count({ where: { serviceId: shop.long, dueDate: new Date(slot.dueDate) } })).toBe(1);
    });

    it("counts external people in a group session and stops at its capacity", async () => {
        as(owner);
        const seat = (name: string) => book(shop, { dueDate: groupDate, slotId: groupSlot, client: external(name) });
        const first = await Promise.all([seat("Grupo A"), seat("Grupo A")]);
        expect(first.map(row => row.status).sort()).toEqual([201, 409]);
        expect((await Promise.all(["B", "C", "D", "E"].map(name => seat(`Grupo ${name}`)))).filter(row => row.status === 201)).toHaveLength(2);
        expect(await prisma.appointment.count({ where: { flexibleSlotId: groupSlot } })).toBe(3);
    });

    it("moves and cancels an external appointment without claiming any email", async () => {
        as(owner);
        const created = await book(shop, { ...await next(shop.service), client: external("Elsa", { email: "elsa@example.test" }), internalNote: secret });
        const context = params({ appointmentId: String(created.data.appointment.id) });
        const change = async (body: object) => read(await PUT(new NextRequest("http://test/a", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }), context));
        const moved = await change(await next(shop.service));
        expect(moved.status).toBe(200);
        expect(moved.data).not.toHaveProperty("email");
        const cancelled = await change({ status: "cancelled" });
        expect(cancelled.data).toMatchObject({ appointment: { status: "cancelled", updatedById: owner.id } });
        expect(cancelled.data).not.toHaveProperty("email");
        const { data } = await read(await notices(new NextRequest("http://test/n?appointment=true&scope=business&search=elsa")));
        expect(data.notifications).toHaveLength(2);
        expect(JSON.stringify(data)).not.toContain(secret);
    });

    it("counts every appointment once, by person and by channel", async () => {
        as(owner);
        const rows = await prisma.appointment.findMany({ where: { state: true, service: { catalog: { businessId: shop.id } } } });
        const { data } = await read(await overview(new NextRequest(`http://test/o?businessId=${shop.id}&from=${day(0)}&to=${day(30)}`)));
        expect(data.counts.reservations).toBe(rows.length);
        expect(data.sources.reduce((sum: number, row: { count: number }) => sum + row.count, 0)).toBe(rows.length);
        expect(data.sources).toContainEqual({ source: "WHATSAPP", count: 1 });
        expect(data.counts.clients).toBe(new Set(rows.map(row => `${row.userId}-${row.externalClientId}`)).size);
        expect(data.appointments.every((row: { client: string }) => row.client.length > 0)).toBe(true);
    });

    it("keeps exactly one client per appointment in the database", async () => {
        const { id } = await prisma.externalClient.findFirstOrThrow({ where: { businessId: shop.id } });
        const data = { serviceId: shop.service, status: "confirmed", dueDate: new Date() };
        await expect(prisma.appointment.create({ data })).rejects.toThrow(/appointments_one_client/);
        await expect(prisma.appointment.create({ data: { ...data, userId: client.id, externalClientId: id } })).rejects.toThrow(/appointments_one_client/);
    });
});
