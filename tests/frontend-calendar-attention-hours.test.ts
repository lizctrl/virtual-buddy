// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AppointmentCalendar from "@/app/components/dashboard/AppointmentCalendar";
import { attentionHours, type Openings } from "@/app/components/dashboard/attention-hours";
import { calendarInstant, weekDays } from "@/app/lib/calendar";
import { apiGet } from "@/app/lib/api/client";

vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPut: vi.fn(), apiPost: vi.fn(), apiDelete: vi.fn() }));
const venue = { id: 4, name: "Sede", address: null, information: null, state: true };
const service = { id: 2, name: "Corte" };
const row = { service, venueId: null, startTime: "09:00", endTime: "18:00" };
const openings: Openings = { venues: [venue], entries: [], dated: [], weekly: weekDays.slice(1, 6).map(weekDay => ({ ...row, weekDay, managed: true })) };
const today = "2026-12-29";
const block = (day: string, from: string, to: string) => ({ id: 1, startsAt: calendarInstant(day, from).toISOString(), endsAt: calendarInstant(day, to).toISOString() });
const hours = (day: string, change: Partial<Openings> = {}, blocks: ReturnType<typeof block>[] = []) =>
    attentionHours(day, { ...openings, ...change }, blocks, today).map(item => `${item.start}-${item.end}`);

describe("attention hours of a day", () => {
    it("repeats the weekly schedule in any later month, only on its days", () => {
        for (const day of ["2026-12-29", "2027-02-01", "2027-02-05", "2027-08-02"]) expect(hours(day)).toEqual(["09:00-18:00"]);
        expect(hours("2027-02-06")).toEqual([]);
        expect(hours("2026-12-28")).toEqual([]);
    });
    it("removes blocked time and ignores an inactive venue", () => {
        expect(hours("2027-02-01", {}, [block("2027-02-01", "12:00", "13:00")])).toEqual(["09:00-12:00", "13:00-18:00"]);
        expect(hours("2027-02-01", {}, [{ ...block("2027-01-31", "00:00", "01:00"), endsAt: calendarInstant("2027-02-03", "00:00").toISOString() }])).toEqual([]);
        expect(hours("2027-02-01", { venues: [{ ...venue, state: false }], weekly: openings.weekly.map(item => ({ ...item, venueId: 4 })) })).toEqual([]);
    });
    it("adds or replaces with dated openings, and leaves old hours out of a shared schedule", () => {
        const dated = { ...row, date: "2027-02-01", status: "available", startTime: "19:00", endTime: "24:00" };
        expect(hours("2027-02-01", { dated: [dated] })).toEqual(["09:00-18:00", "19:00-24:00"]);
        expect(hours("2027-02-01", { dated: [{ ...dated, replacesWeekly: true }] })).toEqual(["19:00-24:00"]);
        expect(hours("2027-02-01", { dated: [{ ...dated, status: "blocked", replacesWeekly: true }] })).toEqual(["09:00-18:00"]);
        expect(hours("2027-02-01", { weekly: [...openings.weekly, { ...row, weekDay: "Monday", startTime: "05:00" }] })).toEqual(["09:00-18:00"]);
        const entry = (mode: "EXACT" | "GROUP") => ({ id: 1, date: "2027-02-06", mode, replacesWeekly: false, hours: [], durationMinutes: 30, capacity: 1, venue, service,
            slots: [{ ...block("2027-02-06", "10:00", "10:30"), blocked: false, appointments: [] }] });
        expect(hours("2027-02-06", { entries: [entry("EXACT")] })).toEqual(["10:00-10:30"]);
        expect(hours("2027-02-06", { entries: [entry("GROUP")] })).toEqual([]);
    });
});

describe("attention hours on the calendar", () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-29T16:00:00Z") });
        vi.mocked(apiGet).mockImplementation(async url => ({ ok: true, message: "", data: url.includes("/business-schedule?")
            ? { ...openings, blocks: [] } : { appointments: [], pagination: { hasNextPage: false } } }) as never);
    });
    afterEach(() => { cleanup(); vi.useRealTimers(); vi.clearAllMocks(); });
    it("shows the owner the hours of a month without appointments, in month and day", async () => {
        render(createElement(AppointmentCalendar, { mode: "business", ownerId: 1, businessId: 7, initialDay: "2027-02-01" }));
        await userEvent.click(await screen.findByRole("button", { name: /^lunes, 1 de febrero, atiendes 9:00\sam – 6:00\spm$/ }));
        expect(await screen.findByText(/No hay citas para este día\. Atiendes 9:00\sam – 6:00\spm\./)).toBeTruthy();
        expect(screen.getByText("Horario de atención")).toBeTruthy();
    });
    it("shows no attention hours to a client", async () => {
        render(createElement(AppointmentCalendar, { mode: "personal", initialDay: "2027-02-01" }));
        await screen.findByRole("button", { name: /^lunes, 1 de febrero$/ });
        expect(screen.queryByText("Horario de atención")).toBeNull();
        expect(vi.mocked(apiGet).mock.calls.some(([url]) => url.includes("business-schedule"))).toBe(false);
    });
});
