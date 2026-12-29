import { describe, expect, it } from "vitest";
import { clipRanges, coversRange, mergeRanges, subtractRanges, totalLength } from "@/app/lib/block-ranges";
import { applyDrag, dayRange, describeSelection, monthRange, rangeText, toggleRange, wallInstant, wallOf, wallText, weekRange } from "@/app/components/dashboard/block-selection";

const today = "2026-12-29", none: never[] = [];
const hours = (day: string, from: number, to: number) => ({ start: wallOf(day, from * 60), end: wallOf(day, to * 60) });
const words = (text: string) => text.replaceAll("\u00a0", " ");
const say = (draft: { start: number; end: number }[], saved: { start: number; end: number }[] = none) => { const { title, period } = describeSelection(mergeRanges(draft), saved, today); return words(`${title} · ${period}`); };

describe("block ranges", () => {
    it("joins, subtracts and measures without counting anything twice", () => {
        expect(mergeRanges([{ start: 5, end: 9 }, { start: 1, end: 5 }, { start: 3, end: 3 }, { start: 20, end: 22 }])).toEqual([{ start: 1, end: 9 }, { start: 20, end: 22 }]);
        expect(subtractRanges([{ start: 0, end: 10 }], [{ start: 2, end: 4 }, { start: 8, end: 12 }])).toEqual([{ start: 0, end: 2 }, { start: 4, end: 8 }]);
        expect(totalLength([{ start: 0, end: 10 }, { start: 5, end: 12 }])).toBe(12);
        expect(clipRanges([{ start: 0, end: 10 }], { start: 8, end: 20 })).toEqual([{ start: 8, end: 10 }]);
        expect(coversRange([{ start: 0, end: 10 }], { start: 2, end: 11 })).toBe(false);
    });
    it("reads and writes Costa Rica time", () => {
        expect(wallText(wallInstant("2027-01-05T18:00:00Z"))).toBe("2027-01-05T12:00");
        expect(wallText(dayRange("2026-12-31").end)).toBe("2027-01-01T00:00");
        expect(weekRange("2027-01-10")).toEqual(weekRange("2027-01-04"));
        expect(wallText(monthRange("2026-12-29").end)).toBe("2027-01-01T00:00");
    });
    it("covers leap days and does not depend on the browser timezone", () => {
        const original = process.env.TZ;
        const read = () => [wallText(monthRange("2028-02-10").end - 1440), wallText(dayRange("2028-02-29").end), wallText(wallInstant("2026-12-30T05:59:00Z"))];
        try {
            process.env.TZ = "Pacific/Honolulu";
            expect(read()).toEqual(["2028-02-29T00:00", "2028-03-01T00:00", "2026-12-29T23:59"]);
            const west = read();
            process.env.TZ = "Asia/Tokyo";
            expect(read()).toEqual(west);
        } finally { if (original === undefined) delete process.env.TZ; else process.env.TZ = original; }
    });
});

describe("selection", () => {
    it("toggles a day, and takes hours out of a selected month", () => {
        const month = toggleRange(none, none, monthRange("2027-07"));
        expect(toggleRange(month, none, dayRange("2027-07-10"))).toHaveLength(2);
        expect(toggleRange(month, none, monthRange("2027-07"))).toEqual([]);
        expect(toggleRange([hours("2027-01-05", 9, 10)], none, dayRange("2027-01-05"))).toEqual([dayRange("2027-01-05")]);
    });
    it("resizes and moves hours, inside the day and never into the past", () => {
        const segment = hours("2027-01-05", 12, 14), at = (hour: number) => hours("2027-01-05", hour, hour + .5);
        expect(applyDrag([segment], { op: "end", from: at(13.5), to: at(15), segment }, 0)).toEqual([hours("2027-01-05", 12, 15.5)]);
        expect(applyDrag([segment], { op: "start", from: at(12), to: at(16), segment }, 0)).toEqual([hours("2027-01-05", 13.5, 14)]);
        expect(applyDrag([segment], { op: "move", from: at(13), to: hours("2027-01-06", 23.5, 24), segment }, 0)).toEqual([hours("2027-01-06", 22, 24)]);
        expect(applyDrag([segment], { op: "move", from: at(13), to: at(1), segment }, wallOf("2027-01-05", 600))).toEqual([hours("2027-01-05", 10, 12)]);
    });
    it("describes what is selected", () => {
        expect(say([hours(today, 14, 16)])).toBe("2 horas seleccionadas · 29 de diciembre, 2:00 pm – 4:00 pm");
        expect(say([hours(today, 14, 14.5)])).toBe("30 minutos seleccionados · 29 de diciembre, 2:00 pm – 2:30 pm");
        expect(say([weekRange("2027-01-04")])).toBe("7 días seleccionados · 4 al 10 de enero de 2027");
        expect(say([dayRange("2026-12-30")])).toBe("1 día seleccionado · 30 de diciembre");
        expect(say([monthRange("2027-07"), monthRange("2027-08")])).toBe("2 meses seleccionados · Julio y agosto de 2027");
        expect(say([monthRange("2026-12")].map(range => ({ ...range, start: wallOf(today) })))).toBe("3 días seleccionados · 29 al 31 de diciembre");
        expect(say([weekRange("2027-01-04"), weekRange("2027-01-11")])).toBe("2 semanas seleccionadas · 4 al 17 de enero de 2027");
        expect(say([dayRange("2026-12-30"), hours("2026-12-31", 9, 11)])).toBe("1 día y 2 horas seleccionados · 30 al 31 de diciembre");
        // Lo que ya estaba bloqueado no se cuenta otra vez.
        expect(say([hours("2026-12-30", 9, 13)], [hours("2026-12-30", 10, 12)])).toContain("2 horas seleccionadas");
        expect(words(rangeText({ start: wallOf("2026-12-30", 600), end: wallOf("2026-12-31", 660) }, today))).toBe("30 de diciembre, 10:00 am, al 31 de diciembre, 11:00 am");
    });
});
