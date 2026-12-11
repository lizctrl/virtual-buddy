import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import DatePicker from "@/app/components/calendar/DatePicker";
import { manualDateError, manualDateSelectionError } from "@/app/lib/calendar-validation";

describe("VB-63 manual calendar date validation", () => {
    it("distinguishes a required date from an optional cleared date", () => {
        expect(manualDateError("", true)).toBe("Selecciona una fecha.");
        expect(manualDateError("", false, [])).toBe("");
    });
    it.each(["2026-02-29", "2027-02-30", "2026-13-01", "2026-00-10", "2026-12-32", "2026-1-1", "not-a-date"])("rejects malformed or impossible date %s", date => {
        expect(manualDateError(date, true)).toBe("Escribe una fecha válida.");
    });
    it.each(["2028-02-29", "2026-12-01", "2027-01-31"])("accepts a real date without inventing availability constraints: %s", date => {
        expect(manualDateError(date, true)).toBe("");
    });
    it("accepts only dates in a supplied availability list and explains rejection", () => {
        expect(manualDateError("2026-12-16", true, ["2026-12-16"])).toBe("");
        const message = "No hay horarios disponibles para esa fecha. Elige uno de los días disponibles.";
        expect(manualDateError("2026-12-17", true, ["2026-12-16"])).toBe(message);
        expect(manualDateError("2026-12-16", true, [])).toBe(message);
    });
    it("requires confirmation when a previously rejected draft becomes available", () => {
        expect(manualDateSelectionError("2026-12-15", "2026-12-14", true, ["2026-12-14", "2026-12-15"]))
            .toBe("Confirma la fecha seleccionándola en el calendario o vuelve a escribirla.");
        expect(manualDateSelectionError("2026-12-15", "2026-12-15", true, ["2026-12-15"])).toBe("");
    });
    it("keeps a cleared required draft invalid even if the parent still has a date", () => {
        expect(manualDateSelectionError("", "2026-12-14", true)).toBe("Selecciona una fecha.");
    });
    it("associates the unavailable manual date with both its hint and error", () => {
        const html = renderToStaticMarkup(createElement(DatePicker, {
            label: "Día", value: "2026-12-17", availableDays: ["2026-12-16"], onChange() {}
        }));
        const input = html.match(/<input[^>]*type="date"[^>]*>/)?.[0] ?? "";
        const id = input.match(/id="([^"]+)"/)?.[1];
        expect(input).toContain('aria-invalid="true"');
        expect(input).toContain(`aria-describedby="${id}-hint ${id}-error"`);
        expect(html).toContain(`id="${id}-error" role="alert"`);
        expect(input).toContain('value="2026-12-17"');
    });
    it("does not announce an untouched required date as an error", () => {
        const html = renderToStaticMarkup(createElement(DatePicker, { label: "Desde", value: "", required: true, onChange() {} }));
        expect(html).toContain('required=""');
        expect(html).not.toContain('role="alert"');
        expect(html).not.toContain('aria-invalid="true"');
    });
    it("renders an invalid initial value with an error instead of crashing the calendar", () => {
        const html = renderToStaticMarkup(createElement(DatePicker, { label: "Fecha", value: "bad", onChange() {} }));
        expect(html).toContain("Escribe una fecha válida.");
        expect(html).toContain('role="alert"');
    });
});
