import { mergeRanges, subtractRanges, totalLength, type Range } from "@/app/lib/block-ranges";
import { clock, closingClock, generateSlots, type Hours } from "@/app/lib/flexible-schedule";
import { maxDuration } from "@/app/lib/calendar";
import { spokenTime } from "./schedule-block-form";
import { daysOfWeek } from "./week-days";

/** Preview validation only: the API remains authoritative for ownership and conflicts. */
export function weeklyHoursError(days: { weekDay: string; hours: Hours[] }[], duration: number): string {
    if (!days.length) return "Marca en el calendario al menos un día de atención.";
    if (!Number.isInteger(duration) || duration < 1 || duration > maxDuration) return "Revisa la duración de los servicios seleccionados.";
    for (const day of days) {
        const overlap = day.hours.length === 2 && day.hours[0].start < day.hours[1].end! && day.hours[1].start < day.hours[0].end!;
        if (!day.hours.length || day.hours.length > 2 || day.hours.some(hour => !clock.test(hour.start) || !closingClock.test(hour.end ?? "")) ||
            overlap || !generateSlots("2000-01-01", "INTERVALS", day.hours, duration))
            return "Revisa el calendario: cada tramo marcado debe alcanzar para tus servicios, antes y después del descanso.";
    }
    return "";
}

/** La semana ya calculada: la usan el resumen lateral, la barra de guardar y la validación. */
export function describeWeek(days: Record<string, Hours[]>) {
    const minutes = (time = "") => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
    const span = ({ start, end }: Range) => `${spokenTime(start)} – ${end === 1440 ? "medianoche" : spokenTime(end)}`;
    const list = daysOfWeek.map(([key, label]) => {
        const open = mergeRanges((days[key] ?? []).map(hour => ({ start: minutes(hour.start), end: minutes(hour.end) })));
        const whole = { start: open[0]?.start ?? 0, end: open.at(-1)?.end ?? 0 };
        return { key, label, minutes: totalLength(open), hours: open.length ? span(whole) : "", breaks: subtractRanges([whole], open).map(span) };
    });
    const total = list.reduce((sum, day) => sum + day.minutes, 0), rest = total % 60;
    return {
        days: list, openDays: list.filter(day => day.minutes > 0).length,
        /** Horas de atención de la semana, sin contar las pausas: "37 h 30 min". */
        hours: [total >= 60 || !rest ? `${Math.floor(total / 60)} h` : "", rest ? `${rest} min` : ""].filter(Boolean).join(" ")
    };
}
