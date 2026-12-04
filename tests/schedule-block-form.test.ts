import { describe, expect, it } from "vitest";
import { scheduleBlockRange as range } from "@/app/components/dashboard/schedule-block-form";
const now = new Date("2026-12-03T18:00:00Z");
describe("business block range", () => {
    it("includes the entire chosen final day even for a one-day block", () => {
        expect(range("2026-12-14", "2026-12-14", true, now)).toEqual({ ok: true, data: { startsAt: "2026-12-14T00:00", endsAt: "2026-12-15T00:00" } });
    });
    it("carries an inclusive end across year and leap-month boundaries", () => {
        expect(range("2026-12-30", "2026-12-31", true, now)).toEqual({ ok: true, data: { startsAt: "2026-12-30T00:00", endsAt: "2027-01-01T00:00" } });
        const leap = range("2028-02-28", "2028-02-29", true, now);
        expect(leap.ok && leap.data.endsAt).toBe("2028-03-01T00:00");
    });
    it("rejects invalid or inverted dates", () => {
        for (const [start, end] of [["", "2026-12-14"], ["2026-12-15", "2026-12-14"], ["2026-02-30", "2026-12-14"]])
            expect(range(start, end, true, now).ok).toBe(false);
    });
    it("rejects equal or inverted timed bounds", () => {
        expect(range("2026-12-14T10:00", "2026-12-14T10:00", false, now).ok).toBe(false);
        expect(range("2026-12-14T10:00", "2026-12-14T09:00", false, now).ok).toBe(false);
    });
    it("rejects malformed clocks and explicit offsets outside the wall-clock contract", () => {
        for (const start of ["2026-12-14T24:00", "2026-12-14T09:00Z", "2026-12-14T09:00:00", "2026-12-14T09:00-06:00"])
            expect(range(start, "2026-12-14T10:00", false, now).ok).toBe(false);
    });
    it("rejects expired bounds while allowing a block that has already started", () => {
        expect(range("2026-12-03T09:00", "2026-12-03T11:00", false, now).ok).toBe(false);
        expect(range("2026-12-03T09:00", "2026-12-03T13:00", false, now).ok).toBe(true);
    });
    it("preserves timed values without adding an extra day", () => {
        expect(range("2026-12-14T09:00", "2026-12-14T10:00", false, now)).toEqual({ ok: true, data: { startsAt: "2026-12-14T09:00", endsAt: "2026-12-14T10:00" } });
    });
    it("does not change the request when the browser timezone differs", () => {
        const original = process.env.TZ;
        try {
            process.env.TZ = "Pacific/Honolulu";
            const west = range("2026-12-14", "2026-12-15", true, now);
            process.env.TZ = "Asia/Tokyo";
            expect(range("2026-12-14", "2026-12-15", true, now)).toEqual(west);
        } finally { if (original === undefined) delete process.env.TZ; else process.env.TZ = original; }
    });
});
