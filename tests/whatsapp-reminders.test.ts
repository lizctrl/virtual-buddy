import { randomUUID } from "node:crypto";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as preference from "@/app/api/v1/reminders/route";
import * as sender from "@/app/api/v1/reminders/send/route";
import { sendAppointmentReminders } from "@/app/lib/appointment-reminders";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import { reminderMonthlyLimit } from "@/app/lib/reminder-rules";
import { authorizeFixtureBusiness } from "./helpers/commercial-fixtures";

vi.mock("@/app/lib/auth", async original => ({ ...await original<object>(), getCurrentUser: vi.fn() }));

const hour = 3_600_000;
const api = vi.fn();
const accepted = () => Response.json({ messages: [{ id: "wamid.QA" }] });
const refused = (code: number, status = 400) => Response.json({ error: { code, message: "QA" } }, { status });
let serviceId: number, businessId: number;

const makeUser = (phone = "8888-0000") => prisma.user.create({
    data: { name: "Ana\nMaría", last_name: "QA", email: `reminder-${randomUUID()}@test`, password: "unused", phone, state: true }
});
async function person(phone?: string) {
    const user = await makeUser(phone);
    await prisma.whatsappConsent.create({ data: { userId: user.id, phone: "50688880000", version: "QA" } });
    return user;
}
/** Booked two days before by default, twenty hours ahead. */
const book = (userId: number, data: { hours?: number; bookedHoursBefore?: number; status?: string } = {}) => {
    const dueDate = new Date(Date.now() + (data.hours ?? 20) * hour);
    return prisma.appointment.create({ data: { userId, serviceId, status: data.status ?? "confirmed", dueDate,
        createdAt: new Date(+dueDate - (data.bookedHoursBefore ?? 48) * hour) } });
};
const saved = (appointmentId: number) => prisma.appointmentReminder.findMany({ where: { appointmentId } });
const switchOn = () => { vi.stubEnv("WHATSAPP_REMINDERS", "on"); vi.stubEnv("WHATSAPP_TOKEN", "qa-token"); vi.stubEnv("WHATSAPP_PHONE_NUMBER_ID", "123"); };

beforeAll(async () => {
    const owner = await makeUser();
    businessId = (await prisma.business.create({ data: { name: "Estudio QA", description: "QA", ownerId: owner.id } })).id;
    await authorizeFixtureBusiness(owner.id, businessId);
    const catalog = await prisma.catalog.create({ data: { name: "QA", businessId } });
    serviceId = (await prisma.service.create({ data: { name: "Corte", catalogId: catalog.id } })).id;
});
beforeEach(async () => {
    // Every message goes to this double: the suite never reaches WhatsApp.
    api.mockReset().mockImplementation(async () => accepted());
    vi.stubGlobal("fetch", api);
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await prisma.appointment.updateMany({ where: { serviceId }, data: { state: false } });
    await prisma.appointmentReminder.deleteMany({ where: { appointment: { serviceId } } });
    switchOn();
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("sending", () => {
    it("sends nothing while any part of the configuration is missing", async () => {
        const appointment = await book((await person()).id);
        for (const name of ["WHATSAPP_REMINDERS", "WHATSAPP_TOKEN", "WHATSAPP_PHONE_NUMBER_ID"]) {
            switchOn(); vi.stubEnv(name, "");
            expect(await sendAppointmentReminders()).toMatchObject({ enabled: false, sent: 0 });
        }
        expect(api).not.toHaveBeenCalled(); expect(await saved(appointment.id)).toEqual([]);
    });

    it("sends one template per appointment, even when two runs overlap", async () => {
        const appointment = await book((await person()).id);
        const runs = await Promise.all([sendAppointmentReminders(), sendAppointmentReminders()]);
        expect(runs[0].sent + runs[1].sent).toBe(1);
        expect((await sendAppointmentReminders()).sent).toBe(0);
        expect(api).toHaveBeenCalledTimes(1);
        const [url, init] = api.mock.calls[0];
        expect(url).toBe("https://graph.facebook.com/v27.0/123/messages");
        const body = JSON.parse(init.body);
        expect(body).toMatchObject({ to: "+50688880000", type: "template", template: { name: "recordatorio_cita", language: { code: "es" } } });
        const values = body.template.components[0].parameters.map((item: { text: string }) => item.text);
        expect(values.slice(0, 3)).toEqual(["Ana María", "Corte", "Estudio QA"]); expect(values[3]).toMatch(/de .*:\d\d/);
        expect(await saved(appointment.id)).toMatchObject([{ status: "SENT", messageId: "wamid.QA", attempts: 1 }]);
    });

    it("skips who did not accept, changed number, cancelled, booked late or is out of the window", async () => {
        const yes = await person(), never = await makeUser(), moved = await person("7777-0000"), off = await person();
        await prisma.whatsappConsent.updateMany({ where: { userId: off.id }, data: { state: false, revokedAt: new Date() } });
        await Promise.all([book(never.id), book(moved.id), book(off.id), book(yes.id, { status: "cancelled" }), book(yes.id, { status: "pending" }),
            book(yes.id, { bookedHoursBefore: 21 }), book(yes.id, { hours: 0.5 }), book(yes.id, { hours: 25 }), book(yes.id, { hours: -2 })]);
        expect(await sendAppointmentReminders()).toMatchObject({ sent: 0, failed: 0 }); expect(api).not.toHaveBeenCalled();
    });

    it("reminds again at the new time when the appointment moves", async () => {
        const appointment = await book((await person()).id);
        await sendAppointmentReminders();
        await prisma.appointment.update({ where: { id: appointment.id }, data: { dueDate: new Date(Date.now() + 22 * hour) } });
        expect((await sendAppointmentReminders()).sent).toBe(1); expect(await saved(appointment.id)).toHaveLength(2);
    });

    it("tries a temporary failure up to three times and never repeats an unclear or final one", async () => {
        const appointment = await book((await person()).id);
        api.mockImplementation(async () => refused(131016, 500));
        for (let run = 0; run < 5; run++) await sendAppointmentReminders();
        expect(api).toHaveBeenCalledTimes(3); expect(await saved(appointment.id)).toMatchObject([{ status: "RETRY", attempts: 3, errorCode: "131016" }]);
        for (const answer of [async () => refused(131026), async () => { throw new Error("timeout"); }]) {
            const next = await book((await person()).id);
            api.mockReset().mockImplementation(answer);
            await sendAppointmentReminders(); await sendAppointmentReminders();
            expect(api).toHaveBeenCalledTimes(1); expect(await saved(next.id)).toMatchObject([{ status: "FAILED" }]);
        }
    });

    it("stops the run when the account or the template is the problem, and recovers later", async () => {
        await book((await person()).id); await book((await person()).id, { hours: 21 });
        api.mockImplementation(async () => refused(190, 401));
        expect(await sendAppointmentReminders()).toMatchObject({ sent: 0, failed: 1, stopped: true }); expect(api).toHaveBeenCalledTimes(1);
        expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toMatch(/8888|qa-token|Ana/);
        api.mockImplementation(async () => accepted());
        expect((await sendAppointmentReminders()).sent).toBe(2);
    });

    it("stops at the monthly limit of the business", async () => {
        const user = await person(), old = await book(user.id, { hours: -1 });
        await prisma.appointmentReminder.createMany({ data: Array.from({ length: reminderMonthlyLimit - 1 }, (_, index) => ({
            appointmentId: old.id, dueDate: new Date(index), status: "SENT" })) });
        await book(user.id); await book(user.id, { hours: 21 });
        expect(await sendAppointmentReminders()).toMatchObject({ sent: 1, overLimit: 1 });
    });

    it("leaves out a business without an active plan", async () => {
        await book((await person()).id);
        await prisma.business.update({ where: { id: businessId }, data: { state: false } });
        try { expect((await sendAppointmentReminders()).sent).toBe(0); }
        finally { await prisma.business.update({ where: { id: businessId }, data: { state: true } }); }
    });

    it("only answers the scheduler that knows the secret", async () => {
        const call = (authorization?: string) => sender.GET(new Request("http://test/api/v1/reminders/send", { headers: authorization ? { authorization } : {} }));
        vi.stubEnv("CRON_SECRET", ""); expect((await call("Bearer ")).status).toBe(401);
        vi.stubEnv("CRON_SECRET", "qa-secret");
        expect((await call()).status).toBe(401); expect((await call("Bearer other")).status).toBe(401); expect(api).not.toHaveBeenCalled();
        const response = await call("Bearer qa-secret");
        expect(response.status).toBe(200); expect((await response.json()).data).toEqual({ enabled: true, sent: 0, failed: 0, overLimit: 0, stopped: false });
    });
});

describe("preference", () => {
    const put = async (active: unknown) => {
        const response = await preference.PUT(new Request("http://test/api/v1/reminders", { method: "PUT", body: JSON.stringify({ active }), headers: { "Content-Type": "application/json" } }));
        return { status: response.status, data: (await response.json()).data };
    };
    const signIn = (user: object | null) => vi.mocked(getCurrentUser).mockResolvedValue(user as never);

    it("keeps one open acceptance, records when it ends and asks again for a new number", async () => {
        const user = await makeUser(); signIn(user);
        const rows = () => prisma.whatsappConsent.findMany({ where: { userId: user.id }, orderBy: { id: "asc" } });
        await Promise.all([put(true), put(true)]);
        expect(await rows()).toMatchObject([{ phone: "50688880000", state: true, revokedAt: null }]);
        expect((await put(true)).data).toEqual({ available: true, active: true, phone: "+506 8888 0000" });
        await prisma.user.update({ where: { id: user.id }, data: { phone: "7000 0000" } });
        expect((await (await preference.GET()).json()).data).toMatchObject({ active: false });
        await put(true); await put(false);
        const all = await rows();
        expect(all.map(row => [row.phone, row.state])).toEqual([["50688880000", false], ["50670000000", false]]);
        expect(all.every(row => row.revokedAt)).toBe(true);
    });

    it("needs a session, a valid phone and the feature on, but always lets people leave", async () => {
        signIn(null); expect((await put(true)).status).toBe(401);
        const user = await makeUser("1"); signIn(user);
        expect((await put(true)).status).toBe(400); expect((await put("yes")).status).toBe(400);
        await prisma.user.update({ where: { id: user.id }, data: { phone: "88880000" } });
        await put(true); vi.stubEnv("WHATSAPP_REMINDERS", "");
        expect((await put(true)).status).toBe(409);
        expect(await put(false)).toMatchObject({ status: 200, data: { available: false, active: false } });
    });
});
