import { calendarDate, calendarInstant, parseDay } from "@/app/lib/calendar";
import { compactTime } from "./agenda-events";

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

const longDay = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const shortDay = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", timeZone: "UTC" });
const dayText = (day: string, format = longDay) => format.format(parseDay(day)!).replace(",", "");

/** 750 -> "12:30 pm". Siempre con minutos: así se escriben las horas al configurar la disponibilidad. */
export function spokenTime(minutes: number) {
    const hour = Math.floor(minutes / 60);
    return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")}\u00a0${hour % 24 < 12 ? "am" : "pm"}`;
}

/** "09:00", "17:00" -> "9:00 am – 5:00 pm". Sin final, solo la hora de inicio. */
export function spokenHours(start: string, end?: string | null) {
    const spoken = (time: string) => spokenTime(Number(time.slice(0, 2)) * 60 + Number(time.slice(3)));
    return end ? `${spoken(start)} – ${spoken(end)}` : spoken(start);
}

/** Días inclusivos: "del lunes 4 al viernes 8 de enero", o "el lunes 4 de enero". */
export function dayRangeText(first: string, last: string) {
    return first === last ? `el ${dayText(first)}` : `del ${dayText(first, first.slice(0, 7) === last.slice(0, 7) ? shortDay : longDay)} al ${dayText(last)}`;
}

/** "a la 1:00 pm", "a las 12:30 pm" */
export function atTime(minutes: number) {
    const text = spokenTime(minutes);
    return `a ${/^1[ :]/.test(text) ? "la" : "las"} ${text}`;
}

/** El bloqueo en palabras. El final es exclusivo: la medianoche pertenece al día anterior. */
export function blockText(startsAt: Date | string, endsAt: Date | string) {
    const start = new Date(startsAt), end = new Date(endsAt);
    const minutes = (date: Date) => { const [hour, minute] = compactTime.format(date).split(":").map(Number); return hour * 60 + minute; };
    const first = calendarDate(start), last = calendarDate(new Date(+end - 1));
    const from = minutes(start), to = minutes(end);
    const closing = to ? spokenTime(to) : "medianoche";
    if (!from && !to) return `${dayRangeText(first, last)}${first === last ? ", todo el día" : ""}`;
    return first === last ? `el ${dayText(first)}, de ${spokenTime(from)} a ${closing}`
        : `desde el ${dayText(first)} ${atTime(from)} hasta el ${dayText(last)} ${to ? atTime(to) : "a medianoche"}`;
}
