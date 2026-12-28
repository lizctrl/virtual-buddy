// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { createElement } from "react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CalendarDateNavigation from "@/app/components/calendar/CalendarDateNavigation";
import AppointmentList from "@/app/components/calendar/AppointmentList";
import type { Appointment } from "@/app/components/dashboard/agenda-events";

const row = (id: number, dueDate: string, status = "confirmed") => ({ id, userId: 1, serviceId: 2, status, dueDate, endsAt: null, service: { name: `Servicio ${id}` } }) as unknown as Appointment;
const days = ["2026-12-26", "2026-12-27", "2026-12-28", "2026-12-30"].map(day => new Date(`${day}T00:00:00Z`));
function show(rows: Appointment[], filtered = false, personal = false) {
    const byDay = new Map<string, Appointment[]>();
    for (const item of rows) byDay.set(item.dueDate.slice(0, 10), [...(byDay.get(item.dueDate.slice(0, 10)) ?? []), item]);
    render(createElement(AppointmentList, { days, byDay, personal, filtered, saving: null, actionError: null, updateStatus: undefined } as never));
}

describe("going to another date", () => {
    afterEach(cleanup);
    it("goes to the picked day at once and closes with Escape or a click outside", async () => {
        const onSelect = vi.fn(), onCancel = vi.fn();
        render(createElement(CalendarDateNavigation, { selected: "2026-12-27", trigger: { current: null }, onSelect, onCancel }));
        expect(document.activeElement?.getAttribute("data-calendar-day")).toBe("2026-12-27");
        await userEvent.click(screen.getByRole("button", { name: /miércoles, 9 de diciembre/ }));
        expect(onSelect).toHaveBeenCalledExactlyOnceWith("2026-12-09");
        expect(onCancel).not.toHaveBeenCalled();
        await userEvent.keyboard("{Escape}");
        expect(onCancel).toHaveBeenLastCalledWith(true);
        await userEvent.click(document.body);
        expect(onCancel).toHaveBeenLastCalledWith(false);
    });
});

describe("appointment list by day", () => {
    beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime("2026-12-27T18:00:00Z"); });
    afterEach(() => { cleanup(); vi.useRealTimers(); });
    const rows = [row(1, "2026-12-26T18:00:00Z"), row(2, "2026-12-27T20:00:00Z"), row(3, "2026-12-28T18:00:00Z"), row(4, "2026-12-28T20:00:00Z", "cancelled"), row(5, "2026-12-30T18:00:00Z")];

    it("starts with today and folds the past days", () => {
        show(rows);
        expect(screen.getAllByRole("heading", { level: 4 }).slice(0, 3).map(item => item.textContent)).toEqual(["Hoy domingo, 27 de diciembre", "Mañana lunes, 28 de diciembre", "miércoles, 30 de diciembre"]);
        const past = screen.getByText(/^Días anteriores/).closest("details")!;
        expect(past.open).toBe(false);
        expect(within(past).getByText("Servicio 1")).toBeTruthy();
    });
    it("does not count cancelled appointments but still shows them", () => {
        show(rows);
        const tomorrow = screen.getByRole("region", { name: /lunes, 28 de diciembre/ });
        expect(within(tomorrow).getByText("1 cita")).toBeTruthy();
        expect(within(tomorrow).getByText("Cancelada")).toBeTruthy();
    });
    it("leads with the client for the owner and with the service for the client", () => {
        const named = [{ ...row(2, "2026-12-27T20:00:00Z"), user: { name: "Ana", last_name: "QA" } } as unknown as Appointment];
        show(named);
        expect(screen.getByRole("button").textContent).toMatch(/Ana QA.*Servicio 2/);
        cleanup();
        show(named, false, true);
        expect(screen.getByRole("button").textContent).toMatch(/Servicio 2.*Negocio/);
    });
    it("marks only what needs the owner's attention, and always tells the client the status", () => {
        const pending = [row(2, "2026-12-27T20:00:00Z"), row(3, "2026-12-28T18:00:00Z", "pending")];
        show(pending);
        expect(screen.getByText("Confirmada").className).toBe("sr-only");
        expect(screen.getByText("Pendiente").className).not.toBe("sr-only");
        cleanup();
        show(pending, false, true);
        expect(screen.getByText("Confirmada").className).not.toBe("sr-only");
    });
    it.each([["filters are on", rows, true], ["every day has passed", rows.slice(0, 1), false]])("opens the past days when %s", (_name, items, filtered) => {
        show(items, filtered);
        expect(screen.getByText(/^Días anteriores/).closest("details")!.open).toBe(true);
    });
});
