import { calendarDate, parseDay } from "@/app/lib/calendar";
import { compactTime } from "./agenda-events";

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
