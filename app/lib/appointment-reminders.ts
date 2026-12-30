import type { Prisma } from "@prisma/client";
import { calendarDate, calendarInstant, calendarTimeZone } from "./calendar";
import { commerceBusinessWhere } from "./commerce";
import { prisma } from "./db";
import { reminderHours, reminderMonthlyLimit } from "./reminder-rules";
import { whatsappDigits } from "./whatsapp";
import { sendWhatsappTemplate, whatsappRemindersEnabled } from "./whatsapp-message";

const hour = 3_600_000;
const maxAttempts = 3;
/** Leaves room to answer before the scheduler's own limit of 60 seconds. */
const runBudget = 45_000;

const when = new Intl.DateTimeFormat("es-CR", {
    weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: calendarTimeZone
});

export type ReminderRun = { enabled: boolean; sent: number; failed: number; overLimit: number; stopped: boolean };

function pendingWhere(now: Date) {
    return {
        state: true, status: "confirmed",
        // Too close to the time, a reminder no longer helps.
        dueDate: { gt: new Date(+now + hour), lte: new Date(+now + reminderHours * hour) },
        user: { state: true, whatsappConsents: { some: { state: true } } },
        service: { catalog: { business: { state: true, AND: [commerceBusinessWhere(now)] } } }
    } satisfies Prisma.AppointmentWhereInput;
}

const details = {
    id: true, createdAt: true, dueDate: true, reminders: { select: { dueDate: true, status: true, attempts: true } },
    user: { select: { name: true, phone: true, whatsappConsents: { where: { state: true }, select: { phone: true } } } },
    service: { select: { name: true, catalog: { select: { business: { select: { id: true, name: true } } } } } }
} satisfies Prisma.AppointmentSelect;
type Candidate = Prisma.AppointmentGetPayload<{ select: typeof details }>;

/** The person accepted messages for one number. After changing it, they have to accept again. */
function agreedPhone({ user }: Candidate) {
    // `pendingWhere` ya exige una cuenta: un cliente externo no recibe recordatorios.
    const phone = user && whatsappDigits(user.phone);
    return phone && user.whatsappConsents.some(consent => consent.phone === phone) ? phone : null;
}

function due(row: Candidate) {
    // Whoever books with less than a day left has just seen the time.
    if (+row.dueDate - +row.createdAt < reminderHours * hour || !agreedPhone(row)) return false;
    const previous = row.reminders.find(item => +item.dueDate === +row.dueDate);
    return !previous || (previous.status === "RETRY" && previous.attempts < maxAttempts);
}

/** Only one run gets to send each reminder, even if two overlap. */
async function claim({ id, dueDate }: Candidate) {
    const key = { appointmentId: id, dueDate };
    const created = await prisma.appointmentReminder.createMany({ data: [{ ...key, status: "SENDING" }], skipDuplicates: true });
    if (created.count) return true;
    const retried = await prisma.appointmentReminder.updateMany({
        where: { ...key, status: "RETRY", attempts: { lt: maxAttempts } }, data: { status: "SENDING", attempts: { increment: 1 } }
    });
    return retried.count > 0;
}

export async function sendAppointmentReminders(): Promise<ReminderRun> {
    const run: ReminderRun = { enabled: whatsappRemindersEnabled(), sent: 0, failed: 0, overLimit: 0, stopped: false };
    if (!run.enabled) return run;

    const now = new Date();
    const started = performance.now();
    const rows = (await prisma.appointment.findMany({
        where: pendingWhere(now), orderBy: [{ dueDate: "asc" }, { id: "asc" }], select: details
    })).filter(due);

    const month = { gte: calendarInstant(calendarDate(now).slice(0, 7) + "-01", "00:00") };
    const used = new Map<number, number>();
    for (const row of rows) {
        if (performance.now() - started > runBudget) { run.stopped = true; break; }
        const business = row.service.catalog.business;
        if (!used.has(business.id)) used.set(business.id, await prisma.appointmentReminder.count({
            where: { createdAt: month, status: { in: ["SENT", "SENDING"] }, appointment: { service: { catalog: { businessId: business.id } } } }
        }));
        if (used.get(business.id)! >= reminderMonthlyLimit) { run.overLimit++; continue; }
        if (!await claim(row)) continue;

        const where = { appointmentId_dueDate: { appointmentId: row.id, dueDate: row.dueDate } };
        // It may have been cancelled or moved, or the person may have turned reminders off, since the list was read.
        const current = await prisma.appointment.findFirst({ where: { ...pendingWhere(now), id: row.id, dueDate: row.dueDate }, select: details });
        const phone = current && agreedPhone(current);
        if (!current || !phone) {
            await prisma.appointmentReminder.update({ where, data: { status: "FAILED", errorCode: "no-longer-due" } });
            continue;
        }
        const outcome = await sendWhatsappTemplate(phone, [
            current.user!.name, current.service.name, current.service.catalog.business.name, when.format(current.dueDate)
        ]);
        if (outcome.result === "accepted") {
            await prisma.appointmentReminder.update({ where, data: { status: "SENT", messageId: outcome.messageId, errorCode: null } });
            used.set(business.id, used.get(business.id)! + 1);
            run.sent++;
            continue;
        }
        run.failed++;
        // Never the phone number or the text: only what helps to find the problem.
        console.error("WhatsApp reminder not sent", { appointmentId: row.id, result: outcome.result, code: outcome.code });
        const again = outcome.result === "retry" || outcome.result === "blocked";
        await prisma.appointmentReminder.update({ where, data: { status: again ? "RETRY" : "FAILED", errorCode: outcome.code } });
        if (outcome.result === "blocked") { run.stopped = true; break; }
    }
    if (run.overLimit) console.warn("WhatsApp reminders over the monthly limit", { overLimit: run.overLimit });
    return run;
}
