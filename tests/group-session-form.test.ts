import { describe, expect, it } from "vitest";
import { groupSessionPreview } from "@/app/components/dashboard/group-session-form";

describe("group session form preview", () => {
    it("shows a valid end time and accepts the API's exact midnight boundary", () => {
        expect(groupSessionPreview("15:30", "90", "15")).toMatchObject({ validEnd: true, validCapacity: true, endTime: "17:00" });
        expect(groupSessionPreview("23:00", "60", "1").endTime).toBe("24:00");
        expect(groupSessionPreview("23:00", "61", "1")).toMatchObject({ validEnd: false, endTime: "" });
    });
    it("never presents malformed or missing times as a valid session", () => {
        for (const start of ["", "9:00", "24:00", "09:60", "-1:00", "12:30:00"])
            expect(groupSessionPreview(start, "60", "10")).toMatchObject({ validStart: false, validEnd: false, endTime: "" });
    });
    it("requires whole, bounded duration and capacity without treating blanks as numbers", () => {
        for (const duration of ["", " ", "0", "-1", "1.5", "481", "NaN"])
            expect(groupSessionPreview("09:00", duration, "10").validDuration).toBe(false);
        for (const capacity of ["", " ", "0", "-1", "1.5", "2147483648", "Infinity"])
            expect(groupSessionPreview("09:00", "60", capacity).validCapacity).toBe(false);
        expect(groupSessionPreview("09:00", "480", "2147483647")).toMatchObject({ validDuration: true, validCapacity: true });
    });
});
