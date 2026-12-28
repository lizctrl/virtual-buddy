import BookingSlotList from "@/app/components/calendar/BookingSlotList";
import AppointmentList from "@/app/components/calendar/AppointmentList";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SessionCapacity } from "@/app/components/dashboard/AgendaDay";
import DatePicker from "@/app/components/calendar/DatePicker";
import TimeSlotPicker from "@/app/components/calendar/TimeSlotPicker";
import TimeGrid from "@/app/components/calendar/TimeGrid";
import { calendarEvents } from "@/app/components/dashboard/agenda-events";
import type { AvailabilityEntry, BookingSlot } from "@/app/lib/flexible-schedule";
import BookingCalendar from "@/app/components/calendar/BookingCalendar";
import { timelineLayout } from "@/app/components/calendar/timeline-layout";
import { calendarDate, formatAppointment } from "@/app/lib/calendar";
import { appointmentHours } from "@/app/components/dashboard/agenda-events";

describe("shared calendar presentation", () => {
    it("distinguishes short appointment details by Costa Rica date and time without exposing contacts (VB-63)", () => {
        const rows = [0, 1].map(minute => ({ id: minute + 1, userId: 1, serviceId: 1, status: "confirmed",
            dueDate: `2026-12-16T15:0${minute}:00Z`, endsAt: `2026-12-16T15:0${minute + 1}:00Z`,
            service: { name: "Consulta", catalog: { business: { id: 1, name: "Estudio" } } },
            user: { name: "Cliente", last_name: "Privado", email: "private@example.test" }, description: "Private notes" }));
        const previous = process.env.TZ;
        try {
            const labels = ["Asia/Tokyo", "Pacific/Honolulu"].map(zone => {
                process.env.TZ = zone;
                const html = renderToStaticMarkup(createElement(TimeGrid, {
                    day: "2026-12-16", appointments: rows, blocks: [], personal: true, showDetail() {}
                }));
                expect(html).not.toContain("private@example.test");
                expect(html).not.toContain("Private notes");
                expect(html).not.toContain("Cliente Privado");
                return [...html.matchAll(/aria-label="(Ver detalles de [^"]+)"/g)].map(match => match[1]);
            });
            expect(labels[1]).toEqual(labels[0]);
            expect(new Set(labels[0]).size).toBe(2);
            expect(labels[0][0]).toContain("16 dic 2026");
            expect(labels[0][0]).toContain("9:00 a. m. – 9:01 a. m.");
            expect(labels[0][1]).toContain("9:01 a. m. – 9:02 a. m.");
        } finally { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous; }
    });
    it("keeps an overnight appointment's date, timeline position and detail time across timezones (VB-42)", () => {
        const appointment = { id: 147, userId: 1, serviceId: 1, status: "confirmed",
            dueDate: "2027-01-04T05:30:00Z", endsAt: "2027-01-04T06:00:00Z" };
        const previous = process.env.TZ;
        try {
            const snapshots = ["America/Costa_Rica", "Asia/Tokyo", "America/Los_Angeles"].map(zone => {
                process.env.TZ = zone;
                return {
                    day: calendarDate(new Date(appointment.dueDate)),
                    hours: appointmentHours(appointment),
                    detailDate: formatAppointment(appointment.dueDate),
                    timeline: renderToStaticMarkup(createElement(TimeGrid, {
                        day: "2027-01-03", appointments: [appointment], blocks: [], personal: true, showDetail() {}
                    }))
                };
            });
            expect(snapshots[1]).toEqual(snapshots[0]);
            expect(snapshots[2]).toEqual(snapshots[0]);
            expect(snapshots[0].day).toBe("2027-01-03");
            expect(snapshots[0].hours).toBe("11:30 p. m. – 12:00 a. m.");
            expect(snapshots[0].detailDate).toContain("3 ene 2027");
            const placement = snapshots[0].timeline.match(/<article[^>]*top:([\d.]+)px;height:([\d.]+)px/);
            expect(Number(placement?.[1])).toBeCloseTo(1974);
            expect(Number(placement?.[2])).toBeCloseTo(42);
            expect(snapshots[0].timeline.match(/<article/g)).toHaveLength(1);
        } finally {
            if (previous === undefined) delete process.env.TZ;
            else process.env.TZ = previous;
        }
    });
    it("marks available days from server slots and disables the rest", () => {
        const html = renderToStaticMarkup(createElement(DatePicker, {
            label: "Día", value: "2026-12-15", availableDays: ["2026-12-15"], onChange() {}
        }));
        expect(html).toMatch(/data-calendar-day="2026-12-15"[^>]*aria-pressed="true"/);
        expect(html).toMatch(/data-calendar-day="2026-12-16"[^>]*disabled=""/);
        expect(html).toContain("con horarios disponibles");
        expect(html).toContain("sin horarios disponibles");
    });
    it("keeps the same wall-clock date in different browser timezones", () => {
        const previous = process.env.TZ;
        try {
            const render = () => renderToStaticMarkup(createElement(DatePicker, { label: "Fecha", value: "2027-02-01", onChange() {} }));
            process.env.TZ = "Pacific/Honolulu";
            const west = render();
            process.env.TZ = "Asia/Tokyo";
            expect(render()).toBe(west);
            expect(west).toContain("lunes, 1 de febrero de 2027");
        } finally {
            if (previous === undefined) delete process.env.TZ;
            else process.env.TZ = previous;
        }
    });
    it("labels full group sessions and prevents their selection", () => {
        const slot: BookingSlot = { id: 1, startsAt: "2026-12-15T15:00:00Z", endsAt: "2026-12-15T16:30:00Z", durationMinutes: 90, mode: "GROUP", capacity: 12, remaining: 0, venue: null };
        const html = renderToStaticMarkup(createElement(TimeSlotPicker, { slots: [slot], value: "", disabled: false, onChange() {} }));
        expect(html).toContain("Completa");
        expect(html).toMatch(/<input[^>]*disabled=""/);
        expect(html).not.toContain("✓ Horario seleccionado");
    });
    it("uses one duration-sized event for a group rather than one per participant", () => {
        const entry: AvailabilityEntry = { id: 1, date: "2026-12-15", mode: "GROUP", replacesWeekly: false, durationMinutes: 90, capacity: 12,
            hours: [{ start: "09:00" }], venue: { id: 1, name: "Sala", address: null, information: null }, service: { id: 1, name: "Taller" },
            slots: [{ id: 1, startsAt: "2026-12-15T15:00:00Z", endsAt: "2026-12-15T16:30:00Z", blocked: false, appointments: [] }] };
        const participants = [1, 2].map(id => ({ id, userId: id, serviceId: 1, flexibleSlotId: 1, status: "confirmed", dueDate: entry.slots[0].startsAt, endsAt: entry.slots[0].endsAt }));
        const html = renderToStaticMarkup(createElement(TimeGrid, { day: entry.date, appointments: calendarEvents(participants, [entry]), blocks: [], personal: false, showDetail() {} }));
        expect(html.match(/<article/g)).toHaveLength(1);
        expect(Number(html.match(/<article[^>]*height:([\d.]+)px/)?.[1])).toBeCloseTo(126); // 90 minutes at 84 px/hour.
        expect(html).toContain("Sesión grupal");
        expect(html).toContain("2 / 12 plazas ocupadas");
        const detailLabel = html.match(/aria-label="(Ver detalles de [^"]+)"/)?.[1];
        expect(detailLabel?.match(/Sesión grupal/g)).toHaveLength(1);
        const blocked = { ...entry, slots: [{ ...entry.slots[0], blocked: true }] };
        const blockedHtml = renderToStaticMarkup(createElement(TimeGrid, { day: entry.date, appointments: calendarEvents(participants, [blocked]), blocks: [], personal: false, showDetail() {} }));
        const blockedLabel = blockedHtml.match(/aria-label="(Ver detalles de [^"]+)"/)?.[1];
        expect(blockedLabel?.match(/Sesión grupal/g)).toHaveLength(1);
        expect(blockedLabel).toContain("Horario bloqueado");
    });
});

describe("booking calendar and shared timeline lanes", () => {
    const slot: BookingSlot = { id: 7, startsAt: "2026-12-15T15:00:00Z", endsAt: "2026-12-15T16:30:00Z", durationMinutes: 90, mode: "GROUP", capacity: 4, remaining: 2, venue: null };
    it("uses Costa Rica's slot date for month markers without inventing unavailable reasons", () => {
        const lateSlot = { ...slot, startsAt: "2026-12-16T05:00:00Z", endsAt: "2026-12-16T06:00:00Z" };
        const html = renderToStaticMarkup(createElement(BookingCalendar, { slots: [lateSlot], day: "2026-12-15", value: "", disabled: false, onDayChange() {}, onChange() {} }));
        expect(html).toMatch(/data-calendar-day="2026-12-15"[^>]*1 horario disponible/);
        expect(html).toMatch(/data-calendar-day="2026-12-16"[^>]*sin horarios publicados/);
        expect(html).not.toContain("Horario bloqueado");
        expect(html).toContain("Vista de disponibilidad");
    });
    it("keeps full sessions disabled in the timeline and exposes capacity in its accessible text", () => {
        const html = renderToStaticMarkup(createElement(TimeSlotPicker, { slots: [{ ...slot, remaining: 0 }], value: "", disabled: false, onChange() {}, timeline: true, day: "2026-12-15" }));
        expect(html).toMatch(/<input[^>]*disabled=""/);
        expect(html).toContain("Completa");
        expect(html).toContain("height:126px");
    });
    it("shows the real server count on a group block without creating participant events", () => {
        const html = renderToStaticMarkup(createElement(TimeSlotPicker, { slots: [slot], value: slot.startsAt, disabled: false, onChange() {}, timeline: true, day: "2026-12-15" }));
        expect(html.match(/type="radio"/g)).toHaveLength(1);
        expect(html).toContain("2 de 4 cupos disponibles");
        expect(html).toContain("✓ Horario seleccionado");
    });
    it("puts touching ranges in one lane while separating true overlaps", () => {
        const rows = [{ start: 60, end: 120, id: 1 }, { start: 120, end: 180, id: 2 }, { start: 90, end: 150, id: 3 }];
        const placed = timelineLayout(rows);
        expect(placed.map(row => [row.id, row.lane, row.lanes])).toEqual([[1, 0, 2], [3, 1, 2], [2, 0, 2]]);
        expect(rows.map(row => row.id)).toEqual([1, 2, 3]);
    });
    it("resets lanes after a connected overlap group ends", () => {
        const placed = timelineLayout([{ start: 0, end: 60 }, { start: 15, end: 45 }, { start: 60, end: 90 }]);
        expect(placed.map(row => row.lanes)).toEqual([2, 2, 1]);
        expect(placed[2]).toMatchObject({ start: 60, end: 90, lane: 0 });
    });
});

describe("VB-125 session capacity presentation", () => {
    it("shows authoritative full counts without participant identities", () => {
        const appointment = { id: 7, userId: 1, serviceId: 1, status: "confirmed", dueDate: "2026-12-15T21:00:00Z", endsAt: null,
            session: { id: 10, mode: "GROUP" as const, capacity: 2, occupied: 2, remaining: 0, startsAt: "2026-12-15T21:00:00Z", endsAt: "2026-12-15T22:30:00Z" } };
        const html = renderToStaticMarkup(createElement(SessionCapacity, { appointment }));
        expect(html).toContain("2 personas como máximo");
        expect(html).toContain("0");
        expect(html).toContain("cupos libres");
        expect(html).not.toContain("Participantes");
        const grid = renderToStaticMarkup(createElement(TimeGrid, { day: "2026-12-15", appointments: [appointment], blocks: [], personal: true, showDetail() {} }));
        expect(grid).toContain("Sesión grupal");
        expect(grid).toContain("Confirmada");
        expect(grid.match(/<article/g)).toHaveLength(1);
    });
});


describe("VB-62 shared appointment list", () => {
    const row = { id: 21, userId: 1, serviceId: 2, status: "cancelled", dueDate: "2026-12-15T15:00:00Z", endsAt: "2026-12-15T15:30:00Z",
        service: { name: "Corte clásico", catalog: { business: { id: 4, name: "Salón Aurora" } } },
        description: "Nota privada", user: { name: "Privado", last_name: "Secreto", email: "secreto@example.test" } };
    const base = { days: [new Date("2026-12-15T00:00:00Z")], byDay: new Map([["2026-12-15", [row]]]), personal: true, saving: null, actionError: null };
    it("shows public service, business, time and cancellation without private notes or contacts", () => {
        const html = renderToStaticMarkup(createElement(AppointmentList, base));
        for (const text of ["Corte clásico", "Salón Aurora", "9:00 a. m.", "Cancelada", "Ver detalles"]) expect(html).toContain(text);
        for (const text of ["Nota privada", "Privado", "Secreto", "secreto@example.test"]) expect(html).not.toContain(text);
    });
    it("does not list adjacent fetched dates outside the requested display period", () => {
        const html = renderToStaticMarkup(createElement(AppointmentList, { ...base, days: [new Date("2027-01-01T00:00:00Z")] }));
        expect(html).not.toContain("Corte clásico");
        expect(html).toContain("No hay citas ni sesiones");
        const filtered = renderToStaticMarkup(createElement(AppointmentList, { ...base, byDay: new Map(), filtered: true }));
        expect(filtered).toContain("No hay citas que coincidan con los filtros");
    });
    it("orders rows by actual start without mutating the projection and ignores business blocks in personal mode", () => {
        const later = { ...row, id: 22, dueDate: "2026-12-15T20:00:00Z", service: { name: "Tarde" } };
        const earlier = { ...row, service: { name: "Mañana" } };
        const original = [later, earlier];
        const html = renderToStaticMarkup(createElement(AppointmentList, { ...base, byDay: new Map([["2026-12-15", original]]), blocksForDay: () => [
            { id: 1, startsAt: "2026-12-15T06:00:00Z", endsAt: "2026-12-16T06:00:00Z" }
        ] }));
        expect(html.indexOf("Mañana")).toBeLessThan(html.indexOf("Tarde"));
        expect(original.map(item => item.id)).toEqual([22, 21]);
        expect(html).not.toContain("Horario bloqueado");
    });
    it("shows a business closure without falsely claiming an empty agenda and clips its hours to the displayed day", () => {
        const html = renderToStaticMarkup(createElement(AppointmentList, { ...base, personal: false, byDay: new Map(), blocksForDay: () => [
            { id: 1, startsAt: "2026-12-14T06:00:00Z", endsAt: "2026-12-16T06:00:00Z" }
        ] }));
        expect(html).toContain("Horario bloqueado · Todo el día");
        expect(html).not.toContain("No hay citas");
    });
});


describe("VB-62 public booking list", () => {
    const first: BookingSlot = { id: 1, startsAt: "2026-12-15T15:00:00Z", endsAt: "2026-12-15T16:30:00Z", durationMinutes: 90, mode: "GROUP", capacity: 12, remaining: 3, venue: { id: 1, name: "Sala QA", address: "Dirección pública", information: "Información pública" } };
    const second: BookingSlot = { ...first, id: 2, startsAt: "2026-12-16T15:00:00Z", endsAt: "2026-12-16T16:30:00Z", remaining: 0 };
    const render = (extra = {}) => renderToStaticMarkup(createElement(BookingSlotList, {
        byDay: new Map([["2026-12-16", [second]], ["2026-12-15", [first]], ["2027-01-01", [{ ...first, id: 3 }]]]), monthKey: "2026-12", value: first.startsAt, onChange() {}, disabled: false, ...extra
    }));
    it("keeps published dates, capacity, location and selection without creating an extra booking form", () => {
        const html = render();
        for (const text of ["3 de 12 cupos disponibles", "Sala QA", "Dirección pública", "Información pública", "90 min", "Horario seleccionado"]) expect(html).toContain(text);
        expect(html).toContain('type="radio"');
        expect(html).not.toContain("<form");
        expect(html.indexOf("martes, 15")).toBeLessThan(html.indexOf("miércoles, 16"));
        expect(html).not.toContain("enero de 2027");
    });
    it("leaves a full session disabled and does not enable choices while the parent is submitting", () => {
        expect(render()).toMatch(/<input(?=[^>]*value="2026-12-16T15:00:00Z")(?=[^>]*disabled="")[^>]*>/);
        expect(render({ disabled: true })).toContain('<fieldset disabled=""');
        expect(render()).toContain("Completa");
    });
    it("distinguishes an empty published month and explains selection is not confirmation", () => {
        const html = render({ monthKey: "2027-02" });
        expect(html).toContain("No hay horarios publicados en este mes");
        expect(html).toContain("Elegir un horario no confirma la reserva");
        expect(html).not.toContain('type="radio"');
    });
});
