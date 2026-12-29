import { calendarDate, calendarInstant, parseDay, weekDays } from "@/app/lib/calendar";
import { isManaged, type AvailabilityEntry, type Hours, type Venue } from "@/app/lib/flexible-schedule";
import type { Block } from "./agenda-events";
import { paintHours } from "./WeeklyHoursGrid";

type Row = { startTime: string; endTime: string; venueId: number | null; service: { id: number } };
export interface Openings {
    venues: Venue[];
    entries: AvailabilityEntry[];
    weekly: (Row & { weekDay: string; managed?: boolean })[];
    dated: (Row & { date: string; status: string; replacesWeekly?: boolean })[];
}

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

/** Las horas en que el negocio atiende ese día, sin los bloqueos. Solo orienta: los turnos libres los decide la API. */
export function attentionHours(day: string, { venues, entries, weekly, dated }: Openings, blocks: Block[], today = calendarDate(new Date())): Hours[] {
    // El horario guardado hoy no dice cómo se atendió en días pasados.
    if (day < today) return [];
    const active = (venueId: number | null) => venueId === null || venues.some(venue => venue.id === venueId && venue.state);
    const midnight = +calendarInstant(day, "00:00");
    const at = (instant: string | Date) => Math.min(1440, Math.max(0, (+new Date(instant) - midnight) / 60_000));
    const special = entries.filter(entry => entry.date === day && active(entry.venue.id));
    const opened = dated.filter(row => row.date === day && row.status === "available" && active(row.venueId));
    const managedServices = new Set(weekly.filter(isManaged).map(row => row.service.id));
    const weekDay = weekDays[parseDay(day)!.getUTCDay()].toLowerCase();
    const usual = [...special, ...opened].some(row => row.replacesWeekly) ? [] : weekly.filter(row =>
        row.weekDay.toLowerCase() === weekDay && active(row.venueId) && (isManaged(row) || !managedServices.has(row.service.id)));

    let hours: Hours[] = [];
    for (const row of [...usual, ...opened]) hours = paintHours(hours, minutes(row.startTime), minutes(row.endTime), true);
    // Las sesiones grupales ya aparecen como eventos.
    for (const slot of special.filter(entry => entry.mode !== "GROUP").flatMap(entry => entry.slots)) hours = paintHours(hours, at(slot.startsAt), at(slot.endsAt), true);
    for (const block of blocks) hours = paintHours(hours, at(block.startsAt), at(block.endsAt), false);
    return hours;
}
