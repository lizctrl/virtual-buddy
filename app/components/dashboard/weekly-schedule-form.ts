import { generateSlots, type Hours } from "@/app/lib/flexible-schedule";
import { maxDuration } from "@/app/lib/calendar";

/** Preview validation only: the API remains authoritative for ownership and conflicts. */
export function weeklyHoursError(days: { weekDay: string; hours: Hours[] }[], duration: number): string {
    if (!days.length) return "Selecciona al menos un día de atención.";
    if (!Number.isInteger(duration) || duration < 1 || duration > maxDuration) return "Revisa la duración de los servicios seleccionados.";
    for (const day of days) {
        const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
        const overlap = day.hours.length === 2 && day.hours[0].start < day.hours[1].end! && day.hours[1].start < day.hours[0].end!;
        if (!day.hours.length || day.hours.length > 2 || day.hours.some(hour => !clock.test(hour.start) || !clock.test(hour.end ?? "")) ||
            overlap || !generateSlots("2000-01-01", "INTERVALS", day.hours, duration))
            return "Cada intervalo debe tener inicio y fin válidos, cubrir la duración de los servicios y no solaparse.";
    }
    return "";
}
