import { calendarInstant, dayKey, maxDuration, parseDay } from "./calendar";

export type ScheduleMode = "INTERVALS" | "EXACT" | "GROUP";
export type Hours = { start: string; end?: string };
/** The business weekly schedule, as opposed to old hours of a single service. */
export const isManaged = (row: { managed?: boolean; venueId: number | null }) => Boolean(row.managed) || row.venueId !== null;

export const venueSummary = { id: true, name: true, address: true, information: true };
export type VenueSummary = { id: number; name: string; address: string | null; information: string | null };
export type Venue = VenueSummary & { state: boolean };
export type BookingSlot = {
    id: number | null;
    startsAt: string;
    endsAt: string;
    durationMinutes: number;
    venue: VenueSummary | null;
    mode: ScheduleMode | null;
    remaining: number;
    capacity: number;
};

export type AvailabilityEntry = {
    id: number;
    date: string;
    mode: ScheduleMode;
    replacesWeekly: boolean;
    hours: Hours[];
    durationMinutes: number;
    capacity: number;
    venue: VenueSummary;
    service: { id: number; name: string };
    slots: { id: number; startsAt: string; endsAt: string; blocked: boolean; appointments: { status: string }[] }[];
};

export function validId(value: unknown): value is number {
    return typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 2_147_483_647;
}

export const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export const closingClock = /^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/;

export function scheduleInput(value: unknown): {
    /** Null: without a defined service (all of them) or venue. Only for INTERVALS. */
    serviceId: number | null; venueId: number | null; dates: string[]; mode: ScheduleMode; hours: Hours[];
    replacesWeekly: boolean; durationMinutes: number | null; capacity: number;
} | null {
    if (!value || typeof value !== "object") return null;
    const { serviceId, venueId, dates, mode, hours, durationMinutes, capacity, replacesWeekly } = value as Record<string, unknown>;
    if ((serviceId !== null && !validId(serviceId)) || (venueId !== null && !validId(venueId)) ||
        (mode !== "INTERVALS" && (serviceId === null || venueId === null)) ||
        (mode !== "INTERVALS" && mode !== "EXACT" && mode !== "GROUP") ||
        !Array.isArray(dates) || !dates.length || dates.length > 62 ||
        !Array.isArray(hours) || !hours.length || hours.length > 1440) return null;
    const parsed = dates.map(parseDay);
    if (parsed.some(date => !date)) return null;
    const uniqueDates = [...new Set(parsed.map(date => dayKey(date!)))];
    const windows: Hours[] = [];
    for (const hour of hours) {
        if (!hour || typeof hour.start !== "string" || !clock.test(hour.start)) return null;
        if (mode === "INTERVALS") {
            if (typeof hour.end !== "string" || !closingClock.test(hour.end)) return null;
            windows.push({ start: hour.start, end: hour.end });
        } else {
            windows.push({ start: hour.start });
        }
    }
    // One event per date, each with its own seats.
    if (mode === "GROUP" && (windows.length !== 1 ||
        !validId(durationMinutes) || durationMinutes > maxDuration || !validId(capacity))) return null;
    return {
        serviceId, venueId, dates: uniqueDates, mode, hours: windows, replacesWeekly: replacesWeekly === true,
        durationMinutes: mode === "GROUP" ? Number(durationMinutes) : null,
        capacity: mode === "GROUP" ? Number(capacity) : 1
    };
}

export function generateSlots(day: string, mode: ScheduleMode, hours: Hours[], duration: number) {
    if (!Number.isInteger(duration) || duration < 1 || duration > maxDuration) return null;
    const length = duration * 60_000;
    const midnight = +calendarInstant(day, "00:00") + 86_400_000;
    const slots: { startsAt: Date; endsAt: Date }[] = [];
    for (const { start, end } of hours) {
        const startsAt = +calendarInstant(day, start);
        const until = mode === "INTERVALS" ? +calendarInstant(day, end!) : startsAt + length;
        if (!Number.isFinite(until) || until > midnight || startsAt + length > until) return null;
        for (let at = startsAt; at + length <= until; at += length) {
            slots.push({ startsAt: new Date(at), endsAt: new Date(at + length) });
        }
    }
    slots.sort((a, b) => +a.startsAt - +b.startsAt);
    if (slots.some((slot, i) => i > 0 && slot.startsAt < slots[i - 1].endsAt)) return null;
    return slots;
}
