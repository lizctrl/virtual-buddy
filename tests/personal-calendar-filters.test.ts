import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { appointmentsInPeriod, filterPersonalAppointments } from "@/app/components/dashboard/personal-appointment-filter";
import PersonalCalendarFilters from "@/app/components/dashboard/PersonalCalendarFilters";
import AppointmentCalendar from "@/app/components/dashboard/AppointmentCalendar";
import AgendaDay from "@/app/components/dashboard/AgendaDay";
import WeekView from "@/app/components/calendar/WeekView";
import type { Appointment } from "@/app/components/dashboard/agenda-events";

const rows: Appointment[] = [
    { id: 1, userId: 1, serviceId: 1, status: "confirmed", dueDate: "2026-12-15T05:30:00Z", endsAt: "2026-12-15T06:00:00Z", service: { name: "Corte clásico", catalog: { business: { id: 1, name: "Salón Aurora" } } }, description: "secreto", user: { name: "Privado", last_name: "Persona", email: "privado@example.test" } },
    { id: 2, userId: 1, serviceId: 2, status: "cancelled", dueDate: "2026-12-15T06:30:00Z", endsAt: "2026-12-15T07:00:00Z", service: { name: "Masaje", catalog: { business: { id: 2, name: "Brisa" } } } }
];
const props = { query: "", status: "all" as const, onQuery: () => {}, onStatus: () => {}, onClear: () => {}, count: null, total: null };

describe("personal calendar discovery", () => {
    it("matches words across service and business, ignoring accents and case", () => {
        expect(filterPersonalAppointments(rows, "  AURORA clasico  ", "all").map(a => a.id)).toEqual([1]);
        expect(filterPersonalAppointments(rows, "clásico brisa", "all")).toEqual([]);
        expect(filterPersonalAppointments(rows, "   ", "all")).toEqual(rows);
    });
    it("combines status with names without hiding cancellations by default", () => {
        expect(filterPersonalAppointments(rows, "", "all")).toHaveLength(2);
        expect(filterPersonalAppointments(rows, "brisa", "cancelled").map(a => a.id)).toEqual([2]);
        expect(filterPersonalAppointments(rows, "brisa", "confirmed")).toEqual([]);
        for (const status of ["pending", "rejected"] as const) expect(filterPersonalAppointments(rows, "", status)).toEqual([]);
    });
    it("never searches notes or customer identity", () => {
        for (const query of ["secreto", "privado", "example.test", "persona"]) expect(filterPersonalAppointments(rows, query, "all")).toEqual([]);
    });
    it("handles unavailable service metadata without throwing", () => {
        const archived = { ...rows[0], service: undefined };
        expect(filterPersonalAppointments([archived], "negocio no disponible", "all")).toEqual([archived]);
    });
    it("counts only the visible Costa Rica period with inclusive boundaries", () => {
        expect(appointmentsInPeriod(rows, "2026-12-14", "2026-12-14").map(a => a.id)).toEqual([1]);
        expect(appointmentsInPeriod(rows, "2026-12-15", "2026-12-15").map(a => a.id)).toEqual([2]);
        expect(appointmentsInPeriod(rows, "2026-12-14", "2026-12-15")).toHaveLength(2);
        expect(appointmentsInPeriod(rows, "2026-12-16", "2026-12-22")).toEqual([]);
    });
    it("does not claim zero matches while data is unavailable", () => {
        const html = renderToStaticMarkup(createElement(PersonalCalendarFilters, props));
        expect(html).not.toContain("0 de 0");
        expect(html).not.toContain("No hay coincidencias");
        expect(html).toContain("Buscar por servicio o negocio");
        expect(html).toContain("Estado de la cita");
        expect(html).toContain("role=\"search\"");
    });
    it("explains empty filtered results and global navigation explicitly", () => {
        const html = renderToStaticMarkup(createElement(PersonalCalendarFilters, { ...props, query: "ausente", count: 0, total: 2 }));
        expect(html).toContain("0 de 2 citas");
        expect(html).toContain("No hay coincidencias");
        expect(html).toContain("limpian los filtros");
    });
    it("keeps filters exclusive to the personal calendar", () => {
        expect(renderToStaticMarkup(createElement(AppointmentCalendar, { mode: "personal" }))).toContain("Filtrar mis citas");
        expect(renderToStaticMarkup(createElement(AppointmentCalendar, { mode: "business", ownerId: 1, businessId: 1, onManageAvailability: () => {} }))).not.toContain("Filtrar mis citas");
    });
    it("distinguishes an empty filtered day or week from an empty agenda", () => {
        const shared = { personal: true, filtered: true, saving: null, actionError: null, loading: false };
        const day = renderToStaticMarkup(createElement(AgendaDay, { ...shared, day: "2026-12-15", title: "Martes", appointments: [], blocks: [], loadError: "", calendar: null }));
        const days = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2026, 11, 14 + i)));
        const week = renderToStaticMarkup(createElement(WeekView, { ...shared, days, byDay: new Map(), blocksForDay: () => [], selected: "2026-12-15", onSelect: () => {} }));
        expect(day).toContain("No hay citas que coincidan con los filtros para este día.");
        expect(week).toContain("No hay citas que coincidan con los filtros en estas fechas.");
    });
});
