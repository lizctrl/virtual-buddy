import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Input from "@/app/components/ui/Input";
import Select from "@/app/components/ui/Select";
import AgendaDay from "@/app/components/dashboard/AgendaDay";
import MonthGrid from "@/app/components/calendar/MonthGrid";
import { monthFocusTarget } from "@/app/components/calendar/month-keyboard";
import { HoursFields } from "@/app/components/dashboard/schedule-controls";
import type { Appointment } from "@/app/components/dashboard/agenda-events";

describe("accessible names, field errors and non-color states", () => {
    it.each(["input", "select"])("connects %s labels, hints and errors without losing caller descriptions", kind => {
        const common = { id: "field", label: "Servicio", error: "Elige un servicio", "aria-describedby": "help" };
        const html = renderToStaticMarkup(kind === "input" ? createElement(Input, common) : createElement(Select, { ...common, options: [] }));
        expect(html).toContain('for="field"');
        expect(html).toContain('aria-invalid="true"');
        expect(html).toContain('aria-describedby="help field-error"');
        expect(html).toContain('id="field-error"');
        expect(html).toContain("Elige un servicio");
    });
    it("does not leave an error association on a valid field", () => {
        const html = renderToStaticMarkup(createElement(Input, { id: "name", label: "Nombre", "aria-describedby": "help" }));
        expect(html).toContain('aria-describedby="help"');
        expect(html).not.toContain('aria-invalid="true"');
        expect(html).not.toContain("name-error");
    });
    it("associates both ends of an invalid interval with its error", () => {
        const render = (invalid: boolean) => renderToStaticMarkup(createElement(HoursFields, {
            label: "Horario", hours: [{ start: "09:00", end: "08:00" }], onChange() {},
            invalid, describedBy: invalid ? "hours-error" : undefined
        }));
        const inputs = render(true).match(/<input[^>]*type="time"[^>]*>/g) ?? [];
        expect(inputs).toHaveLength(2);
        for (const input of inputs) {
            expect(input).toContain('aria-invalid="true"');
            expect(input).toContain('aria-describedby="hours-error"');
        }
        expect(render(false)).not.toContain('aria-invalid="true"');
        expect(render(false)).not.toContain('aria-describedby="hours-error"');
    });
    it("keeps manual time labels unique across multiple intervals", () => {
        const html = renderToStaticMarkup(createElement(HoursFields, {
            label: "Horario", hours: [{ start: "09:00", end: "10:00" }, { start: "14:00", end: "15:00" }],
            onChange() {}
        }));
        const inputs = html.match(/<input[^>]*type="time"[^>]*>/g) ?? [];
        const ids = inputs.map(input => input.match(/id="([^"]+)"/)?.[1]);
        expect(inputs).toHaveLength(4);
        expect(new Set(ids).size).toBe(4);
        for (const id of ids) {
            expect(id).toBeTruthy();
            expect(html).toContain(`for="${id}"`);
        }
    });
    it("gives the shared calendar an explicit named group", () => {
        // eslint-disable-next-line react/no-children-prop -- The typed createElement overload requires this component's children prop.
        expect(renderToStaticMarkup(createElement(MonthGrid, { label: "Fecha de reserva", children: "Días" }))).toContain('role="group" aria-label="Fecha de reserva"');
    });
    it("includes textual status in daily list and in timeline action names", () => {
        const appointment: Appointment = { id: 1, serviceId: 1, userId: 1, dueDate: "2027-01-07T15:00:00Z", endsAt: "2027-01-07T16:00:00Z", status: "pending" };
        const html = renderToStaticMarkup(createElement(AgendaDay, { day: "2027-01-07", title: "7 de enero", appointments: [appointment], blocks: [], loading: false, loadError: "", actionError: null, saving: null, personal: true, calendar: null }));
        expect(html).toMatch(/aria-label="Ver detalles de [^"]*, Pendiente"/);
        expect(html).toContain('text-neutral-700">Pendiente</span>');
        expect(html).not.toContain("Cancelar cita");
    });
});

describe("VB-63 monthly calendar keyboard", () => {
    const enabled = Array<boolean>(42).fill(false);
    it("moves one day horizontally and a week vertically without wrapping past the grid", () => {
        expect(monthFocusTarget("ArrowRight", 8, enabled)).toBe(9);
        expect(monthFocusTarget("ArrowLeft", 8, enabled)).toBe(7);
        expect(monthFocusTarget("ArrowDown", 8, enabled)).toBe(15);
        expect(monthFocusTarget("ArrowUp", 8, enabled)).toBe(1);
        for (const [key, index] of [["ArrowLeft", 0], ["ArrowRight", 41], ["ArrowUp", 3], ["ArrowDown", 40]] as const)
            expect(monthFocusTarget(key, index, enabled)).toBeNull();
    });
    it("skips disabled dates vertically while keeping the same weekday", () => {
        const disabled = [...enabled];
        disabled[15] = true;
        expect(monthFocusTarget("ArrowDown", 8, disabled)).toBe(22);
        expect(monthFocusTarget("ArrowUp", 22, disabled)).toBe(8);
        disabled[9] = true;
        expect(monthFocusTarget("ArrowRight", 8, disabled)).toBe(10);
    });
    it("limits Home/End to enabled days in the same week", () => {
        const disabled = [...enabled];
        disabled[7] = true; disabled[13] = true;
        expect(monthFocusTarget("Home", 10, disabled)).toBe(8);
        expect(monthFocusTarget("End", 10, disabled)).toBe(12);
        expect(monthFocusTarget("End", 10, Array(42).fill(true))).toBeNull();
    });
    it("leaves activation, Tab and unrelated keys to the native button", () => {
        for (const key of ["Enter", " ", "Tab", "Escape", "PageDown"])
            expect(monthFocusTarget(key, 8, enabled)).toBeNull();
        expect(monthFocusTarget("ArrowRight", -1, enabled)).toBeNull();
        expect(monthFocusTarget("ArrowLeft", 42, enabled)).toBeNull();
        expect(monthFocusTarget("Home", 0, [])).toBeNull();
    });
    function renderDays(selected: number | null, today: number | null, disabled: number[] = []) {
        const children = Array.from({ length: 7 }, (_, index) => createElement("button", {
            key: index, "data-calendar-day": `2026-12-${14 + index}`, disabled: disabled.includes(index),
            "aria-pressed": selected === index, "aria-current": today === index ? "date" as const : undefined,
            type: "button" as const
        }, `${14 + index}`));
        // eslint-disable-next-line react/no-children-prop -- The typed createElement overload requires this component's children prop.
        return renderToStaticMarkup(createElement(MonthGrid, { label: "Fechas QA", children }));
    }
    it("provides exactly one Tab entry on the selected enabled date before today", () => {
        const html = renderDays(3, 2);
        expect((html.match(/tabindex="0"/g) ?? [])).toHaveLength(1);
        expect(html).toMatch(/data-calendar-day="2026-12-17"[^>]*tabindex="0"/);
        expect(html).toContain("Tab sale del calendario.");
        expect(html).toMatch(/aria-describedby="([^"]+)"/);
    });
    it("falls back to today then the first enabled day and never tabs into a disabled date", () => {
        expect(renderDays(3, 2, [3])).toMatch(/data-calendar-day="2026-12-16"[^>]*tabindex="0"/);
        expect(renderDays(null, null, [0])).toMatch(/data-calendar-day="2026-12-15"[^>]*tabindex="0"/);
        expect(renderDays(3, 2, [0, 1, 2, 3, 4, 5, 6])).not.toContain('tabindex="0"');
    });
});
