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

/** "Lunes a viernes, 9 a. m. a 5 p. m. · Sábado, 9 a. m. a 12 p. m.": une los días seguidos con las mismas horas. */
export function weekSummary(days: Record<string, Hours[]>): string {
    const spoken = (value = "") => spokenTime(Number(value.slice(0, 2)) * 60 + Number(value.slice(3)));
    const groups: { first: string; last: string; count: number; hours: string; next: number }[] = [];
    daysOfWeek.forEach(([day, label], index) => {
        const hours = (days[day] ?? []).map(hour => `${spoken(hour.start)} a ${spoken(hour.end)}`).join(" y ");
        const group = groups.at(-1);
        if (!hours) return;
        if (group?.hours === hours && group.next === index) { group.last = label.toLowerCase(); group.count++; group.next++; }
        else groups.push({ first: label, last: "", count: 1, hours, next: index + 1 });
    });
    return groups.map(group => `${group.first}${group.count > 1 ? ` ${group.count === 2 ? "y" : "a"} ${group.last}` : ""}, ${group.hours}`).join(" · ");
}
