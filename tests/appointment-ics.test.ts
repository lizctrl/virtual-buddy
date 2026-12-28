import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import ICAL from "ical.js";
import { calendarCopyError, createAppointmentIcs, googleCalendarUrl, type PersonalCalendarCopy } from "@/app/lib/appointment-ics";
import AppointmentDownload from "@/app/components/calendar/AppointmentDownload";
import { AppointmentDetail } from "@/app/components/dashboard/AgendaDay";

const appointment: PersonalCalendarCopy = {
    id: 150, serviceName: "Sesión de diseño", businessName: "Estudio San José",
    startsAt: "2026-12-16T15:00:00-06:00", endsAt: "2026-12-16T16:30:00-06:00", status: "confirmed"
};
const now = new Date("2026-12-11T18:00:00Z");
const parse = (text: string) => new ICAL.Component(ICAL.parse(text));
afterEach(() => vi.unstubAllGlobals());

describe("approved personal .ics download", () => {
    it("is read by an independent parser with exact UTC instants and group duration", () => {
        const file = createAppointmentIcs(appointment, "https://virtualbuddy.example", now);
        const calendar = parse(file.text);
        const component = calendar.getFirstSubcomponent("vevent")!;
        const event = new ICAL.Event(component);
        expect(calendar.getAllSubcomponents("vevent")).toHaveLength(1);
        expect(event.startDate.toJSDate().toISOString()).toBe("2026-12-16T21:00:00.000Z");
        expect(event.endDate.toJSDate().toISOString()).toBe("2026-12-16T22:30:00.000Z");
        expect(+event.endDate.toJSDate() - +event.startDate.toJSDate()).toBe(90 * 60_000);
        expect(event.summary).toBe("Sesión de diseño · Estudio San José");
        expect(component.getFirstPropertyValue("status")).toBe("CONFIRMED");
        expect(file.filename).toBe("virtual-buddy-cita-150.ics");
    });
    it.each(["America/Costa_Rica", "Asia/Tokyo", "America/Los_Angeles"])("preserves an overnight date under host timezone %s", zone => {
        const before = process.env.TZ;
        try {
            process.env.TZ = zone;
            const file = createAppointmentIcs({ ...appointment, startsAt: "2027-01-03T23:30:00-06:00", endsAt: "2027-01-04T00:15:00-06:00" }, "https://virtualbuddy.example", now);
            const event = new ICAL.Event(parse(file.text).getFirstSubcomponent("vevent")!);
            expect(event.startDate.toJSDate().toISOString()).toBe("2027-01-04T05:30:00.000Z");
            expect(event.endDate.toJSDate().toISOString()).toBe("2027-01-04T06:15:00.000Z");
        } finally { process.env.TZ = before; }
    });
    it("does not serialize private fields, participants, location, links or invitations", () => {
        const withPrivateData = { ...appointment, description: "PRIVATE-NOTE", user: { email: "PRIVATE-EMAIL", phone: "PRIVATE-PHONE" },
            venue: { information: "PRIVATE-VIDEO-LINK" }, group: { participants: ["PRIVATE-PARTICIPANT"] } };
        const file = createAppointmentIcs(withPrivateData, "https://virtualbuddy.example/path?token=PRIVATE-TOKEN#secret", now);
        expect(file.text).not.toContain("PRIVATE-");
        const calendar = parse(file.text), event = calendar.getFirstSubcomponent("vevent")!;
        for (const property of ["description", "attendee", "organizer", "contact", "location", "url", "rrule", "attach"])
            expect(event.getFirstProperty(property)).toBeNull();
        expect(calendar.getFirstProperty("method")).toBeNull();
        expect(event.getAllSubcomponents()).toHaveLength(0);
    });
    it("escapes injected properties and folds UTF-8 without damaging names", () => {
        const serviceName = 'Diseño, salón; \\ prueba\r\nATTENDEE:mailto:injected@example.test\nBEGIN:VEVENT ' + "🙂á".repeat(80);
        const file = createAppointmentIcs({ ...appointment, serviceName }, "https://virtualbuddy.example", now);
        const calendar = parse(file.text), event = calendar.getFirstSubcomponent("vevent")!;
        expect(calendar.getAllSubcomponents("vevent")).toHaveLength(1);
        expect(event.getFirstProperty("attendee")).toBeNull();
        expect(event.getFirstPropertyValue("summary")).toBe(`${serviceName.replace(/\r\n/g, "\n")} · ${appointment.businessName}`);
        for (const line of file.text.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
        expect(file.text.replaceAll("\r\n", "")).not.toMatch(/[\r\n]/);
        expect(file.text.endsWith("\r\n")).toBe(true);
    });
    it.each([["pending", "TENTATIVE"], ["cancelled", "CANCELLED"], ["rejected", "CANCELLED"]])("preserves %s without an automatic cancellation message", (status, expected) => {
        const calendar = parse(createAppointmentIcs({ ...appointment, status }, "https://virtualbuddy.example", now).text);
        expect(calendar.getFirstSubcomponent("vevent")!.getFirstPropertyValue("status")).toBe(expected);
        expect(calendar.getFirstProperty("method")).toBeNull();
    });
    it("uses a stable appointment UID per source, excluding path, query and download time", () => {
        const uid = (origin: string, date = now) => parse(createAppointmentIcs(appointment, origin, date).text).getFirstSubcomponent("vevent")!.getFirstPropertyValue("uid");
        expect(uid("https://virtualbuddy.example/a?token=secret")).toBe(uid("https://virtualbuddy.example/b", new Date("2026-12-12T18:00:00Z")));
        expect(uid("https://preview.example")).not.toBe(uid("https://virtualbuddy.example"));
    });
    it("rejects unknown ends, invalid states, synthetic owner events and ambiguous instants", () => {
        for (const patch of [{ endsAt: null }, { endsAt: appointment.startsAt }, { startsAt: "bad" }, { startsAt: "2026-12-16T15:00:00" }, { startsAt: "2026-02-30T09:00:00Z" }, { startsAt: "2026-12-16T24:00:00Z" }, { id: -36 }, { status: "invented" }]) {
            const event = { ...appointment, ...patch };
            expect(calendarCopyError(event)).not.toBeNull();
            expect(() => createAppointmentIcs(event, "https://virtualbuddy.example", now)).toThrow();
        }
        expect(() => createAppointmentIcs(appointment, "https://user:secret@example.test", now)).toThrow();
    });
    it("offers an explicit copy action and explains missing duration without inventing one", () => {
        const html = renderToStaticMarkup(createElement(AppointmentDownload, { event: appointment }));
        expect(html).toContain("Apple u Outlook (.ics)");
        expect(html).toContain("No se sincroniza");
        expect(html).toContain('href="https://calendar.google.com/calendar/render?');
        for (const patch of [{ status: "cancelled" }, { status: "rejected" }, { endsAt: null }])
            expect(renderToStaticMarkup(createElement(AppointmentDownload, { event: { ...appointment, ...patch } }))).not.toContain("calendar.google.com");
        const unknown = renderToStaticMarkup(createElement(AppointmentDownload, { event: { ...appointment, endsAt: null } }));
        expect(unknown).toContain('disabled=""');
        expect(unknown).toContain("hora de inicio y finalización válidas");
    });
    it("fills Google Calendar with exact instants and only the service and business", () => {
        const url = new URL(googleCalendarUrl({ ...appointment, serviceName: "Uñas & más", description: "PRIVATE" } as PersonalCalendarCopy)!);
        expect(url.origin + url.pathname).toBe("https://calendar.google.com/calendar/render");
        expect(Object.fromEntries(url.searchParams)).toEqual({ action: "TEMPLATE", text: "Uñas & más · Estudio San José", dates: "20261216T210000Z/20261216T223000Z" });
    });
    it("integrates download only in personal details, never in the owner participant view", () => {
        vi.stubGlobal("document", { documentElement: { clientWidth: 1440 } });
        const render = (personal: boolean, year = 2099) => renderToStaticMarkup(createElement(AppointmentDetail, {
            appointment: { id: 150, userId: 1, serviceId: 2, dueDate: `${year}-01-15T15:00:00Z`, endsAt: `${year}-01-15T16:30:00Z`, status: "confirmed" },
            personal, anchor: { left: 100, right: 200, top: 100 } as DOMRect,
            trigger: {} as HTMLElement, close() {}, saving: null, actionError: "", updateStatus: undefined
        }));
        expect(render(true)).toContain("u Outlook (archivo .ics)");
        expect(render(false)).not.toContain(".ics");
        expect(render(true, 2020)).not.toContain(".ics");
    });
});
