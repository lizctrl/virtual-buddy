import type { BookingEmailOutcome } from "@/app/lib/booking-email";
import { calendarTimeZone, defaultDuration } from "@/app/lib/calendar";

import type { AvailabilityEntry, ScheduleMode, VenueSummary } from "@/app/lib/flexible-schedule";

export interface AppointmentSession {
    id: number;
    mode: ScheduleMode;
    capacity: number;
    occupied: number;
    remaining: number;
    startsAt: string;
    endsAt: string;
}

/** false: not saved. true: saved. An email outcome also means saved. */
export type StatusUpdate = boolean | BookingEmailOutcome;

export interface Appointment {
    id: number;
    flexibleSlotId?: number | null;
    session?: AppointmentSession | null;
    group?: { slotId: number; capacity: number | null; participants: Appointment[]; blocked: boolean };
    userId: number;
    user?: { name: string; last_name: string; email?: string; phone?: string };
    serviceId: number;
    service?: { name: string; catalog?: { business: { id: number; name: string; whatsapp?: string | null } } };
    status: string;
    dueDate: string;
    endsAt: string | null;
    venue?: VenueSummary | null;
    description?: string | null;
}

export interface Block {
    id: number;
    startsAt: string;
    endsAt: string;
}

export const dayLength = 86_400_000;
export const compactTime = new Intl.DateTimeFormat("es-CR", {
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: calendarTimeZone
});

export const tones = {
    confirmed: { label: "Confirmada", chip: "bg-[#E7F5EE] text-[#187A64]", frame: "border-[#A9D4C4]", dot: "bg-success-600" },
    pending: { label: "Pendiente", chip: "bg-[#FBEFF2] text-[#B33D56]", frame: "border-[#EBC9D2]", dot: "border-2 border-danger-500 bg-white" },
    cancelled: { label: "Cancelada", chip: "bg-[#F1F6F5] text-neutral-700", frame: "border-neutral-200", dot: "bg-neutral-500" },
    rejected: { label: "Rechazada", chip: "bg-[#F1F6F5] text-neutral-700", frame: "border-neutral-200", dot: "bg-neutral-500" },
    block: { label: "Bloqueo", chip: "bg-[#FFF6E5] text-warning-950", frame: "border-[#E3CDA6]", dot: "bg-warning-500" }
};

export function toneFor(status: string) {
    return Object.hasOwn(tones, status)
        ? tones[status as keyof typeof tones]
        : { ...tones.cancelled, label: status };
}

export function appointmentEnd(appointment: Appointment) {
    const end = appointment.endsAt ?? appointment.session?.endsAt;
    return end ? new Date(end) : new Date(+new Date(appointment.dueDate) + defaultDuration * 60_000);
}

export function appointmentHours(appointment: Appointment) {
    return `${compactTime.format(new Date(appointment.dueDate))} – ${compactTime.format(appointmentEnd(appointment))}`;
}

export function clientName(appointment: Appointment) {
    const user = appointment.user;
    return (user && `${user.name} ${user.last_name}`.trim()) || `Cliente #${appointment.userId}`;
}

export function serviceName(appointment: Appointment) {
    return appointment.service?.name ?? `Servicio #${appointment.serviceId}`;
}


export function businessName(appointment: Appointment) {
    return appointment.service?.catalog?.business.name ?? "Negocio no disponible";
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
        const count = `${group.occupied}${group.capacity === null ? "" : ` / ${group.capacity}`} ${group.occupied === 1 ? "plaza ocupada" : "plazas ocupadas"}`;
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
