import { mergeRanges, subtractRanges, totalLength, type Range } from "@/app/lib/block-ranges";
import { clock, closingClock, generateSlots, type Hours } from "@/app/lib/flexible-schedule";
import { maxDuration } from "@/app/lib/calendar";
import { spokenTime } from "./schedule-block-form";
import { daysOfWeek, dayWord } from "./week-days";
import { formatLocale, msg, t } from "@/app/lib/i18n";
import { paintHours } from "./WeeklyHoursGrid";

/** Preview validation only: the API remains authoritative for ownership and conflicts. */
export function weeklyHoursError(days: { weekDay: string; hours: Hours[] }[], duration: number): string {
    if (!days.length) return t("Marca en el calendario al menos un día de atención.");
    if (!Number.isInteger(duration) || duration < 1 || duration > maxDuration) return t("Revisa la duración de los servicios seleccionados.");
    for (const day of days) {
        const overlap = day.hours.length === 2 && day.hours[0].start < day.hours[1].end! && day.hours[1].start < day.hours[0].end!;
        if (!day.hours.length || day.hours.length > 2 || day.hours.some(hour => !clock.test(hour.start) || !closingClock.test(hour.end ?? "")) ||
            overlap || !generateSlots("2000-01-01", "INTERVALS", day.hours, duration))
            return t("Revisa el calendario: cada tramo marcado debe alcanzar para tus servicios, antes y después del descanso.");
    }
    return "";
}

const minutes = (time = "") => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
/** La semana ya calculada: única fuente del inspector y de la validación. */
export function describeWeek(days: Record<string, Hours[]>) {
    const span = ({ start, end }: Range) => `${spokenTime(start)} – ${end === 1440 ? t("medianoche") : spokenTime(end)}`;
    const list = daysOfWeek.map(([key, name]) => {
        const label = t(name);
        const open = mergeRanges((days[key] ?? []).map(toRange));
        const whole = { start: open[0]?.start ?? 0, end: open.at(-1)?.end ?? 0 };
        return { key, label, minutes: totalLength(open), hours: open.length ? span(whole) : "", breaks: subtractRanges([whole], open).map(span) };
    });
    // Los días con las mismas horas y descansos se leen juntos, aunque no sean seguidos.
    const groups: { keys: string[]; hours: string; breaks: string[] }[] = [];
    for (const day of list.filter(item => item.minutes > 0)) {
        const same = groups.find(group => group.hours === day.hours && group.breaks.join() === day.breaks.join());
        if (same) same.keys.push(day.key);
        else groups.push({ keys: [day.key], hours: day.hours, breaks: day.breaks });
    }
    return {
        days: list, openDays: list.filter(day => day.minutes > 0).length, groups: groups.map(group => ({ ...group, label: dayNames(group.keys) })),
        /** Horas de atención de la semana, sin contar los descansos: "37 h 30 min". */
        hours: spokenDuration(list.reduce((sum, day) => sum + day.minutes, 0))
    };
}

const spokenDuration = (total: number) => [total >= 60 || !(total % 60) ? `${Math.floor(total / 60)} h` : "", total % 60 ? `${total % 60} min` : ""].filter(Boolean).join(" ");
const toRange = ({ start, end }: Hours): Range => ({ start: minutes(start), end: minutes(end) });
export const durationText = (hours: Hours[]) => spokenDuration(totalLength(hours.map(toRange)));

/** "Lunes a viernes", "Lunes, miércoles y viernes", "Sábado y domingo". */
export function dayNames(keys: string[]) {
    const runs: string[][] = [];
    daysOfWeek.forEach(([key, name], index) => {
        const label = t(name);
        if (!keys.includes(key)) return;
        if (index && runs.length && keys.includes(daysOfWeek[index - 1][0])) runs.at(-1)!.push(label);
        else runs.push([label]);
    });
    const text = dayWord(new Intl.ListFormat(formatLocale(), { type: "conjunction" }).format(runs.flatMap(run => run.length > 2 ? [t("{start} a {end}", { start: run[0], end: run.at(-1) })] : run)));
    return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Suma un intervalo a un día; si toca o cruza otro, quedan unidos. */
export const addRange = (hours: Hours[] | undefined, { start, end }: Hours) => paintHours(hours ?? [], minutes(start), minutes(end), true);

/** El día con un descanso: a mediodía si cabe, o a la mitad. Nulo si ya tiene uno o si no quedaría espacio para un turno a cada lado. */
export function withBreak(hours: Hours[] | undefined, duration: number): Hours[] | null {
    const open = mergeRanges((hours ?? []).map(toRange));
    if (open.length !== 1) return null;
    const [{ start, end }] = open;
    const length = end - start >= 180 ? 60 : 30;
    const middle = Math.round((start + end - length) / 60) * 30;
    const found = [{ start: 720, end: 780 }, { start: middle, end: middle + length }].find(pause => pause.start - start >= duration && end - pause.end >= duration);
    return found ? paintHours(hours!, found.start, found.end, false) : null;
}

/** Por qué un intervalo corregido a mano no se puede aplicar. */
export function intervalError(time: Hours, others: Hours[]): string {
    if (!clock.test(time.start) || !closingClock.test(time.end ?? "")) return t("Elige la hora de inicio y la de final.");
    if (time.end! <= time.start) return t("El final debe ser después del inicio.");
    return others.some(other => time.start < other.end! && other.start < time.end!) ? t("Se cruza con el otro intervalo de este día.") : "";
}

const template = (name: string, detail: string, count: number, hours: Hours[]) => ({ name, detail, days: Object.fromEntries(daysOfWeek.slice(0, count).map(([key]) => [key, hours.map(hour => ({ ...hour }))])) as Record<string, Hours[]> });
export const weekTemplates = [
    template(msg("Lunes a viernes"), msg("8:00 am – 5:00 pm"), 5, [{ start: "08:00", end: "17:00" }]),
    template(msg("Lunes a viernes, con descanso"), msg("8:00 am – 5:00 pm, descanso 12:00 pm – 1:00 pm"), 5, [{ start: "08:00", end: "12:00" }, { start: "13:00", end: "17:00" }]),
    template(msg("Lunes a sábado"), msg("9:00 am – 6:00 pm"), 6, [{ start: "09:00", end: "18:00" }])
];
