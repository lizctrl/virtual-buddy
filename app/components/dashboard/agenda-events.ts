import { calendarTimeZone, defaultDuration } from "@/app/lib/calendar";

import type { AvailabilityEntry, VenueSummary } from "@/app/lib/flexible-schedule";

export interface Appointment {
    id: number;
    flexibleSlotId?: number | null;
    group?: { slotId: number; capacity: number | null; participants: Appointment[]; blocked: boolean };
    userId: number;
    user?: { name: string; last_name: string; email?: string; phone?: string };
    serviceId: number;
    service?: { name: string; catalog?: { business: { id: number; name: string } } };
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
    confirmed: { label: "Confirmada", chip: "bg-indigo-100 text-indigo-900", dot: "bg-indigo-500" },
    pending: { label: "Pendiente", chip: "bg-rose-100 text-rose-900", dot: "bg-rose-500" },
    cancelled: { label: "Cancelada", chip: "bg-slate-100 text-slate-700", dot: "bg-slate-500" },
    rejected: { label: "Rechazada", chip: "bg-slate-100 text-slate-700", dot: "bg-slate-500" },
    block: { label: "Bloqueo", chip: "bg-amber-100 text-amber-950", dot: "bg-amber-500" }
};

export function toneFor(status: string) {
    return Object.hasOwn(tones, status)
        ? tones[status as keyof typeof tones]
        : { ...tones.cancelled, label: status };
}

export function appointmentEnd(appointment: Appointment) {
    return appointment.endsAt ? new Date(appointment.endsAt) : new Date(+new Date(appointment.dueDate) + defaultDuration * 60_000);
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

export function eventRelatedName(appointment: Appointment, personal: boolean) {
    if (appointment.group) {
        const occupied = occupiedSeats(appointment.group.participants);
        return `${occupied}${appointment.group.capacity === null ? "" : ` / ${appointment.group.capacity}`} ${occupied === 1 ? "plaza ocupada" : "plazas ocupadas"}`;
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
                status: "confirmed", group: { slotId: slot.id, capacity: entry.capacity, participants, blocked: slot.blocked }
            });
        }
    }
    // Historical groups can outlive a withdrawn service/configuration. Never guess capacity.
    for (const [slotId, participants] of bySlot) {
        if (occupiedSeats(participants) > 1 && !groups.has(slotId)) groups.set(slotId, {
            ...participants[0], id: -slotId, group: { slotId, capacity: null, participants, blocked: false }
        });
    }
    return [...appointments.filter(row => !row.flexibleSlotId || !groups.has(row.flexibleSlotId)), ...groups.values()]
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.id - b.id);
}
