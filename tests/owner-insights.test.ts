import { randomUUID } from "node:crypto";
import { beforeAll, expect, it, vi } from "vitest";
import * as route from "@/app/api/v1/owner/insights/route";
import { getCurrentUser } from "@/app/lib/auth";
import { calendarInstant } from "@/app/lib/calendar";
import { prisma } from "@/app/lib/db";
import type { OwnerInsights } from "@/app/lib/owner-insights-types";
import { authorizeFixtureBusiness } from "./helpers/commercial-fixtures";

vi.mock("@/app/lib/auth", async original => ({ ...await original<object>(), getCurrentUser: vi.fn() }));
const run = randomUUID();
const makeUser = (name: string) => prisma.user.create({
    data: { name, last_name: "QA", email: `insights-${name}-${run}@test`, password: "unused", phone: "1", state: true }
});
const signIn = (user: object | null) => vi.mocked(getCurrentUser).mockResolvedValue(user as never);
const get = (query: string) => route.GET(new Request(`http://test/api/v1/owner/insights?${query}`) as never);

let owner: Awaited<ReturnType<typeof makeUser>>, other: typeof owner, businessId: number, cut: number, color: number;
const people: Record<string, number> = {};

beforeAll(async () => {
    [owner, other] = await Promise.all([makeUser("owner"), makeUser("other")]);
    for (const name of ["away", "older", "back", "recent", "cancelled", "banned"]) people[name] = (await makeUser(name)).id;
    businessId = (await prisma.business.create({ data: { name: "Insights", description: "QA", ownerId: owner.id } })).id;
    await authorizeFixtureBusiness(owner.id, businessId);
    const catalogId = (await prisma.catalog.create({ data: { name: "QA", businessId } })).id;
    const venueId = (await prisma.venue.create({ data: { name: "QA", businessId } })).id;
    [cut, color] = (await Promise.all(["Cut", "Color"].map(name =>
        prisma.service.create({ data: { name, catalogId, durationMinutes: 60 } })))).map(row => row.id);
    const time = (hour: number) => new Date(Date.UTC(1970, 0, 1, hour));
    // Both services share Wednesday 9:00–12:00; color alone goes on until 14:00.
    await prisma.workingHours.createMany({ data: [[cut, 12], [color, 14]].map(([serviceId, end]) => ({
        serviceId, venueId, weekDay: "Wednesday", startTime: time(9), endTime: time(end) })) });
    await prisma.moderation.create({ data: { userId: people.banned, businessId, status: "banned", reason: "QA" } });
    const row = (userId: number, date: string, status = "confirmed", serviceId = cut, priceAmount: string | null = null, currency: string | null = null) =>
        ({ userId, serviceId, status, priceAmount, currency, dueDate: calendarInstant(date, "10:00"), endsAt: calendarInstant(date, "11:00") });
    await prisma.appointment.createMany({ data: [
        row(people.away, "2026-10-01", "confirmed", color), row(people.away, "2026-08-01"), row(people.older, "2026-07-01"),
        row(people.back, "2026-07-02"), row(people.back, "2026-12-16", "confirmed", cut, "5000", "CRC"),
        row(people.recent, "2026-12-01", "confirmed", color, "20000", "CRC"), row(people.recent, "2026-12-02", "confirmed", cut, "9000", "CRC"),
        row(people.recent, "2026-12-03", "confirmed", cut, "30", "USD"), row(people.cancelled, "2026-07-03", "cancelled"),
        row(people.cancelled, "2026-12-04", "cancelled", cut, "99999", "CRC"), row(people.banned, "2026-07-04"), row(owner.id, "2026-07-05"),
        row(people.recent, "2026-11-20", "rejected"), row(people.recent, "2026-11-21")
    ] });
});

it("answers with the figures of the owned business only", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    // Tuesday noon in Costa Rica.
    vi.setSystemTime(new Date("2026-12-15T18:00:00Z"));
    try {
        signIn(owner);
        const response = await get(`businessId=${businessId}&from=2026-12-01&to=2027-01-01`);
        expect(response.status).toBe(200);
        const data = (await response.json()).data as OwnerInsights;

        // Wednesday offers 9–14 between both services, minus the 10:00 appointment.
        expect(data.freeTime).toHaveLength(7);
        expect(data.freeTime[0].date).toBe("2026-12-15");
        expect(data.freeTime.filter(day => day.minutes)).toEqual([{ date: "2026-12-16", minutes: 240 }]);

        expect(data.awayClients.total).toBe(2);
        expect(data.awayClients.rows.map(row => [row.id, row.service])).toEqual([[`account-${people.away}`, "Color"], [`account-${people.older}`, "Cut"]]);

        expect(data.cancellations).toEqual({ total: 5, cancelled: 1, percentage: 20, previousDays: 31,
            previous: { total: 2, cancelled: 1, percentage: 50 } });

        expect(data.services).toEqual([
            { currency: "CRC", total: 2, rows: [{ id: color, name: "Color", bookings: 1, amount: "20000" }, { id: cut, name: "Cut", bookings: 2, amount: "14000" }] },
            { currency: "USD", total: 1, rows: [{ id: cut, name: "Cut", bookings: 1, amount: "30" }] }
        ]);
    } finally { vi.useRealTimers(); }
});

it("hides another owner's business and rejects bad ranges", async () => {
    signIn(null); expect((await get(`businessId=${businessId}`)).status).toBe(401);
    signIn(other); expect((await get(`businessId=${businessId}`)).status).toBe(404);
    signIn(owner);
    expect((await get(`businessId=${businessId}&from=2026-02-01&to=2026-01-01`)).status).toBe(400);
    expect((await get("businessId=0")).status).toBe(400);
});
