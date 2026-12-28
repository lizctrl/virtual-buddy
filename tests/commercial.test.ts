import * as pricedService from "@/app/api/v1/service/[serviceId]/route";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/app/lib/db";
import { adminCommerceOverview, applyCommerceAction, commerceBusinessWhere, requireCommercialBusiness, requireSuperAdmin } from "@/app/lib/commerce";
import type { AdminCommerceOverview } from "@/app/lib/commerce-types";
import { authorizeFixtureBusiness, grantFixtureSuperAdmin } from "./helpers/commercial-fixtures";
import { getCurrentUser } from "@/app/lib/auth";
import * as account from "@/app/api/v1/commerce/route";
import * as administration from "@/app/api/v1/admin/commerce/route";
import * as ownerOverview from "@/app/api/v1/owner/overview/route";
import { calendarDate, calendarInstant, dayKey, parseDay } from "@/app/lib/calendar";
import { lockCalendar } from "@/app/lib/booking";
import * as appointments from "@/app/api/v1/appointment/route";
import * as appointmentDetail from "@/app/api/v1/appointment/[appointmentId]/route";

vi.mock("@/app/lib/auth", async original => ({ ...await original<object>(), getCurrentUser: vi.fn() }));
const request = (method = "GET", body?: unknown, query = "") => new NextRequest("http://test/api/v1/commerce" + query, {
    method, ...(body !== undefined && { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } })
});
const getAccount = (req: NextRequest): Promise<Response> => Reflect.apply(account.GET, undefined, [req]);
async function signIn(id: number | null) {
    vi.mocked(getCurrentUser).mockResolvedValue(id === null ? null : await prisma.user.findUniqueOrThrow({
        where: { id }, select: { id: true, name: true, last_name: true, email: true, phone: true, state: true }
    }));
}

const run = randomUUID();
let admin: number, owner: number, other: number;
const makeUser = async (name: string) => (await prisma.user.create({ data: {
    name, last_name: "Commerce QA", email: `commerce-${name}-${run}@test`, password: "unused", phone: "1", state: true
} })).id;

beforeAll(async () => {
    [admin, owner, other] = await Promise.all([makeUser("admin"), makeUser("owner"), makeUser("other")]);
    await grantFixtureSuperAdmin(admin);
});

async function activationFixture(currency = "CRC", amount = "100.00", intervalMonths = 1) {
    const request = await prisma.ownerActivationRequest.create({ data: {
        userId: owner, name: `Commerce ${randomUUID()}`, description: "Synthetic activation"
    } });
    const plan = await prisma.plan.create({ data: { name: "Synthetic paid plan", amount, currency, intervalMonths } });
    const paymentBody = { action: "payment" as const, requestId: request.id, amount, currency,
        method: "SINPE", reference: randomUUID(), paidAt: "2026-01-01T00:00:00Z", idempotencyKey: randomUUID() };
    const payment = await applyCommerceAction(admin, paymentBody) as { id: number };
    const start = new Date("2026-12-01T06:00:00Z");
    const end = new Date(start); end.setUTCMonth(end.getUTCMonth() + intervalMonths);
    const activate = { action: "activate" as const, requestId: request.id, paymentId: payment.id, planId: plan.id,
        periodStart: start.toISOString(), periodEnd: end.toISOString() };
    return { request, plan, payment, paymentBody, activate };
}

describe("commercial privilege and tenant boundaries", () => {
    it("requires a session for commercial routes and rejects non-admin HTTP mutations", async () => {
        await signIn(null);
        expect((await getAccount(request())).status).toBe(401);
        expect((await account.POST(request("POST", { name: "QA", description: "QA" }))).status).toBe(401);
        expect((await administration.GET(request())).status).toBe(401);
        await signIn(owner);
        expect((await administration.GET(request())).status).toBe(403);
        expect((await administration.POST(request("POST", { action: "plan", name: "Bad", amount: "1", currency: "CRC", intervalMonths: 1 }))).status).toBe(403);
    });

    it("creates requests for the session only and lists no other account's requests", async () => {
        await signIn(owner);
        const name = "Self request " + randomUUID();
        const payload = { name, description: "QA", userId: other, status: "APPROVED", businessId: 2147483647, role: "SUPER_ADMIN" };
        const replies = await Promise.all([account.POST(request("POST", payload)), account.POST(request("POST", payload))]);
        expect(replies.map(row => row.status)).toEqual([200, 200]);
        const rows = await Promise.all(replies.map(row => row.json()));
        expect(rows[0].data).toMatchObject({ userId: owner, status: "PENDING", businessId: null });
        expect(rows[0].data.id).toBe(rows[1].data.id);
        await prisma.ownerActivationRequest.create({ data: { userId: other, name: "Private request", description: "QA" } });
        const response = await getAccount(request("GET", undefined, `?userId=${other}`));
        const data = (await response.json()).data;
        expect(data.requests.length).toBeGreaterThan(0);
        expect(data.requests.every((row: { userId: number }) => row.userId === owner)).toBe(true);
        expect(data.capabilities.superAdmin).toBe(false);
        expect(await prisma.business.findMany({ where: { name } })).toEqual([]);
    });

    it("reads super admin grants from the database and revokes stale sessions immediately", async () => {
        await expect(requireSuperAdmin(owner)).rejects.toMatchObject({ status: 403 });
        const grant = await grantFixtureSuperAdmin(other);
        await expect(requireSuperAdmin(other)).resolves.toBeUndefined();
        await prisma.platformRoleGrant.update({ where: { id: grant.id }, data: { state: false, revokedAt: new Date() } });
        await expect(requireSuperAdmin(other)).rejects.toMatchObject({ status: 403 });
        await prisma.platformRoleGrant.update({ where: { id: grant.id }, data: { state: true, revokedAt: null } });
        await prisma.user.update({ where: { id: other }, data: { state: false } });
        await expect(requireSuperAdmin(other)).rejects.toMatchObject({ status: 403 });
        await prisma.user.update({ where: { id: other }, data: { state: true } });
        await prisma.platformRoleGrant.update({ where: { id: grant.id }, data: { state: false } });
    });

    it("rejects every privileged mutation for a client without creating rows", async () => {
        const before = await prisma.plan.count();
        await expect(applyCommerceAction(owner, { action: "plan", name: "Injected", amount: "1", currency: "CRC", intervalMonths: 1 }))
            .rejects.toMatchObject({ status: 403 });
        expect(await prisma.plan.count()).toBe(before);
    });

    it("requires a specific business grant and preserves isolation across the same owner's businesses", async () => {
        const a = await prisma.business.create({ data: { name: "Authorized", description: "QA", ownerId: owner } });
        const b = await prisma.business.create({ data: { name: "Not authorized", description: "QA", ownerId: owner } });
        await authorizeFixtureBusiness(owner, a.id);
        await expect(requireCommercialBusiness(owner, a.id)).resolves.toMatchObject({ id: a.id });
        await expect(requireCommercialBusiness(owner, b.id)).rejects.toMatchObject({ status: 403 });
        await expect(requireCommercialBusiness(other, a.id)).rejects.toMatchObject({ status: 403 });
        await prisma.ownerAuthorization.update({ where: { userId_businessId: { userId: owner, businessId: a.id } }, data: { revokedAt: new Date() } });
        await expect(requireCommercialBusiness(owner, a.id)).rejects.toMatchObject({ status: 403 });
    });

    it("does not publish new unapproved businesses and scopes explicit pilot access to its owner", async () => {
        const business = await prisma.business.create({ data: { name: "New pending business", description: "QA", ownerId: owner } });
        expect(business.pilotAccess).toBe(false);
        await expect(requireCommercialBusiness(owner, business.id)).rejects.toMatchObject({ status: 403 });
        await prisma.business.update({ where: { id: business.id }, data: { pilotAccess: true } });
        await expect(requireCommercialBusiness(owner, business.id)).resolves.toMatchObject({ id: business.id });
        await expect(requireCommercialBusiness(other, business.id)).rejects.toMatchObject({ status: 403 });
        await applyCommerceAction(admin, { action: "revokeOwner", businessId: business.id, reason: "End pilot access" });
        await expect(requireCommercialBusiness(owner, business.id)).rejects.toMatchObject({ status: 403 });
    });

    it("uses an exclusive expiry boundary without deleting the business", async () => {
        const business = await prisma.business.create({ data: { name: "Expiry", description: "QA", ownerId: owner } });
        await authorizeFixtureBusiness(owner, business.id);
        const boundary = new Date("2030-01-01T06:00:00Z");
        await prisma.subscription.update({ where: { businessId: business.id }, data: { periodEnd: boundary } });
        const visible = (now: Date) => prisma.business.findFirst({ where: { id: business.id, AND: [commerceBusinessWhere(now)] } });
        expect(await visible(new Date(+boundary - 1))).not.toBeNull();
        expect(await visible(boundary)).toBeNull();
        expect(await visible(new Date(+boundary + 1))).toBeNull();
        expect(await prisma.business.findUnique({ where: { id: business.id } })).not.toBeNull();
    });
});

describe("manual payments and atomic activation", () => {
    it("rejects a stale booking after subscription suspension wins the shared calendar lock", async () => {
        const business = await prisma.business.create({ data: { name: "Suspension race", description: "QA", ownerId: owner } });
        await authorizeFixtureBusiness(owner, business.id);
        const catalog = await prisma.catalog.create({ data: { name: "Race", businessId: business.id } });
        const service = await prisma.service.create({ data: { name: "Race", catalogId: catalog.id } });
        const venue = await prisma.venue.create({ data: { name: "Race", businessId: business.id } });
        const dated = await prisma.flexibleAvailability.create({ data: { serviceId: service.id, venueId: venue.id,
            date: new Date("2035-04-10T00:00:00Z"), mode: "EXACT", hours: [], capacity: 1, durationMinutes: 30,
            slots: { create: { startsAt: new Date("2035-04-10T15:00:00Z"), endsAt: new Date("2035-04-10T15:30:00Z") } }
        }, include: { slots: true } });
        await signIn(owner);
        let release!: () => void, acquired!: () => void;
        const gate = new Promise<void>(resolve => { release = resolve; });
        const ready = new Promise<void>(resolve => { acquired = resolve; });
        const suspension = prisma.$transaction(async db => {
            await lockCalendar(db, business.id);
            await db.subscription.update({ where: { businessId: business.id }, data: { status: "SUSPENDED" } });
            acquired();
            await gate;
        }, { timeout: 15000 });
        await ready;
        const booking = appointments.POST(request("POST", { serviceId: service.id, slotId: dated.slots[0].id,
            dueDate: dated.slots[0].startsAt.toISOString() }));
        let waiting = false;
        try {
            for (let attempt = 0; attempt < 100; attempt++) {
                const rows = await prisma.$queryRaw<{ count: number }[]>`SELECT count(*)::int AS count FROM pg_locks WHERE locktype='advisory' AND classid=67202 AND objid=${owner}::oid AND granted=false`;
                if (rows[0].count > 0) { waiting = true; break; }
                await new Promise(resolve => setTimeout(resolve, 10));
            }
        } finally {
            release();
            await suspension;
        }
        expect(waiting, "booking must reach the contested PostgreSQL lock").toBe(true);
        expect([403, 404]).toContain((await booking).status);
        expect(await prisma.appointment.count({ where: { serviceId: service.id } })).toBe(0);
    });

    it("allows cancellation after expiry but forbids rescheduling and rejects revoked owners", async () => {
        const business = await prisma.business.create({ data: { name: "Expired operations", description: "QA", ownerId: owner } });
        await authorizeFixtureBusiness(owner, business.id);
        const catalog = await prisma.catalog.create({ data: { name: "Expiry", businessId: business.id } });
        const service = await prisma.service.create({ data: { name: "Expiry", catalogId: catalog.id } });
        const appointment = await prisma.appointment.create({ data: { userId: other, serviceId: service.id, status: "confirmed", dueDate: new Date("2035-05-01T15:00:00Z") } });
        await prisma.subscription.update({ where: { businessId: business.id }, data: { periodEnd: new Date("2020-02-01T00:00:00Z") } });
        await prisma.subscription.update({ where: { businessId: business.id }, data: { status: "SUSPENDED" } });
        await expect(applyCommerceAction(admin, { action: "resume", businessId: business.id, reason: "Expired period" })).rejects.toMatchObject({ status: 409 });
        await signIn(owner);
        const context = { params: Promise.resolve({ appointmentId: String(appointment.id) }) };
        expect((await appointmentDetail.PUT(request("PUT", { dueDate: "2035-05-01T16:00:00Z" }), context)).status).toBe(403);
        expect((await appointmentDetail.PUT(request("PUT", { status: "cancelled" }), context)).status).toBe(200);
        await prisma.ownerAuthorization.update({ where: { userId_businessId: { userId: owner, businessId: business.id } }, data: { state: false, revokedAt: new Date() } });
        expect([403, 404]).toContain((await appointmentDetail.DELETE(request("DELETE"), context)).status);
    });

    it("records exactly one payment under concurrent identical submissions", async () => {
        const fixture = await activationFixture();
        const results = await Promise.all(Array.from({ length: 5 }, () => applyCommerceAction(admin, fixture.paymentBody))) as { id: number }[];
        expect(new Set(results.map(row => row.id))).toEqual(new Set([fixture.payment.id]));
        expect(await prisma.manualPayment.count({ where: { idempotencyKey: fixture.paymentBody.idempotencyKey } })).toBe(1);
        expect(await prisma.commercialAudit.count({ where: { action: "payment", targetId: fixture.payment.id } })).toBe(1);
        await expect(applyCommerceAction(admin, { ...fixture.paymentBody, amount: "99.99" })).rejects.toMatchObject({ status: 409 });
    });

    it("does not activate an unverified payment and leaves the request untouched", async () => {
        const fixture = await activationFixture();
        await expect(applyCommerceAction(admin, fixture.activate)).rejects.toMatchObject({ status: 409 });
        expect(await prisma.ownerActivationRequest.findUnique({ where: { id: fixture.request.id } })).toMatchObject({ status: "PENDING", businessId: null });
        expect(await prisma.manualPayment.findUnique({ where: { id: fixture.payment.id } })).toMatchObject({ appliedAt: null });
    });

    it("concurrent activation applies payment once and creates one business, authorization and subscription", async () => {
        const fixture = await activationFixture();
        await applyCommerceAction(admin, { action: "verifyPayment", paymentId: fixture.payment.id });
        const results = await Promise.allSettled([applyCommerceAction(admin, fixture.activate), applyCommerceAction(admin, fixture.activate)]);
        expect(results.filter(result => result.status === "fulfilled")).toHaveLength(1);
        expect(results.filter(result => result.status === "rejected").map(result => (result as PromiseRejectedResult).reason.status)).toEqual([409]);
        const request = await prisma.ownerActivationRequest.findUniqueOrThrow({ where: { id: fixture.request.id } });
        expect(request).toMatchObject({ status: "APPROVED", reviewedBy: admin });
        expect(await prisma.business.count({ where: { id: request.businessId! } })).toBe(1);
        expect(await prisma.ownerAuthorization.count({ where: { businessId: request.businessId!, userId: owner, state: true } })).toBe(1);
        expect(await prisma.subscription.count({ where: { businessId: request.businessId!, status: "ACTIVE" } })).toBe(1);
        expect((await prisma.manualPayment.findUniqueOrThrow({ where: { id: fixture.payment.id } })).appliedAt).not.toBeNull();
        expect(await prisma.commercialAudit.count({ where: { action: "activate", targetId: request.businessId! } })).toBe(1);
    });

    it("does not reuse payment for another request or accept a mismatched currency", async () => {
        const fixture = await activationFixture();
        await applyCommerceAction(admin, { action: "verifyPayment", paymentId: fixture.payment.id });
        const foreign = await prisma.ownerActivationRequest.create({ data: { userId: other, name: "Foreign request", description: "QA" } });
        await expect(applyCommerceAction(admin, { ...fixture.activate, requestId: foreign.id })).rejects.toMatchObject({ status: 409 });
        const usd = await prisma.plan.create({ data: { name: "USD", amount: "100", currency: "USD", intervalMonths: 1 } });
        await expect(applyCommerceAction(admin, { ...fixture.activate, planId: usd.id })).rejects.toMatchObject({ status: 409 });
        expect((await prisma.ownerActivationRequest.findUniqueOrThrow({ where: { id: fixture.request.id } })).businessId).toBeNull();
        expect((await prisma.manualPayment.findUniqueOrThrow({ where: { id: fixture.payment.id } })).appliedAt).toBeNull();
    });

    it("rolls back business, request, grant and subscription if the final payment update fails", async () => {
        const fixture = await activationFixture();
        await applyCommerceAction(admin, { action: "verifyPayment", paymentId: fixture.payment.id });
        // This suite runs only in a new disposable database. A narrowly scoped CHECK
        // injects a database failure after the preceding activation writes.
        await prisma.$executeRawUnsafe(`ALTER TABLE manual_payments ADD CONSTRAINT qa_commerce_rollback CHECK (id <> ${fixture.payment.id} OR "appliedAt" IS NULL)`);
        try {
            await expect(applyCommerceAction(admin, fixture.activate)).rejects.toBeDefined();
            expect(await prisma.ownerActivationRequest.findUnique({ where: { id: fixture.request.id } })).toMatchObject({ status: "PENDING", businessId: null });
            expect(await prisma.business.count({ where: { name: fixture.request.name } })).toBe(0);
            expect((await prisma.manualPayment.findUniqueOrThrow({ where: { id: fixture.payment.id } })).appliedAt).toBeNull();
        } finally {
            await prisma.$executeRawUnsafe("ALTER TABLE manual_payments DROP CONSTRAINT qa_commerce_rollback");
        }
    });

    it("suspends or revokes access without deleting history", async () => {
        const business = await prisma.business.create({ data: { name: "Suspend", description: "QA", ownerId: owner } });
        await authorizeFixtureBusiness(owner, business.id);
        const catalog = await prisma.catalog.create({ data: { name: "QA", businessId: business.id } });
        const service = await prisma.service.create({ data: { name: "QA", catalogId: catalog.id } });
        const appointment = await prisma.appointment.create({ data: { userId: other, serviceId: service.id, status: "confirmed", dueDate: new Date("2030-01-01T15:00:00Z") } });
        await applyCommerceAction(admin, { action: "suspend", businessId: business.id, reason: "Synthetic QA" });
        await expect(requireCommercialBusiness(owner, business.id)).rejects.toMatchObject({ status: 403 });
        expect(await prisma.appointment.findUnique({ where: { id: appointment.id } })).toMatchObject({ status: "confirmed", state: true });
        const before = await prisma.subscription.findUniqueOrThrow({ where: { businessId: business.id } });
        const payments = await prisma.manualPayment.count({ where: { businessId: business.id } });
        await applyCommerceAction(admin, { action: "resume", businessId: business.id, reason: "Resume paid current period" });
        await expect(requireCommercialBusiness(owner, business.id)).resolves.toMatchObject({ id: business.id });
        const resumed = await prisma.subscription.findUniqueOrThrow({ where: { businessId: business.id } });
        expect(+resumed.periodEnd).toBe(+before.periodEnd);
        expect(+resumed.periodStart).toBe(+before.periodStart);
        expect(resumed.amount.eq(before.amount)).toBe(true);
        expect(await prisma.manualPayment.count({ where: { businessId: business.id } })).toBe(payments);
        await applyCommerceAction(admin, { action: "suspend", businessId: business.id, reason: "Pause before revocation" });
        await applyCommerceAction(admin, { action: "revokeOwner", businessId: business.id, reason: "Synthetic revocation" });
        expect(await prisma.ownerAuthorization.findUnique({ where: { userId_businessId: { userId: owner, businessId: business.id } } })).toMatchObject({ state: false });
        await expect(applyCommerceAction(admin, { action: "resume", businessId: business.id, reason: "Revoked owner" })).rejects.toMatchObject({ status: 409 });
    });
});

describe("commercial metrics", () => {
    it("counts all owner appointments beyond the display limit, isolates tenants and uses Costa Rica day boundaries", async () => {
        const business = await prisma.business.create({ data: { name: "Owner metrics", description: "QA", ownerId: owner } });
        await authorizeFixtureBusiness(owner, business.id);
        const catalog = await prisma.catalog.create({ data: { name: "Metrics", businessId: business.id } });
        const service = await prisma.service.create({ data: { name: "Metrics", catalogId: catalog.id } });
        const start = calendarInstant("2030-06-01", "00:00");
        const end = calendarInstant("2030-06-02", "00:00");
        await prisma.appointment.createMany({ data: Array.from({ length: 101 }, (_, index) => ({
            userId: other, serviceId: service.id, status: "confirmed", dueDate: new Date(+start + 3600000),
            createdAt: new Date(+start + 3600000), origin: index < 2 ? "CLIENT_SELF_SERVICE" : index === 2 ? "OWNER_MANUAL" : "LEGACY_UNKNOWN"
        })) });
        await prisma.appointment.createMany({ data: [new Date(+start - 1), end].map(dueDate => ({
            userId: other, serviceId: service.id, status: "confirmed", dueDate, createdAt: dueDate
        })) });
        await signIn(owner);
        const req = request("GET", undefined, `?businessId=${business.id}&from=2030-06-01&to=2030-06-02`);
        const response = await ownerOverview.GET(req);
        expect(response.status).toBe(200);
        const data = (await response.json()).data;
        expect(data.counts.reservations).toBe(101);
        expect(data.counts.clients).toBe(1);
        expect(data.appointments).toHaveLength(5);
        expect(data.automation).toEqual({ autonomous: 2, measured: 3, unknown: 98, percentage: 66.7 });
        expect(data.period.timezone).toBe("America/Costa_Rica");
        expect(data.metrics.revenue).toHaveProperty("today");
        expect(data.metrics.revenue).toHaveProperty("month");
        await signIn(other);
        expect((await ownerOverview.GET(req)).status).toBe(404);
    });

    it("includes a verified recent payment in the UTC cash trend and excludes its exact upper bound", async () => {
        const now = new Date("2026-12-15T20:00:00Z");
        const before = await adminCommerceOverview(new URLSearchParams(), now) as AdminCommerceOverview;
        const total = (data: AdminCommerceOverview) => Number(data.cashTrend.find(row => row.month === "2026-12" && row.currency === "USD")?.collected ?? 0);
        await prisma.manualPayment.createMany({ data: [new Date(+now - 60000), now].map(paidAt => ({
            amount: "17.25", currency: "USD", method: "QA-TREND", reference: randomUUID(), status: "VERIFIED",
            idempotencyKey: randomUUID(), paidAt, recordedBy: admin
        })) });
        const after = await adminCommerceOverview(new URLSearchParams(), now) as AdminCommerceOverview;
        expect(total(after) - total(before)).toBeCloseTo(17.25, 2);
    });

    it("separates currencies, normalizes recurring amounts and excludes pending and upper-bound payments", async () => {
        const params = new URLSearchParams({ from: "2025-03-01", to: "2025-03-02" });
        const before = await adminCommerceOverview(params) as AdminCommerceOverview;
        for (const [currency, amount, intervalMonths] of [["CRC", "1000.00", 1], ["USD", "1200.00", 12]] as const) {
            const business = await prisma.business.create({ data: { name: "Metric " + currency, description: "QA", ownerId: owner } });
            await prisma.ownerAuthorization.create({ data: { userId: owner, businessId: business.id, grantedBy: admin } });
            const plan = await prisma.plan.create({ data: { name: "Metric", amount, currency, intervalMonths } });
            await prisma.subscription.create({ data: { businessId: business.id, planId: plan.id, amount, currency, intervalMonths,
                periodStart: new Date("2026-01-01T00:00:00Z"), periodEnd: new Date("2099-01-01T00:00:00Z") } });
            for (const [status, paidAt] of [["VERIFIED", "2025-03-01T00:00:00Z"], ["PENDING", "2025-03-01T12:00:00Z"], ["VERIFIED", "2025-03-02T00:00:00Z"]]) {
                await prisma.manualPayment.create({ data: { businessId: business.id, amount: "20.50", currency, method: "QA",
                    reference: randomUUID(), idempotencyKey: randomUUID(), paidAt: new Date(paidAt), status, recordedBy: admin } });
            }
        }
        const after = await adminCommerceOverview(params) as AdminCommerceOverview;
        const value = (data: AdminCommerceOverview, currency: string, key: "mrr" | "arr" | "collected") =>
            Number(data.recurring.find(row => row.currency === currency)?.[key] ?? 0);
        expect(value(after, "CRC", "mrr") - value(before, "CRC", "mrr")).toBe(1000);
        expect(value(after, "USD", "mrr") - value(before, "USD", "mrr")).toBe(100);
        expect(value(after, "CRC", "arr") - value(before, "CRC", "arr")).toBe(12000);
        expect(value(after, "USD", "arr") - value(before, "USD", "arr")).toBe(1200);
        expect(value(after, "CRC", "collected") - value(before, "CRC", "collected")).toBeCloseTo(20.50, 2);
        expect(value(after, "USD", "collected") - value(before, "USD", "collected")).toBeCloseTo(20.50, 2);
        await expect(adminCommerceOverview(new URLSearchParams({ from: "2026-02-30" }))).rejects.toMatchObject({ status: 400 });
        await expect(adminCommerceOverview(new URLSearchParams({ from: "2026-03-01", to: "2026-02-01" }))).rejects.toMatchObject({ status: 400 });
    });
});

describe('owner client and estimated income periods',()=>{
 it('counts unique active clients, separates currencies, excludes cancellations and exposes missing historical prices',async()=>{
  vi.useFakeTimers({toFake:['Date']}); vi.setSystemTime(new Date('2026-12-15T18:00:00Z'));
  try {
   const business=await prisma.business.create({data:{name:'Period metrics',description:'QA',ownerId:owner}});
   await authorizeFixtureBusiness(owner,business.id);
   const catalog=await prisma.catalog.create({data:{name:'Prices',businessId:business.id}});
   const service=await prisma.service.create({data:{name:'Historical prices',catalogId:catalog.id,priceAmount:'999',currency:'USD'}});
   const users=await Promise.all(['metric-a','metric-b','metric-c','metric-d','metric-e'].map(makeUser));
   const rows=[
    {userId:users[0],status:'confirmed',dueDate:calendarInstant('2026-12-15','00:00'),priceAmount:'100',currency:'CRC'},
    {userId:users[0],status:'confirmed',dueDate:calendarInstant('2026-12-15','01:00'),priceAmount:'5.50',currency:'USD'},
    {userId:users[0],status:'confirmed',dueDate:calendarInstant('2026-12-15','02:00'),priceAmount:'0',currency:'JPY'},
    {userId:users[0],status:'confirmed',dueDate:calendarInstant('2026-12-15','03:00'),priceAmount:null,currency:null},
    {userId:users[1],status:'pending',dueDate:calendarInstant('2026-12-15','04:00'),priceAmount:'900',currency:'CRC'},
    {userId:users[2],status:'cancelled',dueDate:calendarInstant('2026-12-15','05:00'),priceAmount:'999',currency:'CRC'},
    {userId:users[3],status:'confirmed',dueDate:calendarInstant('2026-12-14','00:00'),priceAmount:'7',currency:'USD'},
    {userId:users[4],status:'confirmed',dueDate:calendarInstant('2026-12-01','00:00'),priceAmount:'25',currency:'CRC'},
    {userId:users[2],status:'confirmed',dueDate:calendarInstant('2027-01-01','00:00'),priceAmount:'9999',currency:'CRC'}
   ];
   await prisma.appointment.createMany({data:rows.map(row=>({...row,serviceId:service.id}))});
   await signIn(owner);
   const query=request('GET',undefined,'?businessId='+business.id);
   const response=await ownerOverview.GET(query); expect(response.status).toBe(200);
   const {metrics,nextDay,todayAppointments}= (await response.json()).data;
   // Cancelled bookings never appear; the next day may be weeks away.
   expect(todayAppointments).toHaveLength(5);
   expect(nextDay).toMatchObject({date:'2027-01-01',total:1,appointments:[{service:'Historical prices',status:'confirmed'}]});
   expect(metrics.clients).toEqual({today:2,week:3,month:4});
   expect(metrics.revenue.today).toEqual({totals:[{currency:'CRC',amount:'100'},{currency:'JPY',amount:'0'},{currency:'USD',amount:'5.5'}],bookings:4,missingPrices:1});
   expect(metrics.revenue.month.totals).toEqual([{currency:'CRC',amount:'125'},{currency:'JPY',amount:'0'},{currency:'USD',amount:'12.5'}]);
   await signIn(other); expect((await ownerOverview.GET(query)).status).toBe(404);
  } finally {vi.useRealTimers();}
 });
 it('takes price from the locked service, rejects invalid edits and preserves the booking quote after a tariff change',async()=>{
  const business=await prisma.business.create({data:{name:'Price snapshot',description:'QA',ownerId:owner}});
  await authorizeFixtureBusiness(owner,business.id);
  const catalog=await prisma.catalog.create({data:{name:'Prices',businessId:business.id}});
  const service=await prisma.service.create({data:{name:'Quoted service',catalogId:catalog.id,priceAmount:'15000',currency:'CRC'}});
  const venue=await prisma.venue.create({data:{name:'QA',businessId:business.id}});
  const day = dayKey(new Date(+parseDay(calendarDate(new Date()))! + 47 * 86400000));
  const dated=await prisma.flexibleAvailability.create({data:{serviceId:service.id,venueId:venue.id,date:new Date(day+'T00:00:00Z'),mode:'EXACT',hours:[],capacity:1,durationMinutes:30,slots:{create:{startsAt:calendarInstant(day,'11:00'),endsAt:calendarInstant(day,'11:30')}}},include:{slots:true}});
  await signIn(other);
  const booked=await appointments.POST(request('POST',{serviceId:service.id,slotId:dated.slots[0].id,dueDate:dated.slots[0].startsAt.toISOString(),priceAmount:'0',currency:'USD'}));
  expect(booked.status).toBe(201); const appointment=(await booked.json()).data.appointment;
  expect(appointment.priceAmount).toBe('15000'); expect(appointment.currency).toBe('CRC');
  const context={params:Promise.resolve({serviceId:String(service.id)})};
  expect((await pricedService.PUT(request('PUT',{durationMinutes:30,priceAmount:'10',currency:'USD'}),context)).status).toBe(404);
  await signIn(owner);
  expect((await pricedService.PUT(request('PUT',{durationMinutes:30,priceAmount:'-1',currency:'USD'}),context)).status).toBe(400);
  expect((await pricedService.PUT(request('PUT',{durationMinutes:30,priceAmount:'10.001',currency:'USD'}),context)).status).toBe(400);
  expect((await pricedService.PUT(request('PUT',{durationMinutes:30,priceAmount:'20.25',currency:'USD'}),context)).status).toBe(200);
  const stored=await prisma.appointment.findUniqueOrThrow({where:{id:appointment.id}});
  expect(stored.priceAmount?.toString()).toBe('15000'); expect(stored.currency).toBe('CRC');
  const agreed={priceAmount:'15000',currency:'CRC'};
  const detailContext={params:Promise.resolve({appointmentId:String(appointment.id)})};
  const listed=await appointments.GET(request('GET',undefined,`?ownerId=${owner}&businessId=${business.id}&business=true&state=true`));
  expect((await listed.json()).data.appointments).toEqual([expect.objectContaining({id:appointment.id,...agreed})]);
  expect((await (await appointmentDetail.GET(request('GET'),detailContext)).json()).data.appointment).toMatchObject(agreed);
  await signIn(other);
  const mine=await appointments.GET(request('GET',undefined,`?mine=true&business=true&state=true&idFrom=${appointment.id}&idTo=${appointment.id}`));
  expect((await mine.json()).data.appointments).toEqual([expect.objectContaining({id:appointment.id,...agreed})]);
 });
});
