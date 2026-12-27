import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/app/lib/db";
import { authorizeFixtureBusiness } from "./helpers/commercial-fixtures";
import { getCurrentUser } from "@/app/lib/auth";
import type { User } from "@/app/types/types";
import { toTimeOfDay } from "@/app/lib/api/times";
import { acceptedLegal } from "./helpers/legal";
import * as register from "@/app/api/v1/auth/register/route";
import * as login from "@/app/api/v1/auth/login/route";
import * as services from "@/app/api/v1/service/route";
import * as serviceDetail from "@/app/api/v1/service/[serviceId]/route";
import * as hours from "@/app/api/v1/workingHours/route";
import * as hourDetail from "@/app/api/v1/workingHours/[workingHoursId]/route";
import * as dated from "@/app/api/v1/availability/route";
import * as datedDetail from "@/app/api/v1/availability/[availabilityId]/route";
import * as notifications from "@/app/api/v1/notification/route";
import { proxy } from "@/proxy";

vi.mock("@/app/lib/auth", async original => ({ ...await original<object>(), getCurrentUser: vi.fn() }));
const request = (path: string, method = "GET", body?: unknown) => new NextRequest("http://test" + path, {
    method, ...(body !== undefined && { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } })
});
const signIn = (user: User | null) => vi.mocked(getCurrentUser).mockResolvedValue(user);
// Unique per run: this file does not truncate, so fixed emails collide on a rerun.
const run = randomUUID().slice(0, 8);
let owner: User, other: User;
let serviceId: number, hiddenId: number, hoursId: number, datedId: number;

beforeAll(async () => {
    const makeUser = (suffix: string) => prisma.user.create({
        data: { email: "security-" + suffix + "-" + run + "@test", name: "Security", last_name: suffix, phone: "1", state: true, password: "unused" },
        select: { id: true, email: true, name: true, last_name: true, phone: true, state: true }
    });
    [owner, other] = await Promise.all([makeUser("owner"), makeUser("other")]);
    for (const active of [true, false]) {
        const business = await prisma.business.create({
            data: { name: "Security fixture", description: "Synthetic", ownerId: owner.id, state: active }
        });
        await authorizeFixtureBusiness(owner.id, business.id);
        const catalog = await prisma.catalog.create({ data: { name: "Security", businessId: business.id, state: active } });
        const service = await prisma.service.create({ data: { name: "Security service", catalogId: catalog.id } });
        if (active) serviceId = service.id;
        else hiddenId = service.id;
    }
    hoursId = (await prisma.workingHours.create({
        data: { serviceId, weekDay: "Monday", startTime: toTimeOfDay("09:00")!, endTime: toTimeOfDay("10:00")! }
    })).id;
    datedId = (await prisma.availability.create({
        data: { serviceId, date: new Date("2030-01-01"), status: "available",
            startTime: toTimeOfDay("09:00")!, endTime: toTimeOfDay("10:00")! }
    })).id;
});

describe("production security regressions", () => {
    it("rejects malformed authentication before database and bcrypt operations", async () => {
        for (const body of [null, [], {}, { email: 3, password: null }, { email: "x@test", password: {} }]) {
            expect((await register.POST(request("/register", "POST", body))).status).toBe(400);
            expect((await login.POST(request("/login", "POST", body))).status).toBe(400);
        }
        const invalid = new NextRequest("http://test/register", { method: "POST", body: "{" });
        expect((await register.POST(invalid)).status).toBe(400);
    });

    it("preserves the duplicate-email contract under concurrent registration", async () => {
        const body = { ...acceptedLegal, email: "security-duplicate-" + run + "@test", password: "password123", name: "N", last_name: "L", phone: "1" };
        const responses = await Promise.all([1, 2].map(() => register.POST(request("/register", "POST", body))));
        expect(responses.map(response => response.status).sort()).toEqual([201, 400]);
        const rejected = responses.find(response => response.status === 400)!;
        expect((await rejected.json()).message).toContain("correo");
    });

    it("publishes only active services under active catalogs, businesses and owners", async () => {
        signIn(null);
        const ids = [serviceId, hiddenId].sort((a, b) => a - b);
        const response = await services.GET(request(`/service?state=true&catalog=true&idFrom=${ids[0]}&idTo=${ids[1]}`));
        const list = (await response.json()).data.catalogs;
        expect(list.some((row: { id: number }) => row.id === serviceId)).toBe(true);
        expect(list.some((row: { id: number }) => row.id === hiddenId)).toBe(false);
        const archived = await services.GET(request("/service?state=false"));
        expect((await archived.json()).data.catalogs).toEqual([]);
        signIn(other);
        expect((await serviceDetail.GET(request("/service"), { params: Promise.resolve({ serviceId: String(hiddenId) }) })).status).toBe(404);
    });

    it("scopes schedule collection and detail reads to their owner", async () => {
        signIn(null);
        expect((await hours.GET(request("/hours?serviceId=" + serviceId))).status).toBe(401);
        expect((await dated.GET(request("/dated?serviceId=" + serviceId))).status).toBe(401);
        signIn(other);
        expect((await hourDetail.GET(request("/hours"), { params: Promise.resolve({ workingHoursId: String(hoursId) }) })).status).toBe(404);
        expect((await datedDetail.GET(request("/dated"), { params: Promise.resolve({ availabilityId: String(datedId) }) })).status).toBe(404);
        const list = await dated.GET(request("/dated?serviceId=" + serviceId));
        expect((await list.json()).data.availabilities).toEqual([]);
        signIn(owner);
        expect((await hourDetail.GET(request("/hours"), { params: Promise.resolve({ workingHoursId: String(hoursId) }) })).status).toBe(200);
        expect((await dated.GET(request("/dated?serviceId=" + serviceId + "&dateFrom=invalid"))).status).toBe(400);
        expect((await datedDetail.GET(request("/dated"), { params: Promise.resolve({ availabilityId: String(datedId) }) })).status).toBe(200);
    });

    it("rejects internal service expansions from anonymous or unrelated accounts", async () => {
        signIn(null);
        expect((await services.GET(request("/service?availability=true"))).status).toBe(401);
        signIn(other);
        const response = await services.GET(request("/service?workingHours=true&state=true"));
        expect((await response.json()).data.catalogs.some((row: { id: number }) => row.id === serviceId)).toBe(false);
        const detail = await serviceDetail.GET(request("/service?availability=true"), { params: Promise.resolve({ serviceId: String(serviceId) }) });
        expect(detail.status).toBe(404);
    });

    it("rejects sorting by a nonexistent notification column", async () => {
        signIn(owner);
        expect((await notifications.GET(request("/notification?sortBy=state"))).status).toBe(400);
    });

    it("rejects cross-origin writes and replaces incoming request IDs", () => {
        expect(proxy(new NextRequest("http://test/api/v1/auth/login", {
            method: "POST", headers: { origin: "https://other.example" }
        })).status).toBe(403);
        const response = proxy(new NextRequest("http://test/api/v1/auth/login", {
            method: "POST", headers: { origin: "http://test", "x-request-id": "untrusted" }
        }));
        expect(response.headers.get("x-request-id")).not.toBe("untrusted");
        expect(response.headers.get("cache-control")).toBe("private, no-store");
        expect(proxy(new NextRequest("http://test/api/v1/service/1/slots")).status).toBe(200);
    });
});
