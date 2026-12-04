import { calendarDate, maxDuration, parseDay } from "@/app/lib/calendar";
import { generateSlots, type Hours } from "@/app/lib/flexible-schedule";

/** Presentation validation only; the server owns conflicts, permissions and publication. */
export function datedSchedulePreview(dates: string[], mode: "INTERVALS" | "EXACT", hours: Hours[], duration: number, now = new Date()) {
    const fail = (error: string) => ({ error, turns: 0 });
    const unique = [...new Set(dates)];
    if (!unique.length || unique.length > 62 || unique.some(day => !parseDay(day) || day < calendarDate(now)))
        return fail("Selecciona de 1 a 62 fechas válidas, de hoy en adelante.");
    if (!Number.isInteger(duration) || duration < 1 || duration > maxDuration)
        return fail("Revisa la duración del servicio seleccionado.");
    const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
    if (!hours.length || hours.length > 1440 || hours.some(hour => !clock.test(hour.start) ||
        (mode === "INTERVALS" && !clock.test(hour.end ?? "") && hour.end !== "24:00")))
        return fail("Completa las horas de inicio y fin con valores válidos.");
    let turns = 0;
    for (const day of unique) {
        const slots = generateSlots(day, mode, hours, duration);
        if (!slots) return fail("Revisa que los turnos no se solapen, cubran la duración del servicio y terminen dentro del mismo día.");
        if (slots.every(slot => slot.startsAt <= now)) return fail("Cada fecha debe incluir al menos un horario futuro.");
        turns += slots.length;
        if (turns > 5000) return fail("Divide esta configuración en grupos de menos fechas u horarios.");
    }
    return { error: "", turns };
}
