import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiGet } from "@/app/lib/api/client";
import { loadServiceSchedule } from "@/app/components/dashboard/service-schedule";

vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn() }));
const get = vi.mocked(apiGet);
const failure = (status: number) => ({ ok: false as const, data: null, message: "Fallo QA identificado", status, code: null });
const weekly = (id: number) => ({ id, weekDay: "Monday", startTime: "09:00", endTime: "10:00" });
const dated = (id: number) => ({ id, date: "2027-01-04T00:00:00.000Z", status: "available", startTime: "11:00", endTime: "12:00" });
function page(key: "workingHours" | "availabilities", rows: (ReturnType<typeof weekly> | ReturnType<typeof dated>)[], hasNextPage = false) {
    return { ok: true as const, message: "", data: { [key]: rows, pagination: { hasNextPage } } };
}
beforeEach(() => { get.mockReset(); });

describe("complete owner legacy schedule reads", () => {
    it("loads all pages of both resources beyond the previous 100-row cutoff", async () => {
        get.mockImplementation(async url => {
            const u = new URL(url, "https://qa.test");
            const key = u.pathname.endsWith("workingHours") ? "workingHours" : "availabilities";
            const make = key === "workingHours" ? weekly : dated;
            return u.searchParams.get("page") === "1"
                ? page(key, Array.from({ length: 100 }, (_, i) => make(i + 1)), true)
                : page(key, [make(101)]);
        });
        const result = await loadServiceSchedule(9305);
        expect(result.ok && result.data.weekly).toHaveLength(101);
        expect(result.ok && result.data.dated).toHaveLength(101);
        expect(get).toHaveBeenCalledTimes(4);
        for (const [url] of get.mock.calls) {
            const p = new URL(url, "https://qa.test").searchParams;
            expect(p.get("serviceId")).toBe("9305");
            expect(p.get("state")).toBe("true");
            expect(p.get("limit")).toBe("100");
            expect(p.get("sortBy")).toBe("id");
            expect(p.get("sortOrder")).toBe("asc");
            expect(p.has("ownerId") || p.has("businessId")).toBe(false);
        }
    });
    it("discards the successful resource and earlier pages if a later page fails", async () => {
        get.mockImplementation(async url => {
            const u = new URL(url, "https://qa.test");
            if (u.pathname.endsWith("workingHours")) return page("workingHours", [weekly(1)]);
            return u.searchParams.get("page") === "1" ? page("availabilities", [dated(2)], true) : failure(503);
        });
        expect(await loadServiceSchedule(8)).toEqual(failure(503));
    });
    it("keeps authentication failures distinct from a genuinely empty schedule", async () => {
        get.mockImplementation(async url => url.includes("workingHours") ? failure(401) : page("availabilities", []));
        expect(await loadServiceSchedule(8)).toEqual(failure(401));
        get.mockImplementation(async url => page(url.includes("workingHours") ? "workingHours" : "availabilities", []));
        expect(await loadServiceSchedule(8)).toEqual({ ok: true, data: { weekly: [], dated: [] }, message: "Horario cargado." });
    });
    it("does not accumulate partial results across retries", async () => {
        get.mockImplementation(async url => url.includes("workingHours") ? page("workingHours", [weekly(1)]) : failure(429));
        expect((await loadServiceSchedule(8)).ok).toBe(false);
        get.mockImplementation(async url => page(url.includes("workingHours") ? "workingHours" : "availabilities", []));
        const retried = await loadServiceSchedule(8);
        expect(retried.ok && retried.data).toEqual({ weekly: [], dated: [] });
    });
    it("deduplicates an overlapping page without mutating the original rows", async () => {
        const row = dated(4);
        get.mockImplementation(async url => {
            const u = new URL(url, "https://qa.test");
            if (u.pathname.endsWith("workingHours")) return page("workingHours", []);
            return page("availabilities", [row], u.searchParams.get("page") === "1");
        });
        const result = await loadServiceSchedule(8);
        expect(result.ok && result.data.dated).toEqual([row]);
        expect(row).toEqual(dated(4));
    });
    it("stops requesting later pages after the selected service is left", async () => {
        let active = true;
        get.mockImplementation(async url => {
            if (url.includes("workingHours")) return page("workingHours", []);
            active = false;
            return page("availabilities", [dated(1)], true);
        });
        expect((await loadServiceSchedule(8, () => active)).ok).toBe(false);
        expect(get).toHaveBeenCalledTimes(2);
    });
});
