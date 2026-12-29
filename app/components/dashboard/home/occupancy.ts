import { calendarDate, calendarInstant, defaultDuration } from "@/app/lib/calendar";
import type { Hours } from "@/app/lib/flexible-schedule";
import type { Appointment, Block } from "../agenda-events";
import { attentionHours, type Openings } from "../attention-hours";
import { paintHours } from "../WeeklyHoursGrid";

export interface DayOccupancy { date: string; /** Minutos con al menos una reserva. */ booked: number; /** Minutos en que el negocio atiende. */ open: number }
const minute = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const length = (hours: Hours[]) => hours.reduce((sum, row) => sum + minute(row.end!) - minute(row.start), 0);

/**
 * Tiempo reservado entre el tiempo en que se atiende. Dos servicios a la misma hora cuentan una vez: comparten agenda.
 * Solo sirve de hoy en adelante: el horario guardado hoy no dice cómo se atendió en días pasados.
 */
export function weekOccupancy(days: string[], openings: Openings, blocks: Block[], appointments: Pick<Appointment, "status" | "dueDate" | "endsAt">[], today = calendarDate(new Date())): DayOccupancy[] {
    return days.map(date => {
        const midnight = +calendarInstant(date, "00:00");
        const paint = (hours: Hours[], start: string | Date | number, end: string | Date | number) => {
            const [from, to] = [start, end].map(value => Math.min(1440, Math.max(0, (+new Date(value) - midnight) / 60_000)));
            return to > from ? paintHours(hours, from, to, true) : hours;
        };
        let booked: Hours[] = [];
        for (const { status, dueDate, endsAt } of appointments) {
            if (status === "confirmed" || status === "pending") booked = paint(booked, dueDate, endsAt ?? +new Date(dueDate) + defaultDuration * 60_000);
        }
        let open = attentionHours(date, openings, blocks, today);
        for (const slot of openings.entries.filter(entry => entry.date === date && entry.mode === "GROUP").flatMap(entry => entry.slots)) {
            if (!slot.blocked) open = paint(open, slot.startsAt, slot.endsAt);
        }
        // Una cita fuera del horario actual también ocupa: el total nunca pasa de 100%.
        for (const row of booked) open = paintHours(open, minute(row.start), minute(row.end!), true);
        return { date, booked: length(booked), open: length(open) };
    });
}
