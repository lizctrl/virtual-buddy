import { t } from "@/app/lib/i18n";
import { parseDay } from "./calendar";

export interface PersonalCalendarCopy {
    id: number;
    serviceName: string;
    businessName: string;
    startsAt: string;
    endsAt: string | null;
    status: string;
}

const statuses: Record<string, string> = {
    confirmed: "CONFIRMED", pending: "TENTATIVE", cancelled: "CANCELLED", rejected: "CANCELLED"
};

function instant(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/i.test(value) || !parseDay(value.slice(0, 10))) return null;
    const date = new Date(value);
    return Number.isFinite(+date) && date.getUTCFullYear() >= 1000 && date.getUTCFullYear() <= 9999 ? date : null;
}

export function calendarCopyError(event: PersonalCalendarCopy) {
    if (!Number.isSafeInteger(event.id) || event.id <= 0 || !Object.hasOwn(statuses, event.status))
        return t("Esta cita no se puede exportar con su información actual.");
    const start = instant(event.startsAt);
    const end = event.endsAt ? instant(event.endsAt) : null;
    if (!start || !end || +end <= +start)
        return t("La cita necesita una hora de inicio y finalización válidas para descargarla.");
    return null;
}

function text(value: string) {
    return value.replace(/\r\n|\r/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
        .replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
}

/** RFC 5545 folds at 75 UTF-8 octets, without splitting a code point. */
function fold(line: string) {
    const encoder = new TextEncoder();
    const lines: string[] = [];
    let current = "", size = 0;
    for (const character of line) {
        const bytes = encoder.encode(character).length;
        if (size + bytes > 75) { lines.push(current); current = " "; size = 1; }
        current += character; size += bytes;
    }
    lines.push(current);
    return lines.join("\r\n");
}

const timestamp = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");

function sourceOrigin(origin: string) {
    const source = new URL(origin);
    if (!["http:", "https:"].includes(source.protocol) || source.username || source.password)
        throw new Error("Invalid calendar export source");
    return source.origin;
}

const header = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Virtual Buddy//Personal appointment copy//ES", "CALSCALE:GREGORIAN"];
const serialize = (lines: string[]) => lines.map(fold).join("\r\n") + "\r\n";

export interface CalendarFeedEvent {
    /** Stable for one origin, so a refresh updates the event instead of repeating it. */
    key: string;
    title: string;
    startsAt: string;
    endsAt: string | null;
    status: string;
}

export const personalEvent = ({ id, serviceName, businessName, startsAt, endsAt, status }: PersonalCalendarCopy): CalendarFeedEvent =>
    ({ key: `appointment-${id}`, title: `${serviceName} · ${businessName}`, startsAt, endsAt, status });

/** Whitelist-only export: never serialize the appointment or its related records. */
function eventLines(event: CalendarFeedEvent, origin: string, now: Date) {
    const cancelled = statuses[event.status] === "CANCELLED";
    return [
        "BEGIN:VEVENT",
        `UID:${event.key}-${encodeURIComponent(origin)}@virtual-buddy`,
        `DTSTAMP:${timestamp(now)}`,
        `DTSTART:${timestamp(instant(event.startsAt)!)}`,
        ...(event.endsAt ? [`DTEND:${timestamp(instant(event.endsAt)!)}`] : []),
        `SUMMARY:${text(event.title)}`,
        `STATUS:${statuses[event.status]}`, "CLASS:PRIVATE", `TRANSP:${cancelled ? "TRANSPARENT" : "OPAQUE"}`,
        "END:VEVENT"
    ];
}

export function createAppointmentIcs(event: PersonalCalendarCopy, origin: string, now = new Date()) {
    const error = calendarCopyError(event);
    if (error) throw new Error(error);
    const source = sourceOrigin(origin);
    if (!instant(now.toISOString())) throw new Error("Invalid calendar export source");
    return { text: serialize([...header, ...eventLines(personalEvent(event), source, now), "END:VCALENDAR"]), filename: `virtual-buddy-cita-${event.id}.ics` };
}

/** Subscribed calendar. A booking without a recorded end shows only its start: never invent a duration. */
export function createCalendarFeed(events: CalendarFeedEvent[], origin: string, now = new Date()) {
    const source = sourceOrigin(origin);
    return serialize([
        ...header, "X-WR-CALNAME:Virtual Buddy", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H",
        ...events.flatMap(event => eventLines(event, source, now)), "END:VCALENDAR"
    ]);
}

/** Opens Google Calendar with the event filled in; the person decides whether to save it there. */
export function googleCalendarUrl(event: PersonalCalendarCopy) {
    if (calendarCopyError(event)) return null;
    const url = new URL("https://calendar.google.com/calendar/render");
    url.search = new URLSearchParams({
        action: "TEMPLATE", text: personalEvent(event).title,
        dates: `${timestamp(instant(event.startsAt)!)}/${timestamp(instant(event.endsAt!)!)}`
    }).toString();
    return url.toString();
}
