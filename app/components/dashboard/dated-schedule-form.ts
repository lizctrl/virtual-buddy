import { calendarDate, dayKey, maxDuration, parseDay } from "@/app/lib/calendar";
import { generateSlots, type Hours } from "@/app/lib/flexible-schedule";

export const rangeWeekdays = [
    { value: 1, label: "Lunes" }, { value: 2, label: "Martes" },
    { value: 3, label: "Miércoles" }, { value: 4, label: "Jueves" },
    { value: 5, label: "Viernes" }, { value: 6, label: "Sábado" },
    { value: 0, label: "Domingo" }
];

/** Expand only an explicit, bounded range into the existing API's dates array. */
export function datedRangeSelection(start: string, end: string, now = new Date(), weekdays: readonly number[] = rangeWeekdays.map(day => day.value)) {
    const first = parseDay(start), last = parseDay(end);
    const fail = (error: string) => ({ error, dates: [] as string[] });
    if (!first || !last) return fail("Selecciona el primer y el último día del rango.");
    if (end < start) return fail("La fecha final debe ser igual o posterior a la inicial.");
    if (start < calendarDate(now)) return fail("El rango debe comenzar hoy o en una fecha futura.");
    const count = (+last - +first) / 86_400_000 + 1;
    if (count > 62) return fail("Elige un rango de hasta 62 días, incluidos el primero y el último.");
    if (!weekdays.length || weekdays.some(day => !Number.isInteger(day) || day < 0 || day > 6))
        return fail("Selecciona al menos un día de la semana válido.");
    const dates = Array.from({ length: count }, (_, i) => new Date(+first + i * 86_400_000))
        .filter(date => weekdays.includes(date.getUTCDay())).map(dayKey);
    if (!dates.length) return fail("El rango no contiene los días de la semana elegidos. Ajusta las fechas o los días.");
    return { error: "", dates };
}

const monthName = new Intl.DateTimeFormat("es-CR", { month: "long", timeZone: "UTC" });

const shortDay = new Intl.DateTimeFormat("es-CR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const shortMonth = new Intl.DateTimeFormat("es-CR", { month: "short", timeZone: "UTC" });

/** "lun 28 dic", "28 – 31 dic" o "28 dic – 3 ene": las fechas exactas de un período. */
export function shortRange(start: string, end: string) {
    const from = parseDay(start)!, to = parseDay(end)!;
    const month = (date: Date) => shortMonth.format(date).replace(".", "");
    if (start === end) return `${shortDay.formatToParts(from).find(part => part.type === "weekday")!.value.replace(".", "")} ${from.getUTCDate()} ${month(from)}`;
    return `${from.getUTCDate()}${start.slice(0, 7) === end.slice(0, 7) ? "" : ` ${month(from)}`} – ${to.getUTCDate()} ${month(to)}`;
}

/** Períodos de un toque. Si hoy ya no quedan horas, empiezan mañana. */
export function periodPresets(today: string, skipToday: boolean) {
    const base = parseDay(today)!;
    const day = (offset: number) => new Date(+base + offset * 86_400_000);
    const month = (offset: number, date: number) => new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + offset, date));
    const first = skipToday ? 1 : 0;
    const start = dayKey(day(first)), monthEnd = dayKey(month(1, 0));
    // Las semanas van de lunes a domingo, como en el calendario.
    const sunday = (7 - base.getUTCDay()) % 7;
    const only = (offset: number) => ({ start: dayKey(day(offset)), end: dayKey(day(offset)) });
    return [
        { unit: "Día", periods: [...(skipToday ? [] : [{ label: "Hoy", ...only(0) }]), { label: "Mañana", ...only(1) }] },
        { unit: "Semana", periods: [
            ...(first < sunday ? [{ label: "Esta semana", start, end: dayKey(day(sunday)) }] : []),
            { label: "Próxima semana", start: dayKey(day(sunday + 1)), end: dayKey(day(sunday + 7)) }
        ] },
        { unit: "Mes", periods: [
            ...(start < monthEnd ? [{ label: `Resto de ${monthName.format(base)}`, start, end: monthEnd }] : []),
            { label: `Todo ${monthName.format(month(1, 1))}`, start: dayKey(month(1, 1)), end: dayKey(month(2, 0)) }
        ] },
        { unit: "Otro", periods: [{ label: "Próximos 15 días", start, end: dayKey(day(first + 14)) }] }
    ];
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
    if (!hours.length) return fail("Marca las horas en que atiendes.");
    if (hours.length > 1440 || hours.some(hour => !clock.test(hour.start) ||
        (mode === "INTERVALS" && !clock.test(hour.end ?? "") && hour.end !== "24:00")))
        return fail("Completa las horas de inicio y fin con valores válidos.");
    let turns = 0;
    for (const day of unique) {
        const slots = generateSlots(day, mode, hours, duration);
        if (!slots) return fail("Revisa que los turnos no se solapen, cubran la duración del servicio y terminen dentro del mismo día.");
        if (slots.every(slot => slot.startsAt <= now)) return fail("Hoy ya no quedan horas en ese horario. Quita el día de hoy o cambia las horas.");
        turns += slots.length;
        if (turns > 5000) return fail("Divide esta configuración en grupos de menos fechas u horarios.");
    }
    return { error: "", turns };
}
