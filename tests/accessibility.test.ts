import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Input from "@/app/components/ui/Input";
import Select from "@/app/components/ui/Select";
import AgendaDay from "@/app/components/dashboard/AgendaDay";
import MonthGrid from "@/app/components/calendar/MonthGrid";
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
        expect(html).toContain('text-slate-700">Pendiente</span>');
        expect(html).not.toContain("Cancelar cita");
    });
});
