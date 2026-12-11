import { calendarDate, dayKey, maxDuration, parseDay } from "@/app/lib/calendar";
import { generateSlots, type Hours } from "@/app/lib/flexible-schedule";

/** Expand only an explicit, bounded range into the existing API's dates array. */
export function datedRangeSelection(start: string, end: string, now = new Date()) {
    const first = parseDay(start), last = parseDay(end);
    const fail = (error: string) => ({ error, dates: [] as string[] });
    if (!first || !last) return fail("Selecciona el primer y el último día del rango.");
    if (end < start) return fail("La fecha final debe ser igual o posterior a la inicial.");
    if (start < calendarDate(now)) return fail("El rango debe comenzar hoy o en una fecha futura.");
    const count = (+last - +first) / 86_400_000 + 1;
    if (count > 62) return fail("Elige un rango de hasta 62 días, incluidos el primero y el último.");
    return { error: "", dates: Array.from({ length: count }, (_, i) => dayKey(new Date(+first + i * 86_400_000))) };
}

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
