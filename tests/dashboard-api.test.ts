import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import * as image from "@/app/api/v1/business/[businessId]/image/[kind]/route";
import * as businessById from "@/app/api/v1/business/[businessId]/route";
import * as directory from "@/app/api/v1/directory/route";
import * as preferences from "@/app/api/v1/owner/dashboard/route";
import * as overview from "@/app/api/v1/owner/overview/route";
import { getCurrentUser } from "@/app/lib/auth";
import { imageKinds } from "@/app/lib/business-image";
import { calendarDate, dayKey, parseDay } from "@/app/lib/calendar";
import { defaultDashboard } from "@/app/lib/dashboard-layout";
import { prisma } from "@/app/lib/db";
import type { User } from "@/app/types/types";
import { authorizeFixtureBusiness } from "./helpers/commercial-fixtures";

vi.mock("@/app/lib/auth", async original => ({ ...await original<object>(), getCurrentUser: vi.fn() }));
const signIn = (user: User | null) => vi.mocked(getCurrentUser).mockResolvedValue(user);
let owner: User, other: User, mine: number, theirs: number;

beforeEach(async () => {
    const make = async (label: string) => {
        const user = await prisma.user.create({ data: { name: label, last_name: "QA", email: `dash-${label}-${randomUUID().slice(0, 8)}@test`, phone: "1", password: "unused", state: true } }) as unknown as User;
        const business = await prisma.business.create({ data: { name: `Dash ${label}`, description: "QA", ownerId: user.id } });
        await authorizeFixtureBusiness(user.id, business.id);
        return [user, business.id] as const;
    };
    [[owner, mine], [other, theirs]] = await Promise.all([make("owner"), make("other")]);
    signIn(owner);
});

const picture = (size = 40, start = [0x89, 0x50, 0x4e, 0x47, 13, 10, 0x1a, 10]) => { const data = new Uint8Array(size); data.set(start); return data; };
const at = (id: number, kind: string) => ({ params: Promise.resolve({ businessId: String(id), kind }) });
const url = (id: number, kind: string, version = "") => `http://test/api/v1/business/${id}/image/${kind}${version && `?v=${version}`}`;
const put = (id: number, kind: string, body = picture()) => image.PUT(new NextRequest(url(id, kind), { method: "PUT", headers: { "Content-Type": "image/png" }, body }), at(id, kind));
const get = (id: number, kind: string, version?: string) => image.GET(new NextRequest(url(id, kind, version)), at(id, kind));
const remove = (id: number, kind: string) => image.DELETE(new NextRequest(url(id, kind), { method: "DELETE" }), at(id, kind));

it("keeps the logo public, the banner private, and refuses another owner", async () => {
    const saved = await put(mine, "logo");
    expect(saved.status).toBe(200);
    const { version } = (await saved.json()).data;
    expect((await put(mine, "banner")).status).toBe(200);
    for (const kind of ["logo", "banner"]) { expect((await put(theirs, kind)).status).toBe(404); expect((await remove(theirs, kind)).status).toBe(404); }

    signIn(null);
    expect((await put(mine, "logo")).status).toBe(401); expect((await remove(mine, "logo")).status).toBe(401);
    const shown = await get(mine, "logo", version);
    expect(shown.status).toBe(200); expect(shown.headers.get("content-type")).toBe("image/png"); expect(shown.headers.get("x-content-type-options")).toBe("nosniff");
    expect(shown.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(new Uint8Array(await shown.arrayBuffer())).toEqual(picture());
    expect((await get(mine, "logo", "old")).headers.get("cache-control")).toBe("private, no-cache");
    expect((await get(mine, "banner")).status).toBe(401);
    signIn(other);
    expect((await get(mine, "banner")).status).toBe(404);
    signIn(owner);
    expect((await get(mine, "banner")).headers.get("cache-control")).toContain("private");

    // Public answers name the logo and nothing about the banner.
    const detail = await (await businessById.GET(new NextRequest("http://test/b"), { params: Promise.resolve({ businessId: String(mine) }) })).text();
    const list = await (await directory.GET(new NextRequest("http://test/directory?limit=100"))).text();
    expect(detail).toContain(version);
    for (const text of [detail, list]) expect(text).not.toContain("banner");

    // An inactive business stops showing its logo.
    await prisma.business.update({ where: { id: mine }, data: { state: false } });
    signIn(null);
    expect((await get(mine, "logo", version)).status).toBe(401);
});

it("checks what the file is and how much it weighs, and really erases it", async () => {
    expect((await put(mine, "logo", picture(60, [60, 115, 118, 103]))).status).toBe(400);
    expect((await put(mine, "logo", new Uint8Array())).status).toBe(400);
    expect((await put(mine, "logo", picture(imageKinds.logo.stored + 1))).status).toBe(413);
    expect((await put(mine, "avatar")).status).toBe(404);
    expect(await prisma.businessImage.count({ where: { businessId: mine } })).toBe(0);

    await put(mine, "banner");
    await prisma.business.update({ where: { id: mine }, data: { bannerStyle: "image", bannerX: 10 } });
    expect((await remove(mine, "banner")).status).toBe(200);
    expect(await prisma.business.findUnique({ where: { id: mine } })).toMatchObject({ bannerVersion: null, bannerStyle: null, bannerX: null });
    const row = await prisma.businessImage.findFirstOrThrow({ where: { businessId: mine, kind: "banner" } });
    expect([row.state, row.data.length]).toEqual([false, 0]);
    expect((await get(mine, "banner")).status).toBe(404);
    expect((await put(mine, "banner")).status).toBe(200);
    expect((await get(mine, "banner")).status).toBe(200);
});

it("saves one design per person and business", async () => {
    const call = (id: number, body?: unknown) => {
        const request = new NextRequest(`http://test/api/v1/owner/dashboard?businessId=${id}`, body ? { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {});
        return body ? preferences.PUT(request) : preferences.GET(request);
    };
    const settings = { ...defaultDashboard(), accent: "morado", layout: "compact" };
    expect((await (await call(mine)).json()).data.settings).toEqual(defaultDashboard());
    expect((await call(mine, settings)).status).toBe(200);
    expect((await call(mine, settings)).status).toBe(200);
    expect((await (await call(mine)).json()).data.settings).toEqual(settings);
    expect((await call(theirs)).status).toBe(404); expect((await call(theirs, settings)).status).toBe(404);
    expect((await call(mine, { ...settings, accent: "javascript:" })).status).toBe(400);
    expect(await prisma.dashboardPreference.count({ where: { businessId: { in: [mine, theirs] } } })).toBe(1);

    // Another person cannot read it, and their own business keeps the original design.
    signIn(other);
    expect((await call(mine)).status).toBe(404);
    expect((await (await call(theirs)).json()).data.settings).toEqual(defaultDashboard());
    signIn(null);
    expect((await call(mine)).status).toBe(401);
});

it("reports pending, blocked and unscheduled work of this business only", async () => {
    const service = async (businessId: number, name: string) => {
        const catalog = await prisma.catalog.create({ data: { name: "QA", businessId } });
        return prisma.service.create({ data: { name, catalogId: catalog.id, durationMinutes: 60 } });
    };
    const [cut, foreign] = await Promise.all([service(mine, "Corte"), service(theirs, "Ajeno")]);
    const now = Date.now();
    const later = (hours: number) => new Date(now + 5 * 864e5 + hours * 36e5);
    const book = (serviceId: number, status: string, hours: number) => prisma.appointment.create({ data: { userId: other.id, serviceId, status, dueDate: later(hours), endsAt: later(hours + 1) } });
    await Promise.all([book(cut.id, "pending", 0), book(cut.id, "confirmed", 3), book(cut.id, "cancelled", 0), book(foreign.id, "pending", 0)]);
    // Ends exactly when the second one starts: it does not overlap it.
    await prisma.scheduleBlock.create({ data: { businessId: mine, startsAt: later(0.5), endsAt: later(3) } });
    const today = calendarDate(new Date());
    const answer = await overview.GET(new NextRequest(`http://test/o?businessId=${mine}&from=${today}&to=${dayKey(new Date(+parseDay(today)! + 864e5))}`));
    const { data } = await answer.json();
    expect(data.counts.pending).toBe(1);
    expect(data.attention).toEqual({ withoutHours: { total: 1, names: ["Corte"] }, blocked: 1 });
    expect(data.previous).toMatchObject({ today: 0, clients: 0 });
});
