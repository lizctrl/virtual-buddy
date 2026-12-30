import type { ApiResult } from "@/app/lib/api/client";
import type { BookingEmailOutcome } from "@/app/lib/booking-email";
import { calendarDate, calendarTimeZone, defaultDuration } from "@/app/lib/calendar";

import { personName } from "@/app/lib/appointment-client";
import { displayMoney } from "@/app/lib/service-pricing";
import { dateFormat, dayPeriod, msg, t } from "@/app/lib/i18n";
import type { AvailabilityEntry, BookingSlot, ScheduleMode, VenueSummary } from "@/app/lib/flexible-schedule";

export interface AppointmentSession {
    id: number;
    mode: ScheduleMode;
    capacity: number;
    occupied: number;
    remaining: number;
    startsAt: string;
    endsAt: string;
}

export type StatusResult = { appointment: { status: string }; email?: BookingEmailOutcome };
/** slot moves the booking to another time; reason is shown to both parties. */
export type AppointmentChange = { slot?: BookingSlot; reason?: string };
export type UpdateStatus = (appointment: Appointment, status: string, change?: AppointmentChange) => Promise<ApiResult<StatusResult>>;

export interface Appointment {
    id: number;
    flexibleSlotId?: number | null;
    session?: AppointmentSession | null;
    group?: { slotId: number; capacity: number | null; participants: Appointment[]; blocked: boolean };
    userId: number | null;
    user?: { name: string; last_name: string; email?: string; phone?: string } | null;
    /** Sin cuenta en Virtual Buddy. */ externalClientId?: number | null;
    externalClient?: { name: string; email?: string | null; phone?: string | null } | null;
    /** Solo en la agenda del negocio. */ origin?: string; bookingSource?: string | null; internalNote?: string | null; createdBy?: { name: string; last_name: string } | null;
    serviceId: number;
    service?: { name: string; catalog?: { business: { id: number; name: string; whatsapp?: string | null } } };
    status: string;
    dueDate: string;
    endsAt: string | null;
    venue?: VenueSummary | null;
    description?: string | null;
    /** Agreed when booking; later changes to the service price never alter it. */
    priceAmount?: string | null;
    currency?: string | null;
}

export interface Block {
    id: number;
    startsAt: string;
    endsAt: string;
    /** Private to the business. */ reason?: string | null;
}

/** Un cliente externo no recibe nada de Virtual Buddy. */
export const noNotices = msg("Este cliente no recibe avisos de Virtual Buddy: cuéntale tú del cambio.");

export const dayLength = 86_400_000;
export const compactTime = dateFormat({
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: calendarTimeZone
});

/** En pantalla las citas se leen en 12 horas, como en Inicio; la API sigue usando HH:mm. */
export const clockTime = dateFormat({ hour: "numeric", minute: "2-digit", hourCycle: "h12", timeZone: calendarTimeZone });
export const hourLabels = () => Array.from({ length: 24 }, (_, hour) => `${hour % 12 || 12} ${dayPeriod(hour)}`);

/** Colores de estado de toda la aplicación (CONSTITUTION.md): verde, amarillo, naranja y rojo. */
export const tones = {
    confirmed: { get label() { return t("Confirmada"); }, chip: "bg-success-100 text-success-700", frame: "border-success-200", dot: "bg-success-600", edge: "border-l-success-600" },
    pending: { get label() { return t("Pendiente"); }, chip: "bg-pending-100 text-pending-900", frame: "border-pending-300", dot: "bg-pending-500", edge: "border-l-pending-500" },
    cancelled: { get label() { return t("Cancelada"); }, chip: "bg-cancelled-100 text-cancelled-900", frame: "border-cancelled-300", dot: "bg-cancelled-500", edge: "border-l-cancelled-500" },
    rejected: { get label() { return t("Rechazada"); }, chip: "bg-cancelled-100 text-cancelled-900", frame: "border-cancelled-300", dot: "bg-cancelled-500", edge: "border-l-cancelled-500" },
    block: { get label() { return t("Bloqueo"); }, chip: "bg-blocked-100 text-blocked-900", frame: "border-blocked-200", dot: "bg-blocked-500", edge: "border-l-blocked-500" }
};

export function toneFor(status: string) {
    return Object.hasOwn(tones, status)
        ? tones[status as keyof typeof tones]
        : { label: status, chip: "bg-neutral-100 text-neutral-700", frame: "border-neutral-200", dot: "bg-neutral-500", edge: "border-l-neutral-500" };
}

/** Una sesión grupal bloqueada se ve roja aunque tenga reservas confirmadas. */
export function eventTone(appointment: Appointment) {
    return appointment.group?.blocked ? tones.block : toneFor(appointment.status);
}

export function appointmentEnd(appointment: Appointment) {
    const end = appointment.endsAt ?? appointment.session?.endsAt;
    return end ? new Date(end) : new Date(+new Date(appointment.dueDate) + defaultDuration * 60_000);
}

export function appointmentHours(appointment: Appointment) {
    return `${clockTime.format(new Date(appointment.dueDate))} – ${clockTime.format(appointmentEnd(appointment))}`;
}

export function clientName(appointment: Appointment) {
    return personName(appointment) || t("Cliente #{id}", { id: appointment.userId });
}

export function serviceName(appointment: Appointment) {
    return appointment.service?.name ?? t("Servicio #{id}", { id: appointment.serviceId });
}


export function businessName(appointment: Appointment) {
    return appointment.service?.catalog?.business.name ?? t("Negocio no disponible");
}


export function occupiedSeats(appointments: Appointment[]) {
    return appointments.filter(row => row.status === "confirmed" || row.status === "pending").length;
}

export function isGroupSession(appointment: Appointment) {
    return appointment.session ? appointment.session.mode === "GROUP" : Boolean(appointment.group);
}

export function groupCapacity(appointment: Appointment) {
    if (!isGroupSession(appointment)) return null;
    if (appointment.session) return appointment.session;
    const capacity = appointment.group!.capacity;
    const occupied = occupiedSeats(appointment.group!.participants);
    return { capacity, occupied, remaining: capacity === null ? null : Math.max(0, capacity - occupied) };
}

export function eventRelatedName(appointment: Appointment, personal: boolean) {
    const group = groupCapacity(appointment);
    if (group) {
        const count = `${group.occupied}${group.capacity === null ? "" : ` / ${group.capacity}`} ${group.occupied === 1 ? t("plaza ocupada") : t("plazas ocupadas")}`;
        return personal ? `${businessName(appointment)} · ${count}` : count;
    }
    return personal ? businessName(appointment) : clientName(appointment);
}

/** Display projection only: real reservations remain separate API records. */
export function calendarEvents(appointments: Appointment[], entries: AvailabilityEntry[], personal = false): Appointment[] {
    if (personal) return appointments;
    const bySlot = new Map<number, Appointment[]>();
    for (const row of appointments) {
        if (!row.flexibleSlotId) continue;
        const rows = bySlot.get(row.flexibleSlotId) ?? [];
        rows.push(row);
        bySlot.set(row.flexibleSlotId, rows);
    }
    const groups = new Map<number, Appointment>();
    for (const entry of entries) {
        if (entry.mode !== "GROUP") continue;
        for (const slot of entry.slots) {
            const participants = bySlot.get(slot.id) ?? [];
            groups.set(slot.id, {
                id: -slot.id, flexibleSlotId: slot.id, userId: 0, serviceId: entry.service.id,
                service: entry.service, dueDate: slot.startsAt, endsAt: slot.endsAt, venue: entry.venue,
                status: "confirmed", session: participants.find(row => row.session?.mode === "GROUP")?.session,
                group: { slotId: slot.id, capacity: entry.capacity, participants, blocked: slot.blocked }
            });
        }
    }
    // Metadata identifies historical groups even with a single or cancelled reservation.
    // Only legacy responses without metadata may use multiple active reservations as evidence.
    for (const [slotId, participants] of bySlot) {
        const session = participants.find(row => row.session)?.session;
        if ((session ? session.mode === "GROUP" : occupiedSeats(participants) > 1) && !groups.has(slotId)) groups.set(slotId, {
            ...participants[0], session, id: -slotId,
            group: { slotId, capacity: session?.capacity ?? null, participants, blocked: false }
        });
    }
    return [...appointments.filter(row => !row.flexibleSlotId || !groups.has(row.flexibleSlotId)), ...groups.values()]
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.id - b.id);
}

/** How soon an appointment is, by Costa Rica days. Empty once it has ended. */
export function timeUntil(start: Date, end: Date, now: Date) {
    if (now >= end) return "";
    if (now >= start) return t("En curso");
    const days = Math.round((Date.parse(calendarDate(start)) - Date.parse(calendarDate(now))) / 86_400_000);
    if (days > 1) return t("En {days} días", { days });
    if (days === 1) return t("Mañana");
    const minutes = Math.ceil((+start - +now) / 60_000);
    const hours = Math.floor(minutes / 60), rest = minutes % 60;
    if (!hours) return minutes === 1 ? t("Hoy, en 1 minuto") : t("Hoy, en {minutes} minutos", { minutes });
    return rest ? t("Hoy, en {hours} h {rest} min", { hours, rest }) : hours === 1 ? t("Hoy, en 1 hora") : t("Hoy, en {hours} horas", { hours });
}

/** The agreed price, or an empty text when the booking never stored one. */
export function agreedPrice({ priceAmount, currency }: Appointment) {
    if (priceAmount == null || !currency) return "";
    return Number(priceAmount) === 0 ? t("Gratis") : displayMoney(priceAmount, currency);
}
