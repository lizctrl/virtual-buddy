// @vitest-environment jsdom
import { createElement, useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import WeeklyHoursGrid, { toggleWholeHour, weeklyColumns } from "@/app/components/dashboard/WeeklyHoursGrid";
import { addBreak, removeBreak } from "@/app/components/dashboard/schedule-controls";
import { WeeklyEditor, type WeeklyRow } from "@/app/components/dashboard/schedule-editors";
import AvailabilityPlanner from "@/app/components/dashboard/AvailabilityPlanner";
import { apiGet, apiPut } from "@/app/lib/api/client";
import type { Hours } from "@/app/lib/flexible-schedule";

// Transport only is mocked. The real weekly form, grid, fields and validation run.
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPut: vi.fn(), apiPost: vi.fn(), apiDelete: vi.fn() }));
vi.mock("@/app/components/dashboard/BusinessAvailability", () => ({ default: () => null }));
const endpoint = "/api/v1/business-schedule/weekly?businessId=7";
const save = vi.fn();
const props = { endpoint, venueEndpoint: "/api/v1/business-schedule/venues?businessId=7", services: [{ id: 2, name: "Servicio QA", catalogId: 3, durationMinutes: 30, state: true }], venues: [{ id: 4, name: "Sede QA", address: null, information: null, state: true }], onAddVenue: vi.fn(), onSave: save, onClose: vi.fn() };
beforeEach(() => { vi.clearAllMocks(); vi.mocked(apiPut).mockResolvedValue({ ok: true, data: {}, message: "Correcto" }); });
afterEach(cleanup);

describe("controlled whole-hour schedule editing", () => {
    it("merges adjacent cells, preserves breaks and refuses a third interval", () => {
        expect(toggleWholeHour([{ start: "08:00", end: "10:00" }], 10)).toEqual([{ start: "08:00", end: "11:00" }]);
        expect(toggleWholeHour([{ start: "08:00", end: "17:00" }], 12)).toEqual([{ start: "08:00", end: "12:00" }, { start: "13:00", end: "17:00" }]);
        expect(toggleWholeHour([{ start: "08:00", end: "10:00" }, { start: "12:00", end: "14:00" }], 16)).toBeNull();
    });
    it("splits the day around a break and joins it back", () => {
        const split = addBreak([{ start: "09:00", end: "17:00" }]);
        expect(split).toEqual([{ start: "09:00", end: "12:00" }, { start: "13:00", end: "17:00" }]);
        expect(removeBreak(split, 1)).toEqual([{ start: "09:00", end: "17:00" }]);
        expect(addBreak([{ start: "14:00", end: "24:00" }])).toEqual([{ start: "14:00", end: "18:30" }, { start: "19:30", end: "24:00" }]);
        // Un horario corto o incompleto no se parte: se pide la hora.
        expect(addBreak([{ start: "09:00", end: "11:00" }])).toEqual([{ start: "09:00", end: "11:00" }, { start: "", end: "" }]);
        expect(removeBreak([{ start: "09:00", end: "11:00" }, { start: "", end: "" }], 1)).toEqual([{ start: "09:00", end: "11:00" }]);
    });
    it("offers the 24 hours while editing and closes the last one at midnight", async () => {
        const onChange = vi.fn();
        render(createElement(WeeklyHoursGrid, { columns: weeklyColumns({ Monday: [{ start: "22:00", end: "23:00" }] }), onChange }));
        expect(screen.getAllByRole("button", { name: /^Lunes, / })).toHaveLength(24);
        await userEvent.click(screen.getByRole("button", { name: /^Lunes, 23:00/ }));
        expect(onChange).toHaveBeenCalledWith("Monday", [{ start: "22:00", end: "24:00" }]);
    });
    it("does not round or rewrite minute-based ranges", () => {
        const hours = [{ start: "08:30", end: "17:15" }];
        expect(toggleWholeHour(hours, 9)).toBeNull();
        expect(hours).toEqual([{ start: "08:30", end: "17:15" }]);
        render(createElement(WeeklyHoursGrid, { columns: weeklyColumns({ Monday: hours }), onChange: vi.fn() }));
        expect(screen.getByText(/contiene horarios con minutos/)).toBeTruthy();
        expect(screen.queryByRole("button", { name: /^Lunes, 09:00/ })).toBeNull();
        expect(screen.getByLabelText(/Lunes, 09:00.*08:30–17:15/)).toBeTruthy();
    });
    it("supports touch-sized native buttons, arrow focus and keyboard selection", async () => {
        function Harness() {
            const [hours, setHours] = useState<Record<string, Hours[]>>({});
            return createElement(WeeklyHoursGrid, { columns: weeklyColumns(hours), onChange: (day, next) => setHours({ ...hours, [day]: next }) });
        }
        render(createElement(Harness));
        const monday = screen.getByRole("button", { name: /^Lunes, 08:00/ }); monday.focus();
        fireEvent.keyDown(monday, { key: "ArrowRight" });
        const tuesday = screen.getByRole("button", { name: /^Martes, 08:00/ });
        expect(document.activeElement).toBe(tuesday);
        await userEvent.keyboard(" ");
        expect(tuesday.getAttribute("aria-pressed")).toBe("true");
        expect(tuesday.className).toContain("min-h-11");
    });
    it("labels published configuration honestly without inferring free appointments", () => {
        render(createElement(WeeklyHoursGrid, { columns: [{ key: "day", label: "Lunes", hours: [{ start: "08:00", end: "17:00" }], blocks: [{ start: "12:00", end: "13:00" }] }] }));
        expect(screen.getByText(/Esta vista no indica cupos libres/)).toBeTruthy();
        expect(screen.getByLabelText(/Lunes, 12:00.*Bloqueo configurado/)).toBeTruthy();
        expect(screen.getByLabelText(/Lunes, 09:00.*Horario configurado/)).toBeTruthy();
        expect(screen.queryByRole("button", { name: /^Lunes,/ })).toBeNull();
    });
});

describe("weekly form integration with the existing API", () => {
    it("prepares Monday to Friday 08–17 without publishing until save", async () => {
        const draft = vi.fn(); render(createElement(WeeklyEditor, { ...props, rows: [], onDraftStateChange: draft }));
        await userEvent.click(screen.getByRole("button", { name: "Usar lunes a viernes, 8 a. m. a 5 p. m." }));
        expect(apiPut).not.toHaveBeenCalled();
        await waitFor(() => expect(draft).toHaveBeenLastCalledWith({ dirty: true, busy: false }));
        const before = new Event("beforeunload", { cancelable: true }); window.dispatchEvent(before); expect(before.defaultPrevented).toBe(true);
        fireEvent.submit(screen.getByRole("form", { name: "Configurar horario habitual" }));
        await waitFor(() => expect(save).toHaveBeenCalledOnce());
        expect(apiPut).toHaveBeenCalledWith(endpoint, { venueId: 4, serviceIds: [2], days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map(weekDay => ({ weekDay, hours: [{ start: "08:00", end: "17:00" }] })) });
    });
    it("adds a Saturday cell without losing the other selected weekday ranges", async () => {
        render(createElement(WeeklyEditor, { ...props, rows: [] }));
        await userEvent.click(screen.getByRole("button", { name: /^Sábado, 09:00/ }));
        fireEvent.submit(screen.getByRole("form", { name: "Configurar horario habitual" }));
        await waitFor(() => expect(apiPut).toHaveBeenCalledOnce());
        const payload = vi.mocked(apiPut).mock.calls[0][1] as { days: { weekDay: string; hours: Hours[] }[] };
        expect(payload.days).toHaveLength(6);
        expect(payload.days.find(day => day.weekDay === "Friday")?.hours).toEqual([{ start: "09:00", end: "17:00" }]);
        expect(payload.days.find(day => day.weekDay === "Saturday")?.hours).toEqual([{ start: "09:00", end: "10:00" }]);
    });
    it("saves a full day chosen from the hour lists", async () => {
        render(createElement(WeeklyEditor, { ...props, rows: [{ id: 1, venueId: 4, weekDay: "Monday", startTime: "09:07", endTime: "17:00", service: { id: 2, name: "Servicio QA" } }] }));
        expect((screen.getByLabelText("Desde: minutos") as HTMLSelectElement).value).toBe("07");
        await userEvent.selectOptions(screen.getByLabelText("Desde: minutos"), "00");
        await userEvent.selectOptions(screen.getByLabelText("Desde: hora"), "12 a. m.");
        await userEvent.selectOptions(screen.getByLabelText("Hasta: hora"), "Medianoche (fin del día)");
        fireEvent.submit(screen.getByRole("form", { name: "Configurar horario habitual" }));
        await waitFor(() => expect(apiPut).toHaveBeenCalledWith(endpoint, expect.objectContaining({ days: [{ weekDay: "Monday", hours: [{ start: "00:00", end: "24:00" }] }] })));
    });
    it("adds and removes a lunch break in plain words", async () => {
        render(createElement(WeeklyEditor, { ...props, rows: [] }));
        await userEvent.click(screen.getByRole("button", { name: /Agregar un descanso/ }));
        expect(screen.getByText("Descanso: de 12 p. m. a 1 p. m.")).toBeTruthy();
        expect(screen.queryByRole("button", { name: /Agregar un descanso/ })).toBeNull();
        expect((screen.getByLabelText("Después del descanso, desde: hora") as HTMLSelectElement).value).toBe("13");
        await userEvent.click(screen.getByRole("button", { name: "Quitar descanso" }));
        expect(screen.queryByText(/^Descanso:/)).toBeNull();
        expect((screen.getByLabelText("Hasta: hora") as HTMLSelectElement).value).toBe("17");
    });
    it("preserves existing non-hourly ranges on the original save contract", async () => {
        const rows: WeeklyRow[] = [{ id: 1, venueId: 4, weekDay: "Monday", startTime: "08:30", endTime: "17:15", service: { id: 2, name: "Servicio QA" } }];
        render(createElement(WeeklyEditor, { ...props, rows }));
        fireEvent.submit(screen.getByRole("form", { name: "Configurar horario habitual" }));
        await waitFor(() => expect(apiPut).toHaveBeenCalledWith(endpoint, { venueId: 4, serviceIds: [2], days: [{ weekDay: "Monday", hours: [{ start: "08:30", end: "17:15" }] }] }));
    });
    it("requires a decision before a preset replaces existing minute-based hours", async () => {
        render(createElement(WeeklyEditor, { ...props, rows: [{ id: 1, venueId: 4, weekDay: "Monday", startTime: "08:30", endTime: "17:15", service: { id: 2, name: "Servicio QA" } }] }));
        await userEvent.click(screen.getByRole("button", { name: "Usar lunes a viernes, 8 a. m. a 5 p. m." }));
        expect(screen.getByRole("group", { name: "Reemplazar horario del borrador" })).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Conservar mis horas" }));
        fireEvent.submit(screen.getByRole("form", { name: "Configurar horario habitual" }));
        await waitFor(() => expect(apiPut).toHaveBeenCalledWith(endpoint, expect.objectContaining({ days: [{ weekDay: "Monday", hours: [{ start: "08:30", end: "17:15" }] }] })));
    });
    it("renders real configured schedules in week/day/month views without new writes", async () => {
        vi.mocked(apiGet).mockImplementation(async url => {
            if (url.startsWith("/api/v1/catalog?")) return { ok: true, data: { catalogs: [{ id: 3, name: "QA", services: props.services }], pagination: { hasNextPage: false } }, message: "" };
            if (url.startsWith("/api/v1/business-schedule?")) return { ok: true, data: { entries: [], venues: props.venues, dated: [], blocks: [], weekly: [{ id: 1, venueId: 4, weekDay: "Monday", startTime: "08:30", endTime: "17:15", service: { id: 2, name: "Servicio QA" } }] }, message: "" };
            throw Error(`Unexpected QA request ${url}`);
        });
        const viewAgenda = vi.fn();
        render(createElement(AvailabilityPlanner, { businessId: 7, onViewAgenda: viewAgenda }));
        const table = await screen.findByRole("table", { name: /Configuración de la semana/ });
        expect(within(table).getAllByRole("columnheader")).toHaveLength(8);
        expect(table.textContent).toContain("Horario configurado");
        expect(screen.getByText(/Esta vista no indica cupos libres/)).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Día" }));
        expect(within(screen.getByRole("table", { name: /Configuración del día/ })).getAllByRole("columnheader")).toHaveLength(2);
        await userEvent.click(screen.getByRole("button", { name: "Mes" }));
        expect(screen.queryByRole("table", { name: /Configuración del día/ })).toBeNull();
        expect(screen.getByRole("button", { name: "Mes" }).getAttribute("aria-pressed")).toBe("true");
        await userEvent.click(screen.getByRole("button", { name: "Ver ocupación en Agenda" }));
        expect(viewAgenda).toHaveBeenCalledOnce();
        expect(apiPut).not.toHaveBeenCalled();
    });

});
