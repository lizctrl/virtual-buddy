import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import TimePicker from "@/app/components/calendar/TimePicker";
import { HoursFields } from "@/app/components/dashboard/schedule-controls";
import { generateSlots, scheduleInput } from "@/app/lib/flexible-schedule";
import { weeklyHoursError } from "@/app/components/dashboard/weekly-schedule-form";
import { datedSchedulePreview as preview } from "@/app/components/dashboard/dated-schedule-form";
const now = new Date("2026-12-03T18:00:00Z");
const dates = ["2026-12-07", "2026-12-08"];
describe("dated individual availability preview", () => {
    it("counts interval turns across dates without mutating selection", () => {
        const selected = [...dates];
        expect(preview(selected, "INTERVALS", [{ start: "09:00", end: "10:00" }], 30, now)).toEqual({ error: "", turns: 4 });
        expect(selected).toEqual(dates);
    });
    it("deduplicates dates exactly as the existing API", () => {
        expect(preview([dates[0], dates[0]], "EXACT", [{ start: "09:00" }], 30, now)).toEqual({ error: "", turns: 1 });
    });
    it("rejects missing, past and malformed dates", () => {
        for (const selection of [[], ["2026-12-02"], ["2026-02-30"], ["no-date"]])
            expect(preview(selection, "EXACT", [{ start: "09:00" }], 30, now).error).not.toBe("");
    });
    it("rejects reversed or too-short intervals and overlapping exact turns", () => {
        for (const end of ["08:00", "09:00", "09:20"])
            expect(preview(dates, "INTERVALS", [{ start: "09:00", end }], 30, now).error).not.toBe("");
        expect(preview(dates, "EXACT", [{ start: "09:00" }, { start: "09:15" }], 30, now).error).not.toBe("");
    });
    it("permits a midnight ending but never a turn extending into another day", () => {
        expect(preview(dates, "INTERVALS", [{ start: "23:00", end: "24:00" }], 30, now).turns).toBe(4);
        expect(preview(dates, "EXACT", [{ start: "23:30" }], 30, now).error).toBe("");
        expect(preview(dates, "EXACT", [{ start: "23:45" }], 30, now).error).not.toBe("");
    });
    it("rejects dates whose times have all passed in Costa Rica today", () => {
        expect(preview(["2026-12-03"], "EXACT", [{ start: "09:00" }], 30, now).error).not.toBe("");
        expect(preview(["2026-12-03"], "EXACT", [{ start: "13:00" }], 30, now).error).toBe("");
    });
    it("enforces the API's maximum number of generated turns", () => {
        const many = Array.from({ length: 5 }, (_, i) => `2026-12-${String(i + 7).padStart(2, "0")}`);
        expect(preview(many, "INTERVALS", [{ start: "00:00", end: "24:00" }], 1, now).error).not.toBe("");
    });
    it("rejects invalid duration, clock format and an empty hours list", () => {
        expect(preview(dates, "EXACT", [], 30, now).error).not.toBe("");
        expect(preview(dates, "EXACT", [{ start: "24:00" }], 30, now).error).not.toBe("");
        expect(preview(dates, "EXACT", [{ start: "09:00" }], 0, now).error).not.toBe("");
    });
});

describe("dated midnight closing", () => {
    it("keeps an existing midnight closing in a form-compatible input with accessible help", () => {
        const html = renderToStaticMarkup(createElement(TimePicker, { value: "24:00", label: "Hasta", name: "end", allowEndOfDay: true, describedBy: "error", onChange() {} }));
        expect(html).toMatch(/type="text"[^>]*readOnly=""[^>]*value="24:00"/);
        expect(html).toContain('name="end"');
        expect(html).toMatch(/aria-describedby="error [^"]+-end-of-day"/);
        expect(html).toMatch(/aria-pressed="true"[^>]*>24:00 · Fin del día/);
        expect((html.match(/disabled=""/g) ?? [])).toHaveLength(4);
        expect(html).not.toContain("25:00");
    });
    it("limits midnight to the opted-in end field, never the start or exact mode", () => {
        const props = { hours: [{ start: "23:00", end: "24:00" }], label: "Horario", onChange() {} };
        const optedIn = renderToStaticMarkup(createElement(HoursFields, { ...props, allowEndOfDay: true }));
        expect((optedIn.match(/>24:00 · Fin del día</g) ?? [])).toHaveLength(1);
        expect(renderToStaticMarkup(createElement(HoursFields, props))).not.toContain("Fin del día");
        expect(renderToStaticMarkup(createElement(HoursFields, { ...props, exact: true, allowEndOfDay: true }))).not.toContain("Fin del día");
    });
    it("uses the existing contract and ends the last turn at Costa Rica midnight", () => {
        const input = scheduleInput({ serviceId: 1, venueId: 1, dates: [dates[0]], mode: "INTERVALS", hours: [{ start: "23:00", end: "24:00" }] });
        expect(input).not.toBeNull();
        const slots = generateSlots(dates[0], input!.mode, input!.hours, 30)!;
        expect(slots).toHaveLength(2);
        expect(slots[0].startsAt.toISOString()).toBe("2026-12-08T05:00:00.000Z");
        expect(slots[1].endsAt.toISOString()).toBe("2026-12-08T06:00:00.000Z");
    });
    it("rejects 24:15, midnight starts and weekly midnight ends", () => {
        const base = { serviceId: 1, venueId: 1, dates: [dates[0]], mode: "INTERVALS" };
        expect(scheduleInput({ ...base, hours: [{ start: "23:00", end: "24:15" }] })).toBeNull();
        expect(scheduleInput({ ...base, hours: [{ start: "24:00", end: "24:00" }] })).toBeNull();
        expect(weeklyHoursError([{ weekDay: "MONDAY", hours: [{ start: "23:00", end: "24:00" }] }], 30)).not.toBe("");
    });
});
