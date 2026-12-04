import { describe, expect, it } from "vitest";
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
