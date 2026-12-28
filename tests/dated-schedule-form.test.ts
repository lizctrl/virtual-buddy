import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import TimePicker from "@/app/components/calendar/TimePicker";
import { HoursFields } from "@/app/components/dashboard/schedule-controls";
import { generateSlots, scheduleInput } from "@/app/lib/flexible-schedule";
import { weeklyHoursError } from "@/app/components/dashboard/weekly-schedule-form";
import { datedRangeSelection as range, datedSchedulePreview as preview } from "@/app/components/dashboard/dated-schedule-form";
import { DatedEditor } from "@/app/components/dashboard/schedule-editors";
import DateRangePicker from "@/app/components/calendar/DateRangePicker";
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

describe("VB-40 continuous date selection", () => {
    it("omits individual exceptions after weekday filtering and sends only included dates to the current API", () => {
        const weekdays = [1, 2, 3, 4, 5];
        const excluded = ["2026-12-08", "2026-12-08", "2026-12-12", "2027-01-01"];
        const selection = range("2026-12-07", "2026-12-09", now, weekdays, excluded);
        expect(selection).toEqual({ error: "", dates: ["2026-12-07", "2026-12-09"] });
        const hours = [{ start: "09:00", end: "10:00" }];
        expect(preview(selection.dates, "INTERVALS", hours, 30, now).turns).toBe(4);
        expect(scheduleInput({ serviceId: 1, venueId: 1, dates: selection.dates, mode: "INTERVALS", hours })?.dates).toEqual(selection.dates);
        expect(excluded).toEqual(["2026-12-08", "2026-12-08", "2026-12-12", "2027-01-01"]);
        expect(weekdays).toEqual([1, 2, 3, 4, 5]);
    });
    it("rejects excluding every date, including a one-day range", () => {
        for (const end of ["2026-12-07", "2026-12-08"]) {
            const selection = range("2026-12-07", end, now, [1, 2], ["2026-12-07", "2026-12-08"]);
            expect(selection.dates).toEqual([]);
            expect(selection.error).toContain("Conserva al menos una fecha");
        }
    });
    it("does not let exclusions bypass span, date or weekday validation", () => {
        expect(range("2026-12-07", "2027-02-07", now, [1], ["2026-12-07"]).error).toContain("62 días");
        expect(range("2026-12-02", "2026-12-08", now, [1, 2], ["2026-12-02"]).error).toContain("hoy");
        expect(range("2026-12-07", "2026-12-09", now, [], ["2026-12-08"]).error).toContain("día de la semana");
    });
    it("retains an exception when dates reenter the range and restores all dates when cleared", () => {
        const excluded = ["2026-12-08"];
        expect(range("2026-12-09", "2026-12-10", now, [1, 2, 3, 4, 5], excluded).dates).toEqual(["2026-12-09", "2026-12-10"]);
        expect(range("2026-12-07", "2026-12-09", now, [1, 2, 3, 4, 5], excluded).dates).not.toContain("2026-12-08");
        expect(range("2026-12-07", "2026-12-09", now, [1, 2, 3, 4, 5], []).dates).toHaveLength(3);
    });
    it("publishes only selected weekdays in a bounded range, without altering the API contract", () => {
        const weekdays = [1, 2, 3, 4, 5];
        const selection = range("2026-12-11", "2026-12-15", now, weekdays);
        expect(selection).toEqual({ error: "", dates: ["2026-12-11", "2026-12-14", "2026-12-15"] });
        expect(weekdays).toEqual([1, 2, 3, 4, 5]);
        const hours = [{ start: "09:00", end: "10:00" }];
        expect(preview(selection.dates, "INTERVALS", hours, 30, now).turns).toBe(6);
        expect(scheduleInput({ serviceId: 1, venueId: 1, dates: selection.dates, mode: "INTERVALS", hours })?.dates).toEqual(selection.dates);
    });
    it("supports individual weekend days across a year boundary without duplicate dates", () => {
        expect(range("2026-12-31", "2027-01-04", now, [0, 6, 0]).dates).toEqual(["2027-01-02", "2027-01-03"]);
        expect(range("2026-12-13", "2026-12-13", now, [0]).dates).toEqual(["2026-12-13"]);
    });
    it("rejects an empty or invalid weekday selection and ranges with no matching dates", () => {
        for (const weekdays of [[], [-1], [7], [1.5], [NaN]]) {
            expect(range("2026-12-07", "2026-12-09", now, weekdays)).toMatchObject({ dates: [] });
            expect(range("2026-12-07", "2026-12-09", now, weekdays).error).not.toBe("");
        }
        expect(range("2026-12-12", "2026-12-13", now, [1, 2, 3, 4, 5]).error).toContain("no contiene");
    });
    it("keeps the 62-day span limit even when weekday filtering would select fewer dates", () => {
        expect(range("2026-12-07", "2027-02-07", now, [1])).toMatchObject({ dates: [] });
        expect(range("2026-12-07", "2027-02-07", now, [1]).error).toContain("62");
        expect(range("2026-12-07", "2027-02-06", now, [1]).dates).toHaveLength(9);
    });
    it("filters using the calendar date, independently of the browser timezone", () => {
        const previous = process.env.TZ;
        try {
            for (const timezone of ["Asia/Tokyo", "Pacific/Honolulu"]) {
                process.env.TZ = timezone;
                expect(range("2026-12-11", "2026-12-14", now, [1]).dates).toEqual(["2026-12-14"]);
            }
        } finally { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous; }
    });
    it("includes both endpoints and every intermediate date, including a one-day range", () => {
        expect(range("2026-12-07", "2026-12-09", now)).toEqual({ error: "", dates: ["2026-12-07", "2026-12-08", "2026-12-09"] });
        expect(range("2026-12-07", "2026-12-07", now).dates).toEqual(["2026-12-07"]);
    });
    it("preserves weekends and crosses year and leap-month boundaries", () => {
        expect(range("2026-12-12", "2026-12-14", now).dates).toEqual(["2026-12-12", "2026-12-13", "2026-12-14"]);
        expect(range("2026-12-31", "2027-01-01", now).dates).toEqual(["2026-12-31", "2027-01-01"]);
        expect(range("2028-02-28", "2028-03-01", now).dates).toEqual(["2028-02-28", "2028-02-29", "2028-03-01"]);
    });
    it("accepts exactly 62 days and rejects 63 before generating a dates array", () => {
        expect(range("2026-12-07", "2027-02-06", now).dates).toHaveLength(62);
        expect(range("2026-12-07", "2027-02-07", now)).toMatchObject({ dates: [] });
        expect(range("2026-12-07", "2027-02-07", now).error).toContain("62");
    });
    it("rejects incomplete, malformed, inverted and past ranges without a partial selection", () => {
        for (const [start, end] of [["", "2026-12-07"], ["2026-12-07", ""], ["2026-02-30", "2026-12-07"], ["2026-12-09", "2026-12-07"], ["2026-12-02", "2026-12-07"]]) {
            const selection = range(start, end, now);
            expect(selection.dates).toEqual([]);
            expect(selection.error).not.toBe("");
        }
    });
    it("uses the existing dates contract and preview rather than a new recurrence payload", () => {
        const selection = range("2026-12-07", "2026-12-09", now);
        const hours = [{ start: "09:00", end: "10:00" }];
        expect(preview(selection.dates, "INTERVALS", hours, 30, now)).toEqual({ error: "", turns: 6 });
        const input = scheduleInput({ serviceId: 1, venueId: 1, dates: selection.dates, mode: "INTERVALS", hours });
        expect(input?.dates).toEqual(selection.dates);
    });
    it("bases today on Costa Rica even when the browser is in another timezone", () => {
        const previous = process.env.TZ;
        try {
            process.env.TZ = "Asia/Tokyo";
            expect(range("2026-12-03", "2026-12-03", new Date("2026-12-04T04:00:00Z")).dates).toEqual(["2026-12-03"]);
            process.env.TZ = "Pacific/Honolulu";
            expect(range("2026-12-03", "2026-12-03", new Date("2026-12-04T04:00:00Z")).dates).toEqual(["2026-12-03"]);
        } finally { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous; }
    });
    it("offers a range only for creating individual dated availability, never group or editing", () => {
        const props = { endpoint: "/qa", venueEndpoint: "/qa/venues", services: [], venues: [], onAddVenue() {}, onSave() {}, onClose() {}, hasWeekly: false, calendar() { return null; } };
        expect(renderToStaticMarkup(createElement(DatedEditor, { ...props, edit: false, initialMode: "INTERVALS" }))).toContain("Rango de fechas");
        expect(renderToStaticMarkup(createElement(DatedEditor, { ...props, edit: false, initialMode: "EXACT" }))).toContain("Rango de fechas");
        expect(renderToStaticMarkup(createElement(DatedEditor, { ...props, edit: true, initialMode: "INTERVALS" }))).not.toContain("Rango de fechas");
        expect(renderToStaticMarkup(createElement(DatedEditor, { ...props, edit: false, initialMode: "GROUP" }))).not.toContain("Rango de fechas");
    });
    it("reuses the range picker without changing the existing block field names", () => {
        const props = { start: "2026-12-07", end: "2026-12-09", onChange() {}, disabled: false };
        const block = renderToStaticMarkup(createElement(DateRangePicker, props));
        expect(block).toContain('name="blockStart"'); expect(block).toContain('name="blockEnd"');
        const dated = renderToStaticMarkup(createElement(DateRangePicker, { ...props, namePrefix: "availability" }));
        expect(dated).toContain('name="availabilityStart"'); expect(dated).toContain('name="availabilityEnd"');
    });
});

describe("dated midnight closing", () => {
    it("keeps an existing midnight closing in a form-compatible input with accessible help", () => {
        const html = renderToStaticMarkup(createElement(TimePicker, { value: "24:00", label: "Hasta", name: "end", allowEndOfDay: true, describedBy: "error", onChange() {} }));
        expect(html).toMatch(/type="hidden"[^>]*name="end"[^>]*value="24:00"/);
        expect(html).toMatch(/<option value="24" selected="">Medianoche \(fin del día\)/);
        expect((html.match(/<option value="(?:[01]\d|2[0-3])"[^>]*>\d+ [ap]\. m\./g) ?? [])).toHaveLength(24);
        expect(html).not.toContain("Hasta: minutos");
        expect(html).not.toContain("25:00");
    });
    it("limits midnight to the opted-in end field, never the start or exact mode", () => {
        const props = { hours: [{ start: "23:00", end: "24:00" }], label: "Horario", onChange() {} };
        const optedIn = renderToStaticMarkup(createElement(HoursFields, { ...props, allowEndOfDay: true }));
        expect((optedIn.match(/>Medianoche \(fin del día\)</g) ?? [])).toHaveLength(1);
        expect(renderToStaticMarkup(createElement(HoursFields, props))).not.toContain("Medianoche");
        expect(renderToStaticMarkup(createElement(HoursFields, { ...props, exact: true, allowEndOfDay: true }))).not.toContain("Medianoche");
    });
    it("uses the existing contract and ends the last turn at Costa Rica midnight", () => {
        const input = scheduleInput({ serviceId: 1, venueId: 1, dates: [dates[0]], mode: "INTERVALS", hours: [{ start: "23:00", end: "24:00" }] });
        expect(input).not.toBeNull();
        const slots = generateSlots(dates[0], input!.mode, input!.hours, 30)!;
        expect(slots).toHaveLength(2);
        expect(slots[0].startsAt.toISOString()).toBe("2026-12-08T05:00:00.000Z");
        expect(slots[1].endsAt.toISOString()).toBe("2026-12-08T06:00:00.000Z");
    });
    it("rejects 24:15 and midnight starts, and accepts weekly midnight ends", () => {
        const base = { serviceId: 1, venueId: 1, dates: [dates[0]], mode: "INTERVALS" };
        expect(scheduleInput({ ...base, hours: [{ start: "23:00", end: "24:15" }] })).toBeNull();
        expect(scheduleInput({ ...base, hours: [{ start: "24:00", end: "24:00" }] })).toBeNull();
        expect(weeklyHoursError([{ weekDay: "MONDAY", hours: [{ start: "23:00", end: "24:00" }] }], 30)).toBe("");
    });
});
