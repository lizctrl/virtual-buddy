import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { GET, PATCH } from "@/app/api/v1/notification/route";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import type { Notice, NoticeBusiness, UnreadCounts } from "@/app/lib/notifications";
import type { User } from "@/app/types/types";
import { authorizeFixtureBusiness } from "./helpers/commercial-fixtures";

vi.mock("@/app/lib/auth", async original => ({ ...await original<object>(), getCurrentUser: vi.fn() }));
const as = (user: User | null) => vi.mocked(getCurrentUser).mockResolvedValue(user);
type Data = { notifications: Notice[]; unread: UnreadCounts; businesses: NoticeBusiness[]; manages: boolean; newestId: number };
const list = async (query = "") => {
    const response = await GET(new NextRequest(`http://test/notification?appointment=true&limit=100&sortBy=createTime&sortOrder=desc&summary=true${query}`));
    return { status: response.status, data: (await response.json()).data as Data };
};
const ids = async (query = "") => (await list(query)).data.notifications.map(row => row.id);
const patch = async (body: unknown) => {
    const response = await PATCH(new NextRequest("http://test/notification", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));
    return { status: response.status, data: (await response.json()).data as { ids: number[]; unread: UnreadCounts } };
};

let owner: User, client: User, stranger: User;
let shop: { id: number; service: number }, foreign: { id: number; service: number };
/** booked: a client in the shop. own: the owner's visit to another business. foreignOnly: nothing to do with either. */
let booked: number, cancelled: number, own: number, foreignOnly: number, appointmentId: number;

beforeAll(async () => {
    const run = randomUUID().slice(0, 8);
    const person = (name: string, last_name: string) => prisma.user.create({ data: { name, last_name, email: `notice-${name.toLowerCase()}-${run}@test`, phone: "1", password: "x", state: true } }) as Promise<User>;
    [owner, client, stranger] = [await person("Olga", "Dueña"), await person("Óscar", "Peña"), await person("Sara", "Ajena")];
    const open = async (user: User, name: string, service: string) => {
        const business = await prisma.business.create({ data: { name, description: "", ownerId: user.id, catalogs: { create: { name: "C", services: { create: { name: service } } } } }, include: { catalogs: { include: { services: true } } } });
        await authorizeFixtureBusiness(user.id, business.id);
        return { id: business.id, service: business.catalogs[0].services[0].id };
    };
    shop = await open(owner, "Estética Ánfora", "Masaje");
    foreign = await open(stranger, "Barbería Norte", "Corte");
    const book = (userId: number, serviceId: number, titles: string[]) => prisma.appointment.create({
        data: { userId, serviceId, status: "confirmed", dueDate: new Date(Date.now() + 864e5), description: "nota", notifications: { create: titles.map((title, index) => ({ title, content: "x", createTime: new Date(Date.now() - 1000 * (10 - index)) })) } }, include: { notifications: { orderBy: { id: "asc" } } }
    });
    const visit = await book(client.id, shop.service, ["Cita confirmada", "Cita cancelada"]);
    appointmentId = visit.id;
    [booked, cancelled] = visit.notifications.map(row => row.id);
    own = (await book(owner.id, foreign.service, ["Cita confirmada"])).notifications[0].id;
    foreignOnly = (await book(stranger.id, foreign.service, ["Cita confirmada"])).notifications[0].id;
});

describe("notification center", () => {
    it("separates own visits from the business and lists only its visible businesses", async () => {
        as(owner);
        const { data } = await list();
        expect(data.notifications.map(row => row.id).sort()).toEqual([booked, cancelled, own].sort());
        expect(data.unread).toEqual({ total: 3, personal: 1, business: 2 });
        expect(data.manages).toBe(true);
        expect(data.businesses).toEqual([{ id: foreign.id, name: "Barbería Norte", business: false, personal: true }, { id: shop.id, name: "Estética Ánfora", business: true, personal: false }]);
        expect(await ids("&scope=personal")).toEqual([own]);
        expect((await ids("&scope=business")).sort()).toEqual([booked, cancelled].sort());
        expect(await ids(`&businessId=${foreign.id}`)).toEqual([own]);
        as(client);
        expect((await list()).data).toMatchObject({ manages: false, unread: { total: 2, personal: 2, business: 0 } });
    });
    it("counts an own visit to an own business once, as personal", async () => {
        const visit = await prisma.appointment.create({ data: { userId: owner.id, serviceId: shop.service, status: "confirmed", dueDate: new Date(), notifications: { create: { title: "Cita confirmada", content: "x" } } }, include: { notifications: true } });
        as(owner);
        expect((await list()).data.unread).toEqual({ total: 4, personal: 2, business: 2 });
        expect(await ids("&scope=business")).not.toContain(visit.notifications[0].id);
        await prisma.notification.deleteMany({ where: { appointmentId: visit.id } });
        await prisma.appointment.delete({ where: { id: visit.id } });
    });
    it("filters by kind and searches without accents, never beyond what the person can see", async () => {
        as(owner);
        expect(await ids("&kind=cancelled")).toEqual([cancelled]);
        expect(await ids("&kind=other")).toEqual([]);
        expect((await ids("&search=oscar%20anfora")).sort()).toEqual([booked, cancelled].sort());
        expect(await ids("&search=oscar%20cancelada")).toEqual([cancelled]);
        expect(await ids("&search=barberia")).toEqual([own]);
        for (const search of ["sara", "%25", "_"]) expect(await ids(`&search=${search}`)).toEqual([]);
        for (const query of ["scope=all", "kind=x", "unread=1", "businessId=0", `search=${"a".repeat(101)}`]) expect((await list(`&${query}`)).status).toBe(400);
    });
    it("keeps read and archive marks per person and leaves the notice and its appointment alone", async () => {
        const before = await prisma.appointment.findUniqueOrThrow({ where: { id: appointmentId }, include: { notifications: true } });
        as(owner);
        expect((await patch({ ids: [booked], read: true })).data).toEqual({ ids: [booked], unread: { total: 2, personal: 1, business: 1 } });
        expect((await list()).data.notifications.find(row => row.id === booked)).toMatchObject({ read: true, archived: false });
        expect(await ids("&unread=true")).not.toContain(booked);
        const first = await prisma.notificationState.findFirstOrThrow({ where: { userId: owner.id, notificationId: booked } });
        await patch({ ids: [booked], read: true });
        expect(await prisma.notificationState.findFirstOrThrow({ where: { userId: owner.id, notificationId: booked } })).toEqual(first);
        expect((await patch({ ids: [cancelled], archived: true })).data.unread.total).toBe(1);
        expect(await ids()).not.toContain(cancelled); expect(await ids("&archived=true")).toEqual([cancelled]);
        // The client shares both notices and none of the owner's marks.
        as(client);
        expect((await list()).data).toMatchObject({ unread: { total: 2 }, notifications: [{ read: false, archived: false }, { read: false, archived: false }] });
        expect(await prisma.appointment.findUniqueOrThrow({ where: { id: appointmentId }, include: { notifications: true } })).toEqual(before);
        as(owner);
        expect((await patch({ ids: [cancelled], archived: false })).data.unread.total).toBe(2);
        expect((await patch({ ids: [booked], read: false })).data.unread.total).toBe(3);
    });
    it("marks everything seen so far, not what arrived later", async () => {
        as(owner);
        const { newestId } = (await list()).data;
        const later = await prisma.notification.create({ data: { title: "Cita reprogramada", content: "x", appointmentId } });
        expect((await patch({ all: true, upToId: newestId, read: true })).data.unread).toEqual({ total: 1, personal: 0, business: 1 });
        expect(await ids("&unread=true")).toEqual([later.id]);
        await prisma.notification.delete({ where: { id: later.id } });
    });
    it("ignores notices the person cannot see and refuses incomplete requests", async () => {
        as(owner);
        expect((await patch({ ids: [foreignOnly], read: true })).status).toBe(404);
        expect((await patch({ ids: [booked, foreignOnly], read: true })).data.ids).toEqual([booked]);
        expect(await prisma.notificationState.count({ where: { notificationId: foreignOnly } })).toBe(0);
        for (const body of [{}, { ids: [] , read: true }, { ids: [booked] }, { ids: ["1"], read: true }, { ids: [booked], read: 1 }, { all: true, read: true }, { all: true, upToId: 5, archived: true }]) expect((await patch(body)).status, JSON.stringify(body)).toBe(400);
        as(null);
        expect((await patch({ ids: [booked], read: true })).status).toBe(401);
    });
});
