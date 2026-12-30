import { dayKey, monthDays, parseDay } from "@/app/lib/calendar";
import { clipRanges, coversRange, mergeRanges, subtractRanges, totalLength, type Range } from "@/app/lib/block-ranges";
import { currentLocale, dateFormat, t } from "@/app/lib/i18n";
import { spokenTime } from "./schedule-block-form";

/** Todo el calendario de bloqueos cuenta en minutos de reloj de Costa Rica, sin pasar por la zona del navegador. */
export const dayMinutes = 1440, slotMinutes = 30;
export const wallOf = (day: string, minutes = 0) => +parseDay(day)! / 60_000 + minutes;
export const wallInstant = (instant: string | Date) => +new Date(instant) / 60_000 - 360;
export const dayOf = (wall: number) => dayKey(new Date(Math.floor(wall / dayMinutes) * 86_400_000));
export const minuteOf = (wall: number) => ((wall % dayMinutes) + dayMinutes) % dayMinutes;
/** "2027-01-04T09:30", como lo recibe la API. */
export const wallText = (wall: number) => new Date(wall * 60_000).toISOString().slice(0, 16);

export const dayRange = (day: string): Range => ({ start: wallOf(day), end: wallOf(day, dayMinutes) });
export function weekRange(day: string): Range {
    const start = wallOf(day) - (parseDay(day)!.getUTCDay() + 6) % 7 * dayMinutes;
    return { start, end: start + 7 * dayMinutes };
}
/** `month` es "2027-01" o cualquier día de ese mes. */
export function monthRange(month: string): Range {
    const first = parseDay(`${month.slice(0, 7)}-01`)!;
    return { start: +first / 60_000, end: Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 1) / 60_000 };
}
export const daysIn = ({ start, end }: Range) => Array.from({ length: Math.ceil((end - start) / dayMinutes) }, (_, index) => dayOf(start + index * dayMinutes));
export const monthGrid = (day: string) => monthDays(parseDay(`${day.slice(0, 7)}-01`)!).map(dayKey);

/** Agrega el tramo o, si ya estaba elegido o bloqueado por completo, lo quita de la selección. */
export function toggleRange(draft: Range[], saved: Range[], range: Range): Range[] {
    const chosen = clipRanges(draft, range).length > 0 && coversRange(mergeRanges([...draft, ...saved]), range);
    return chosen ? subtractRanges(draft, [range]) : mergeRanges([...draft, range]);
}

/** El bloque de horas de un día que contiene ese minuto. */
export const segmentAt = (draft: Range[], wall: number) => clipRanges(draft, dayRange(dayOf(wall))).find(range => range.start <= wall && range.end > wall);
export const isWholeDay = (range: Range) => range.end - range.start === dayMinutes && minuteOf(range.start) === 0;

export type Drag = { op: "add" | "remove" | "start" | "end" | "move"; from: Range; to: Range; /** El bloque que se ajusta o se mueve. */ segment?: Range };

/** Cómo queda la selección mientras se arrastra. `limit` es lo primero que todavía se puede bloquear. */
export function applyDrag(draft: Range[], { op, from, to, segment }: Drag, limit: number): Range[] {
    const range = { start: Math.min(from.start, to.start), end: Math.max(from.end, to.end) };
    if (op === "add") return mergeRanges([...draft, { start: Math.max(limit, range.start), end: range.end }]);
    if (op === "remove" || !segment) return subtractRanges(draft, [range]);
    let next = segment;
    if (op === "start") next = { start: Math.max(limit, Math.min(to.start, segment.end - slotMinutes)), end: segment.end };
    if (op === "end") next = { start: segment.start, end: Math.max(to.end, segment.start + slotMinutes) };
    if (op === "move") {
        const length = segment.end - segment.start, day = dayRange(dayOf(to.start));
        // El bloque se queda dentro del día sobre el que está el puntero.
        const start = Math.min(day.end - length, Math.max(day.start, limit, day.start + minuteOf(segment.start) + minuteOf(to.start) - minuteOf(from.start)));
        next = { start, end: start + length };
    }
    return mergeRanges([...subtractRanges(draft, [segment]), next]);
}

const monthName = dateFormat({ month: "long", timeZone: "UTC" });
const joined = (items: string[]) => items.length < 2 ? items.join("") : items.slice(0, -1).join(", ") + t(" y ") + items.at(-1);
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function durationText(minutes: number) {
    const hours = Math.floor(minutes / 60), rest = minutes % 60;
    return joined([!hours ? "" : hours === 1 ? t("1 hora") : t("{count} horas", { count: hours }), !rest ? "" : rest === 1 ? t("1 minuto") : t("{count} minutos", { count: rest })].filter(Boolean));
}

/** "4 al 10 de enero", "29 de diciembre". El año solo aparece si no es el actual. */
export function daysText(first: string, last: string, today: string) {
    if (currentLocale() === "en") {
        const named = (day: string, withMonth = true) => `${withMonth ? `${monthName.format(parseDay(day)!)} ` : ""}${Number(day.slice(8))}`;
        const year = last.slice(0, 4) === today.slice(0, 4) ? "" : `, ${last.slice(0, 4)}`;
        return first === last ? named(last) + year : `${named(first)} to ${named(last, first.slice(0, 7) !== last.slice(0, 7))}${year}`;
    }
    const named = (day: string, withMonth = true) => `${Number(day.slice(8))}${withMonth ? ` de ${monthName.format(parseDay(day)!)}` : ""}`;
    const year = last.slice(0, 4) === today.slice(0, 4) ? "" : ` de ${last.slice(0, 4)}`;
    return first === last ? `${named(last)}${year}` : `${named(first, first.slice(0, 7) !== last.slice(0, 7))} al ${named(last)}${year}`;
}

/** Un tramo en palabras: "6 de enero, 12:00 pm – 2:00 pm". */
export function rangeText({ start, end }: Range, today: string) {
    const first = dayOf(start), last = dayOf(end - 1);
    if (minuteOf(start) === 0 && minuteOf(end) === 0) return daysText(first, last, today);
    const until = minuteOf(end) ? spokenTime(minuteOf(end)) : t("medianoche");
    return first === last ? `${daysText(first, last, today)}, ${spokenTime(minuteOf(start))} – ${until}`
        : t("{first}, {from}, al {last}, {to}", { first: daysText(first, first, today), from: spokenTime(minuteOf(start)), last: daysText(last, last, today), to: until });
}

/** Lo elegido, sin contar dos veces ni lo que ya estaba bloqueado. */
export function describeSelection(draft: Range[], saved: Range[], today: string) {
    const pending = subtractRanges(draft, saved);
    const touched = [...new Set(pending.flatMap(range => daysIn({ start: wallOf(dayOf(range.start)), end: range.end })))];
    const full = touched.filter(day => coversRange(draft, dayRange(day)));
    const chosen = new Set(full);
    const hours = totalLength(pending.flatMap(range => clipRanges([range], range))) - full.reduce((total, day) => total + totalLength(clipRanges(pending, dayRange(day))), 0);
    // Un mes o una semana está completo si no queda ningún día futuro sin bloquear.
    const complete = (range: Range) => daysIn(range).every(day => day < today || chosen.has(day) || coversRange(saved, dayRange(day)));
    const months = [...new Set(full.map(day => day.slice(0, 7)))], weeks = [...new Set(full.map(day => weekRange(day).start))];
    // Con pocos días por delante, «3 días» dice más que «1 mes».
    const wholeMonths = !hours && full.length >= 14 && months.length > 0 && months.every(month => complete(monthRange(month)));
    const wholeWeeks = !hours && full.length >= 14 && weeks.every(start => complete({ start, end: start + 7 * dayMinutes }));

    let title: string, period: string;
    if (wholeMonths) {
        title = months.length === 1 ? t("1 mes seleccionado") : t("{count} meses seleccionados", { count: months.length });
        const only = (month: string) => monthName.format(parseDay(`${month}-01`)!);
        const withYear = (month: string, text: string) => month.slice(0, 4) === today.slice(0, 4) ? text : t("{month} de {year}", { month: text, year: month.slice(0, 4) });
        const sameYear = months.every(month => month.slice(0, 4) === months[0].slice(0, 4));
        period = capital(sameYear ? withYear(months[0], joined(months.map(only))) : joined(months.map(month => withYear(month, only(month)))));
    } else {
        const time = hours ? durationText(hours) : "";
        if (!full.length) title = /^\d+ minut/.test(time) ? t("{time} seleccionados", { time }) : hours === 60 ? t("{time} seleccionada", { time }) : t("{time} seleccionadas", { time });
        else {
            const size = wholeWeeks ? weeks.length : full.length;
            const count = wholeWeeks ? size === 1 ? t("1 semana") : t("{count} semanas", { count: size }) : size === 1 ? t("1 día") : t("{count} días", { count: size });
            const all = time ? count + t(" y ") + time : count;
            title = wholeWeeks ? t("{time} seleccionadas", { time: all }) : size === 1 && !time ? t("{time} seleccionado", { time: all }) : t("{time} seleccionados", { time: all });
        }
        const runs = mergeRanges(touched.map(dayRange));
        period = pending.length === 1 && !full.length ? rangeText(pending[0], today)
            : runs.length <= 3 ? joined(runs.map((run, index) => {
                // El año va una sola vez, al final.
                const last = dayOf(run.end - 1), next = runs[index + 1];
                return daysText(dayOf(run.start), last, next && dayOf(next.start).slice(0, 4) === last.slice(0, 4) ? last : today);
            }))
            : t("Entre el {touched} y el {at}", { touched: daysText(touched[0], touched[0], today), at: daysText(touched.at(-1)!, touched.at(-1)!, today) });
    }
    return { pending, days: full.length, title, period };
}
