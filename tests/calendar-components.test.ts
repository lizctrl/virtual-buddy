import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import DatePicker from "@/app/components/calendar/DatePicker";
import TimeSlotPicker from "@/app/components/calendar/TimeSlotPicker";
import TimeGrid from "@/app/components/calendar/TimeGrid";
import { calendarEvents } from "@/app/components/dashboard/agenda-events";
import type { AvailabilityEntry, BookingSlot } from "@/app/lib/flexible-schedule";

describe("shared calendar presentation", () => {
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
    });
});
