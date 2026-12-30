import { describe, expect, it } from "vitest";
import { weeklyHoursError } from "@/app/components/dashboard/weekly-schedule-form";
import type { Hours } from "@/app/lib/flexible-schedule";
const day = (hours: Hours[]) => [{ weekDay: "Monday", hours }];
describe("weekly hours preview", () => {
    it("requires a selected day and valid service duration", () => {
        expect(weeklyHoursError([], 30)).not.toBe("");
        for (const duration of [0, 481, 30.5, NaN]) expect(weeklyHoursError(day([{ start: "09:00", end: "10:00" }]), duration)).not.toBe("");
    });
    it("rejects reversed, equal or shorter-than-service intervals", () => {
        for (const [start, end] of [["10:00", "09:00"], ["09:00", "09:00"], ["09:00", "09:29"]])
            expect(weeklyHoursError(day([{ start, end }]), 30)).not.toBe("");
    });
    it("rejects overlapping windows even when generated appointment turns would not overlap", () => {
        expect(weeklyHoursError(day([{ start: "09:00", end: "10:15" }, { start: "10:00", end: "11:00" }]), 60)).not.toBe("");
    });
    it("permits adjacent windows and separated morning/afternoon hours without mutating input", () => {
        const input = day([{ start: "14:00", end: "15:00" }, { start: "09:00", end: "10:00" }]);
        const snapshot = JSON.stringify(input);
        expect(weeklyHoursError(input, 60)).toBe("");
        expect(JSON.stringify(input)).toBe(snapshot);
        expect(weeklyHoursError(day([{ start: "09:00", end: "10:00" }, { start: "10:00", end: "11:00" }]), 60)).toBe("");
    });
    it("rejects malformed hours", () => {
        for (const end of [undefined, "24:15", "25:00", "no-hour"]) expect(weeklyHoursError(day([{ start: "09:00", end }]), 30)).not.toBe("");
    });
    it("lets a business open the whole day, from midnight to midnight", () => {
        expect(weeklyHoursError(day([{ start: "00:00", end: "24:00" }]), 30)).toBe("");
        expect(weeklyHoursError(day([{ start: "24:00", end: "24:00" }]), 30)).not.toBe("");
    });
    it("checks every selected day, including personalized hours", () => {
        expect(weeklyHoursError([...day([{ start: "09:00", end: "10:00" }]), { weekDay: "Tuesday", hours: [{ start: "09:00", end: "09:20" }] }], 30)).not.toBe("");
    });
});
