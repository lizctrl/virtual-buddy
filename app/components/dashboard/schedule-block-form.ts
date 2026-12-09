import { calendarInstant, parseDay } from "@/app/lib/calendar";

/** Preserve the API's Costa Rica wall-clock contract and exclusive end boundary. */
export function scheduleBlockRange(start: string, end: string, wholeDays: boolean, now = new Date()) {
    const fail = (error: string) => ({ ok: false as const, error });
    let startsAt = start, endsAt = end;
    if (wholeDays) {
        const last = parseDay(end);
        if (!parseDay(start) || !last || end < start) return fail("Elige una fecha final igual o posterior a la inicial.");
        last.setUTCDate(last.getUTCDate() + 1);
        startsAt = `${start}T00:00`;
        endsAt = `${last.toISOString().slice(0, 10)}T00:00`;
    }
    const instant = (value: string) => {
        const [day, time] = value.split("T");
        if (!parseDay(day) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time ?? "") || value !== `${day}T${time}`) return null;
        return calendarInstant(day, time);
    };
    const first = instant(startsAt), last = instant(endsAt);
    if (!first || !last) return fail("Completa las fechas y horas de inicio y fin.");
    if (last <= first) return fail("El final del bloqueo debe ser posterior a su inicio.");
    if (last <= now) return fail("El bloqueo debe terminar después de la hora actual.");
    return { ok: true as const, data: { startsAt, endsAt } };
}
