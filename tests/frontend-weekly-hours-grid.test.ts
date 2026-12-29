// @vitest-environment jsdom
import { dayNames, describeWeek, withBreak } from "@/app/components/dashboard/weekly-schedule-form";
import { createElement, useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import WeeklyHoursGrid, { paintHours, weeklyColumns } from "@/app/components/dashboard/WeeklyHoursGrid";
import { WeeklyEditor, type WeeklyRow } from "@/app/components/dashboard/schedule-editors";
import AvailabilityPlanner from "@/app/components/dashboard/AvailabilityPlanner";
import { apiDelete, apiGet, apiPut } from "@/app/lib/api/client";
import type { Hours } from "@/app/lib/flexible-schedule";
import { openBasics } from "./dated-days";
import { accept, ask, escape, modal, press } from "./helpers/alerts";

// La Agenda tiene sus propias pruebas; aquí solo importa que la pestaña Calendario la use.
vi.mock("@/app/components/dashboard/AppointmentCalendar", async () => {
    const { createElement } = await import("react");
    return { default: ({ initialDay }: { initialDay: string }) => createElement("section", { "aria-label": "Agenda" }, initialDay) };
});
// Transport only is mocked. The real weekly form, grid, fields and validation run.
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPut: vi.fn(), apiPost: vi.fn(), apiDelete: vi.fn() }));
const endpoint = "/api/v1/business-schedule/weekly?businessId=7";
const save = vi.fn();
const props = { endpoint, venueEndpoint: "/api/v1/business-schedule/venues?businessId=7", services: [{ id: 2, name: "Servicio QA", catalogId: 3, durationMinutes: 30, state: true }], venues: [{ id: 4, name: "Sede QA", address: null, information: null, state: true }], onAddVenue: vi.fn(), onSave: save, onRemove: vi.fn(), onClose: vi.fn() };
const dialogs = HTMLDialogElement.prototype;
dialogs.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
dialogs.close ??= function (this: HTMLDialogElement) { this.open = false; };
// jsdom no desplaza la página.
HTMLElement.prototype.scrollIntoView = vi.fn();
beforeEach(() => { vi.clearAllMocks(); vi.mocked(apiPut).mockResolvedValue({ ok: true, data: {}, message: "Correcto" }); });
afterEach(cleanup);

describe("painting hours on the calendar", () => {
    const hours = (...pairs: string[]) => pairs.map(pair => ({ start: pair.slice(0, 5), end: pair.slice(6) }));
    it("paints group events and added dates apart from the usual hours", () => {
        render(createElement(WeeklyHoursGrid, { columns: [{ key: "day", label: "Lunes", hours: [{ start: "09:00", end: "18:00" }],
            special: [{ start: "11:00", end: "12:00", tone: "individual" }, { start: "15:00", end: "16:00", tone: "group" }] }] }));
        const cell = (from: string) => document.querySelector(`[aria-label^="Lunes, ${from}"]`)!;
        expect(cell("15:00").getAttribute("aria-label")).toContain("Evento grupal configurado");
        const fill = (from: string) => cell(from).closest("td")!.querySelector("span[aria-hidden]")!.className.match(/bg-[a-z]+-\d+/)![0];
        expect(new Set([fill("09:00"), fill("11:00"), fill("15:00")]).size).toBe(3);
        expect(fill("16:00")).toBe(fill("09:00"));
    });
    it("joins, splits and erases blocks, keeping the exact minutes outside them", () => {
        expect(paintHours(hours("08:00-10:00"), 600, 660, true)).toEqual(hours("08:00-11:00"));
        expect(paintHours(hours("08:00-17:00"), 720, 780, false)).toEqual(hours("08:00-12:00", "13:00-17:00"));
        expect(paintHours(hours("08:00-12:00", "13:00-17:00"), 720, 780, true)).toEqual(hours("08:00-17:00"));
        expect(paintHours(hours("08:15-17:20"), 540, 600, false)).toEqual(hours("08:15-09:00", "10:00-17:20"));
        expect(paintHours(hours("22:00-23:00"), 1380, 1440, true)).toEqual(hours("22:00-24:00"));
        expect(paintHours(hours("09:00-10:00"), 0, 1440, false)).toEqual([]);
    });
    it("paints a block of several days and hours by dragging, once", () => {
        const onChange = vi.fn();
        render(createElement(WeeklyHoursGrid, { columns: weeklyColumns({}), onChange }));
        const from = screen.getByRole("button", { name: /^Lunes, 08:00/ });
        fireEvent.pointerDown(from, { button: 0, pointerType: "mouse" });
        fireEvent.pointerEnter(screen.getByRole("button", { name: /^Martes, 09:00/ }));
        expect(onChange).not.toHaveBeenCalled();
        fireEvent.pointerUp(window);
        expect(onChange).toHaveBeenCalledExactlyOnceWith({ Monday: hours("08:00-09:30"), Tuesday: hours("08:00-09:30") });
        fireEvent.pointerEnter(screen.getByRole("button", { name: /^Viernes, 09:00/ }));
        expect(onChange).toHaveBeenCalledOnce();
    });
    it("does not start painting when a finger scrolls", () => {
        const onChange = vi.fn();
        render(createElement(WeeklyHoursGrid, { columns: weeklyColumns({}), onChange }));
        fireEvent.pointerDown(screen.getByRole("button", { name: /^Lunes, 08:00/ }), { button: 0, pointerType: "touch" });
        fireEvent.pointerEnter(screen.getByRole("button", { name: /^Lunes, 12:00/ }));
        fireEvent.pointerUp(window);
        expect(onChange).not.toHaveBeenCalled();
    });
    it("explains why a second break is not accepted", async () => {
        const onChange = vi.fn();
        render(createElement(WeeklyHoursGrid, { columns: weeklyColumns({ Monday: hours("08:00-10:00", "12:00-14:00") }), onChange, maxRanges: 2 }));
        await userEvent.click(screen.getByRole("button", { name: /^Lunes, 16:00/ }));
        expect(onChange).not.toHaveBeenCalled();
        expect(screen.getByRole("status").textContent).toContain("un solo descanso");
    });
    it("offers the 24 hours while editing and closes the last one at midnight", async () => {
        const onChange = vi.fn();
        render(createElement(WeeklyHoursGrid, { columns: weeklyColumns({ Monday: [{ start: "22:00", end: "23:00" }] }), onChange }));
        expect(screen.getAllByRole("button", { name: /^Lunes, / })).toHaveLength(48);
        await userEvent.click(screen.getByRole("button", { name: /^Lunes, 23:00/ }));
        expect(onChange).toHaveBeenLastCalledWith({ Monday: [{ start: "22:00", end: "23:30" }] });
        await userEvent.click(screen.getByRole("button", { name: /^Lunes, 23:30/ }));
        expect(onChange).toHaveBeenLastCalledWith({ Monday: [{ start: "22:00", end: "23:00" }, { start: "23:30", end: "24:00" }] });
    });
    it("always shows half hours, without a switch, and does not round the exact minutes", async () => {
        const onChange = vi.fn();
        render(createElement(WeeklyHoursGrid, { columns: weeklyColumns({ Monday: hours("08:30-17:15") }), onChange }));
        expect(screen.getAllByRole("button", { name: /^Lunes, / })).toHaveLength(48);
        expect(screen.queryByText(/medias horas|horas completas/)).toBeNull();
        expect(screen.getByRole("rowheader", { name: /^2:00\spm$/ }).className).toContain("font-bold");
        expect(screen.getByRole("rowheader", { name: /^2:30\spm$/ }).className).not.toContain("font-bold");
        expect(screen.getByRole("button", { name: /^Lunes, 17:00.*08:30–17:15/ }).getAttribute("aria-pressed")).toBe("false");
        await userEvent.click(screen.getByRole("button", { name: /^Lunes, 08:30/ }));
        expect(onChange).toHaveBeenCalledWith({ Monday: hours("09:00-17:15") });
    });
    it("supports touch-sized native buttons, arrow focus and keyboard selection", async () => {
        function Harness() {
            const [hours, setHours] = useState<Record<string, Hours[]>>({});
            return createElement(WeeklyHoursGrid, { columns: weeklyColumns(hours), onChange: changes => setHours({ ...hours, ...changes }) });
        }
        render(createElement(Harness));
        const monday = screen.getByRole("button", { name: /^Lunes, 08:00/ }); monday.focus();
        fireEvent.keyDown(monday, { key: "ArrowRight" });
        const tuesday = screen.getByRole("button", { name: /^Martes, 08:00/ });
        expect(document.activeElement).toBe(tuesday);
        await userEvent.keyboard(" ");
        expect(tuesday.getAttribute("aria-pressed")).toBe("true");
        expect(tuesday.className).toContain("min-h-11");
        expect(tuesday.closest("td")!.querySelector("svg.lucide-check")).toBeTruthy();
        expect(monday.closest("td")!.querySelector("svg")).toBeNull();
        fireEvent.keyDown(tuesday, { key: "ArrowDown", shiftKey: true });
        expect(screen.getByRole("button", { name: /^Martes, 08:30/ }).getAttribute("aria-pressed")).toBe("true");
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
        await userEvent.click(screen.getByRole("button", { name: "Usar plantilla" }));
        await userEvent.click(screen.getByRole("button", { name: /^Lunes a viernes8:00/ }));
        expect(apiPut).not.toHaveBeenCalled();
        await waitFor(() => expect(draft).toHaveBeenLastCalledWith({ dirty: true, busy: false }));
        const before = new Event("beforeunload", { cancelable: true }); window.dispatchEvent(before); expect(before.defaultPrevented).toBe(true);
        fireEvent.submit(screen.getByRole("form", { name: "Configurar horario habitual" }));
        await waitFor(() => expect(save).toHaveBeenCalledOnce());
        expect(apiPut).toHaveBeenCalledWith(endpoint, { venueId: null, serviceIds: null, days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map(weekDay => ({ weekDay, hours: [{ start: "08:00", end: "17:00" }] })) });
    });
    it("adds a Saturday cell without losing the other selected weekday ranges", async () => {
        render(createElement(WeeklyEditor, { ...props, rows: [] }));
        await userEvent.click(screen.getByRole("button", { name: /^Sábado, 09:00/ }));
        fireEvent.submit(screen.getByRole("form", { name: "Configurar horario habitual" }));
        await waitFor(() => expect(apiPut).toHaveBeenCalledOnce());
        const payload = vi.mocked(apiPut).mock.calls[0][1] as { days: { weekDay: string; hours: Hours[] }[] };
        expect(payload.days).toHaveLength(6);
        expect(payload.days.find(day => day.weekDay === "Friday")?.hours).toEqual([{ start: "09:00", end: "17:00" }]);
        expect(payload.days.find(day => day.weekDay === "Saturday")?.hours).toEqual([{ start: "09:00", end: "09:30" }]);
    });
    it("closes and reopens a day from its name, keeping its hours", async () => {
        render(createElement(WeeklyEditor, { ...props, rows: [] }));
        const day = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name}, (abierto|cerrado)$`) });
        await userEvent.click(day("Lunes"));
        await userEvent.click(screen.getByRole("button", { name: "Agregar descanso" }));
        await userEvent.click(screen.getByRole("button", { name: "Cerrar este día" }));
        expect(screen.getByRole("button", { name: "Lunes, cerrado" })).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Abrir este día" }));
        await userEvent.click(day("Domingo"));
        await userEvent.click(screen.getByRole("button", { name: "Abrir este día" }));
        fireEvent.submit(screen.getByRole("form", { name: "Configurar horario habitual" }));
        await waitFor(() => expect(apiPut).toHaveBeenCalledOnce());
        const payload = vi.mocked(apiPut).mock.calls[0][1] as { days: { weekDay: string; hours: Hours[] }[] };
        const lunch = [{ start: "09:00", end: "12:00" }, { start: "13:00", end: "17:00" }];
        expect(payload.days.find(day => day.weekDay === "Monday")?.hours).toEqual(lunch);
        expect(payload.days.find(day => day.weekDay === "Sunday")?.hours).toEqual(lunch);
    });
    it("calculates the week once, without counting breaks", () => {
        const day = (...ranges: string[]) => ranges.map(range => ({ start: range.slice(0, 5), end: range.slice(6) }));
        const week = describeWeek({ Monday: day("09:00-12:00", "13:00-17:15"), Saturday: day("20:00-24:00"), Sunday: [] });
        expect([week.hours, week.openDays, week.days.length]).toEqual(["11 h 15 min", 2, 7]);
        const words = week.days.map(({ label, hours, breaks }) => [label, hours, ...breaks].join("|").replaceAll("\u00a0", " "));
        expect(words[0]).toBe("Lunes|9:00 am – 5:15 pm|12:00 pm – 1:00 pm");
        expect(words[5]).toBe("Sábado|8:00 pm – medianoche");
        expect(words[6]).toBe("Domingo|");
        expect(describeWeek({})).toMatchObject({ hours: "0 h", openDays: 0 });
        expect(describeWeek({ Monday: day("09:00-09:30") }).hours).toBe("30 min");
    });
    it("shows the week, a day or an interval, following the calendar", async () => {
        render(createElement(WeeklyEditor, { ...props, rows: [], replaces: true }));
        const words = (element: Element) => element.textContent!.replaceAll("\u00a0", " ");
        const inspector = () => screen.getByRole("complementary");
        const inside = () => within(inspector());
        const bar = screen.getByRole("button", { name: "Guardar horario" }).closest(".sticky")!;
        expect(words(inspector())).toContain("40 h");
        expect(words(inspector())).toContain("5 de 7");
        expect(words(inspector())).toContain("Lunes a viernes9:00 am – 5:00 pm");
        expect(inside().getByRole("img", { name: "Cerrado: sábado y domingo" })).toBeTruthy();
        expect(words(bar)).toBe("Sin cambiosCancelarGuardar horario");

        // Tocar un bloque lo elige; no lo borra.
        await userEvent.click(screen.getByRole("button", { name: /^Lunes, 12:00/ }));
        expect(inspector().getAttribute("aria-labelledby")).toBeTruthy();
        expect(words(inspector())).toContain("Duración8 h");
        expect(words(bar)).toContain("Sin cambios");
        await userEvent.selectOptions(inside().getByRole("combobox", { name: "Final: hora" }), "12");
        expect(words(inspector())).toContain("Duración3 h");
        expect(words(bar)).toBe("Cambios sin guardarCancelarGuardar horario");
        // Una hora imposible se queda en el inspector y no se puede guardar.
        await userEvent.selectOptions(inside().getByRole("combobox", { name: "Final: hora" }), "08");
        expect(inside().getByRole("alert").textContent).toBe("El final debe ser después del inicio.");
        expect((screen.getByRole("button", { name: "Guardar horario" }) as HTMLButtonElement).disabled).toBe(true);
        await userEvent.selectOptions(inside().getByRole("combobox", { name: "Final: hora" }), "12");
        expect(inside().queryByRole("alert")).toBeNull();
        // Duplicar suma el intervalo a otro día.
        await userEvent.click(inside().getByRole("button", { name: "Duplicar intervalo" }));
        await userEvent.click(inside().getByRole("button", { name: "Sábado" }));
        await userEvent.click(inside().getByRole("button", { name: "Duplicar" }));
        // El día: copiar sus horas a otro.
        await userEvent.click(screen.getByRole("button", { name: "Martes, abierto" }));
        await userEvent.click(inside().getByRole("button", { name: "Copiar a otros días" }));
        await userEvent.click(inside().getByRole("button", { name: "Domingo" }));
        await userEvent.click(inside().getByRole("button", { name: "Copiar" }));
        await userEvent.click(inside().getAllByRole("button", { name: "Toda la semana" })[0]);
        expect(words(inside().getByRole("list", { name: "Horarios de la semana" }))).toBe("Lunes y sábado9:00 am – 12:00 pmMartes a viernes y domingo9:00 am – 5:00 pm");
        expect(words(inspector())).toContain("7 de 7");
        await userEvent.click(inside().getByRole("button", { name: "Restablecer cambios" }));
        expect(words(inspector())).toContain("40 h");
        expect(words(bar)).toContain("Sin cambios");
        const form = words(screen.getByRole("form", { name: "Configurar horario habitual" }));
        expect(form).toContain("reemplaza el horario actual");
        expect(form).toContain("Se repite todas las semanas, en todos los meses");
        expect(apiPut).not.toHaveBeenCalled();
    });
    it("erases by dragging or with the keyboard, and refuses a second break", async () => {
        render(createElement(WeeklyEditor, { ...props, rows: [] }));
        const cell = (name: RegExp) => screen.getByRole("button", { name });
        const drag = (from: RegExp, to: RegExp) => { fireEvent.pointerDown(cell(from), { button: 0, pointerType: "mouse" }); fireEvent.pointerEnter(cell(to)); fireEvent.pointerUp(window); };
        drag(/^Lunes, 12:00/, /^Lunes, 12:30/);
        expect(screen.getByRole("list", { name: "Horario del lunes" }).textContent!.replaceAll("\u00a0", " ")).toContain("Descanso 12:00 pm – 1:00 pm");
        drag(/^Lunes, 15:00/, /^Lunes, 15:30/);
        expect(screen.getByText(/Cada día admite un solo descanso/)).toBeTruthy();
        cell(/^Lunes, 14:00/).focus();
        await userEvent.keyboard("{Delete}");
        expect(cell(/^Lunes, 14:00/).getAttribute("aria-pressed")).toBe("false");
        expect(cell(/^Lunes, 10:00/).getAttribute("aria-pressed")).toBe("true");
    });
    it("opens around the configured hours and shows the rest on demand", async () => {
        render(createElement(WeeklyEditor, { ...props, rows: [{ id: 1, venueId: 4, weekDay: "Monday", startTime: "13:00", endTime: "17:00", service: { id: 2, name: "Servicio QA" } }] }));
        const first = () => screen.getAllByRole("rowheader")[0].textContent!.replaceAll("\u00a0", " ");
        expect(first()).toBe("12:00 pm");
        await userEvent.click(screen.getByRole("button", { name: /^Ver antes de las/ }));
        expect(first()).toBe("12:00 am");
        await userEvent.click(screen.getByRole("button", { name: /^Ver después de las/ }));
        expect(screen.getAllByRole("button", { name: /^Lunes, \d/ })).toHaveLength(48);
    });
    it("places a break at noon or halfway, only when both sides fit a booking", () => {
        const day = (range: string) => [{ start: range.slice(0, 5), end: range.slice(6) }];
        const text = (hours: Hours[] | null) => hours?.map(hour => `${hour.start}-${hour.end}`).join(" ");
        expect(text(withBreak(day("09:00-17:00"), 30))).toBe("09:00-12:00 13:00-17:00");
        expect(text(withBreak(day("14:00-20:00"), 30))).toBe("14:00-16:30 17:30-20:00");
        expect(withBreak(day("09:00-10:00"), 30)).toBeNull();
        expect(withBreak([...day("09:00-12:00"), ...day("13:00-17:00")], 30)).toBeNull();
        expect(dayNames(["Friday", "Monday", "Wednesday"])).toBe("Lunes, miércoles y viernes");
    });
    it("removes the saved schedule only after confirming, and stays open if it fails", async () => {
        const rows: WeeklyRow[] = [{ id: 1, venueId: 4, weekDay: "Monday", startTime: "09:00", endTime: "17:00", service: { id: 2, name: "Servicio QA" } }];
        render(createElement(WeeklyEditor, { ...props, rows }));
        await userEvent.click(screen.getByRole("button", { name: "Eliminar horario" }));
        await ask("¿Eliminar tu horario habitual?");
        await press("Cancelar");
        expect(modal()).toBeNull();
        expect(apiDelete).not.toHaveBeenCalled();
        vi.mocked(apiDelete).mockResolvedValueOnce({ ok: false, data: null, code: null, status: 500, message: "Sin conexión" }).mockResolvedValueOnce({ ok: true, data: null, message: "" });
        await userEvent.click(screen.getByRole("button", { name: "Eliminar horario" }));
        await ask("¿Eliminar tu horario habitual?");
        await press("Eliminar horario");
        expect((await ask("No pudimos eliminar el horario")).textContent).toContain("Sin conexión");
        expect(props.onRemove).not.toHaveBeenCalled();
        await press("Reintentar");
        await ask("¿Eliminar tu horario habitual?");
        await press("Eliminar horario");
        await waitFor(() => expect(props.onRemove).toHaveBeenCalledOnce());
        expect(apiDelete).toHaveBeenLastCalledWith(endpoint);
        expect(apiPut).not.toHaveBeenCalled();
    });
    it("only clears the draft when there is no saved schedule", async () => {
        render(createElement(WeeklyEditor, { ...props, rows: [] }));
        await userEvent.click(screen.getByRole("button", { name: "Limpiar horas" }));
        expect(screen.getByRole("complementary").textContent).toContain("0 de 7");
        expect((screen.getByRole("button", { name: "Limpiar horas" }) as HTMLButtonElement).disabled).toBe(true);
        expect(apiDelete).not.toHaveBeenCalled();
    });
    it("has no hour fields and cannot save an empty week", async () => {
        render(createElement(WeeklyEditor, { ...props, rows: [{ id: 1, venueId: 4, weekDay: "Monday", startTime: "09:00", endTime: "17:00", service: { id: 2, name: "Servicio QA" } }] }));
        expect(screen.queryByLabelText(/Desde|Hasta/)).toBeNull();
        expect(screen.queryByText("Personalizar horario por día")).toBeNull();
        screen.getByRole("button", { name: /^Lunes, 10:00/ }).focus();
        await userEvent.keyboard("{Delete}");
        expect((screen.getByRole("button", { name: "Guardar horario" }) as HTMLButtonElement).disabled).toBe(true);
        expect(screen.getByText("Para guardar, marca al menos una hora.")).toBeTruthy();
    });
    it("preserves existing non-hourly ranges on the original save contract", async () => {
        const rows: WeeklyRow[] = [{ id: 1, venueId: 4, weekDay: "Monday", startTime: "08:30", endTime: "17:15", service: { id: 2, name: "Servicio QA" } }];
        render(createElement(WeeklyEditor, { ...props, rows }));
        fireEvent.submit(screen.getByRole("form", { name: "Configurar horario habitual" }));
        await waitFor(() => expect(apiPut).toHaveBeenCalledWith(endpoint, { venueId: 4, serviceIds: null, days: [{ weekDay: "Monday", hours: [{ start: "08:30", end: "17:15" }] }] }));
    });
    it("can undo a template that replaced minute-based hours", async () => {
        render(createElement(WeeklyEditor, { ...props, rows: [{ id: 1, venueId: 4, weekDay: "Monday", startTime: "08:30", endTime: "17:15", service: { id: 2, name: "Servicio QA" } }] }));
        await userEvent.click(screen.getByRole("button", { name: "Usar plantilla" }));
        await userEvent.click(screen.getByRole("button", { name: /^Lunes a sábado/ }));
        expect(screen.getByText("Cambios sin guardar")).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Restablecer cambios" }));
        fireEvent.submit(screen.getByRole("form", { name: "Configurar horario habitual" }));
        await waitFor(() => expect(apiPut).toHaveBeenCalledWith(endpoint, expect.objectContaining({ days: [{ weekDay: "Monday", hours: [{ start: "08:30", end: "17:15" }] }] })));
    });
    it("renders real configured schedules in week/day/month views without new writes", async () => {
        vi.mocked(apiGet).mockImplementation(async url => {
            if (url.startsWith("/api/v1/catalog?")) return { ok: true, data: { catalogs: [{ id: 3, name: "QA", services: props.services }], pagination: { hasNextPage: false } }, message: "" };
            if (url.startsWith("/api/v1/business-schedule?")) return { ok: true, data: { entries: [], venues: props.venues, dated: [], blocks: [], weekly: [{ id: 1, venueId: 4, weekDay: "Monday", startTime: "08:30", endTime: "17:15", service: { id: 2, name: "Servicio QA" } }] }, message: "" };
            if (url.startsWith("/api/v1/schedule-block?")) return { ok: true, data: { blocks: [] }, message: "" };
            if (url.startsWith("/api/v1/appointment?")) return { ok: true, data: { appointments: [], pagination: { hasNextPage: false } }, message: "" };
            throw Error(`Unexpected QA request ${url}`);
        });
        render(createElement(AvailabilityPlanner, { businessId: 7, ownerId: 1 }));
        expect(screen.getByRole("region", { name: "Agenda" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Ver ocupación en Agenda" })).toBeNull();
        expect(await screen.findByText(/^Horarios configurados del/)).toBeTruthy();
        const block = screen.getByRole("button", { name: "Bloquear tiempo" });
        await waitFor(() => expect((block as HTMLButtonElement).disabled).toBe(false));
        await userEvent.click(block);
        expect(screen.queryByRole("region", { name: "Agenda" })).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: "mes siguiente" }));
        // Cada lunes con horario se ve disponible y los demás días, cerrados.
        await waitFor(() => expect(screen.queryAllByRole("button", { name: /^lunes, .*, disponible$/ }).length).toBeGreaterThan(3));
        expect(screen.getAllByRole("button", { name: /^martes, .*, cerrado$/ }).length).toBeGreaterThan(3);
        expect(apiPut).not.toHaveBeenCalled();
    });

});

describe("hours created before the shared schedule", () => {
    const row = (id: number, service: number, startTime: string) => ({ id, venueId: null, weekDay: "monday", startTime, endTime: "18:00", service: { id: service, name: `Servicio ${service}` } });
    function mockSchedule(weekly: object[], dated: object[] = []) {
        const services = [2, 3].map(id => ({ ...props.services[0], id, name: `Servicio ${id}` }));
        vi.mocked(apiGet).mockImplementation(async url => url.startsWith("/api/v1/catalog?")
            ? { ok: true, data: { catalogs: [{ id: 3, name: "QA", services }], pagination: { hasNextPage: false } }, message: "" }
            : { ok: true, data: { entries: [], venues: props.venues, dated, blocks: [], weekly }, message: "" });
        HTMLElement.prototype.scrollIntoView = vi.fn();
        render(createElement(AvailabilityPlanner, { businessId: 7, ownerId: 1 }));
    }
    async function openEditor() {
        const open = await screen.findByRole("button", { name: "Configurar horario" });
        await waitFor(() => expect((open as HTMLButtonElement).disabled).toBe(false));
        await userEvent.click(open);
        fireEvent.submit(screen.getByRole("form", { name: "Configurar horario habitual" }));
        await waitFor(() => expect(apiPut).toHaveBeenCalledOnce());
        return vi.mocked(apiPut).mock.calls[0][1];
    }
    it("starts the calendar from the current hours when every service shares them", async () => {
        mockSchedule([row(1, 2, "10:00"), row(2, 3, "10:00")]);
        expect(await openEditor()).toEqual({ venueId: null, serviceIds: null, days: [{ weekDay: "Monday", hours: [{ start: "10:00", end: "18:00" }] }] });
    });
    it("applies the first schedule to every service without asking for them", async () => {
        mockSchedule([]);
        expect(await openEditor()).toMatchObject({ venueId: null, serviceIds: null });
        expect(screen.queryByText(/Estás cambiando el horario que ya tienes/)).toBeNull();
        expect(screen.queryByText("Servicios con este horario")).toBeNull();
    });
    it("does not merge the hours of services that differ", async () => {
        mockSchedule([row(1, 2, "10:00"), row(2, 3, "12:00")]);
        const open = await screen.findByRole("button", { name: "Configurar horario" });
        await waitFor(() => expect((open as HTMLButtonElement).disabled).toBe(false));
        await userEvent.click(open);
        expect(screen.getByText(/Estás cambiando el horario que ya tienes/)).toBeTruthy();
        expect(screen.queryByText("Servicios con este horario")).toBeNull();
        await openBasics();
        const picker = screen.getByRole("button", { name: "Servicios con este horario Sin servicio definido" });
        expect(screen.queryByRole("checkbox")).toBeNull();
        await userEvent.click(picker);
        const option = (name: string) => screen.getByRole("checkbox", { name }) as HTMLInputElement;
        expect(option("Servicio 2").checked).toBe(false);
        await userEvent.click(option("Servicio 2"));
        expect(picker.textContent).toBe("Servicio 2");
        await userEvent.click(option("Todos los servicios"));
        expect(picker.textContent).toBe("Todos los servicios (2)");
        await userEvent.keyboard("{Escape}");
        expect(screen.queryByRole("checkbox")).toBeNull();
        expect(document.activeElement).toBe(picker);
        expect(screen.getByRole("button", { name: "Viernes, abierto" })).toBeTruthy();
        // Elegir uno solo y un lugar sigue siendo posible.
        await userEvent.click(picker);
        await userEvent.click(option("Servicio 3"));
        await userEvent.selectOptions(screen.getByRole("combobox", { name: "Lugar de atención" }), "4");
        await userEvent.click(screen.getByRole("button", { name: "Cerrar servicio y lugar" }));
        expect(screen.getByText("Servicio 2 · Sede QA")).toBeTruthy();
        fireEvent.submit(screen.getByRole("form", { name: "Configurar horario habitual" }));
        await waitFor(() => expect(apiPut).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ venueId: 4, serviceIds: [2] })));
    });
    it("edits a shared schedule saved without a venue instead of treating it as old hours", async () => {
        const managed = [2, 3].map(id => ({ ...row(id, id, "10:00"), managed: true }));
        mockSchedule(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].flatMap(weekDay => managed.map(item => ({ ...item, weekDay, id: item.id + weekDay.length * 10 }))));
        const open = await screen.findByRole("button", { name: "Editar horario" });
        expect(await screen.findAllByText("Horario habitual")).toHaveLength(2);
        expect(screen.queryByRole("button", { name: /^Quitar / })).toBeNull();
        await userEvent.click(open);
        expect(screen.getByText("Todos tus servicios, sin lugar definido")).toBeTruthy();
        expect((screen.getByRole("button", { name: "Guardar horario" }) as HTMLButtonElement).disabled).toBe(false);
    });
    it("removes an old opening from its day only after confirming", async () => {
        const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Costa_Rica" }).format(new Date());
        mockSchedule([], [{ id: 10, venueId: null, replacesWeekly: false, date: today, startTime: "09:00", endTime: "10:00", status: "available", service: { id: 2, name: "Servicio 2" } }]);
        vi.mocked(apiDelete).mockResolvedValueOnce({ ok: false, status: 409, data: null, code: null, message: "Conflicto QA" });
        await userEvent.click(await screen.findByRole("button", { name: /^Quitar Servicio 2/ }));
        await ask("¿Quitar este horario?");
        await escape();
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: /^Quitar Servicio 2/ })));
        expect(apiDelete).not.toHaveBeenCalled();
        await userEvent.click(screen.getByRole("button", { name: /^Quitar Servicio 2/ }));
        await ask("¿Quitar este horario?");
        const confirm = within(modal()!).getByRole("button", { name: "Quitar horario" });
        fireEvent.click(confirm); fireEvent.click(confirm);
        await waitFor(() => expect(apiDelete).toHaveBeenCalledOnce());
        expect(await accept("No pudimos quitar el horario")).toContain("Conflicto QA");
        vi.mocked(apiDelete).mockClear();
        vi.mocked(apiDelete).mockResolvedValue({ ok: true, data: null, message: "" });
        await userEvent.click(screen.getByRole("button", { name: /^Quitar Servicio 2/ }));
        await ask("¿Quitar este horario?");
        await press("Quitar horario");
        await accept("¡Horario eliminado correctamente!");
        expect(apiDelete).toHaveBeenCalledExactlyOnceWith("/api/v1/availability/10");
    });
    it("shows an opening for every service once and removes it whole", async () => {
        const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Costa_Rica" }).format(new Date());
        mockSchedule([], [2, 3].map(id => ({ id: id + 10, venueId: null, replacesWeekly: false, date: today, startTime: "09:00", endTime: "10:00", status: "available", service: { id, name: `Servicio ${id}` } })));
        vi.mocked(apiDelete).mockResolvedValueOnce({ ok: true, data: null, message: "" });
        const remove = await screen.findAllByRole("button", { name: /^Quitar .*9:00\sam – 10:00\sam/ });
        expect(remove).toHaveLength(1);
        await userEvent.click(remove[0]);
        await userEvent.click(screen.getByRole("button", { name: "Quitar horario" }));
        expect(apiDelete).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/business-schedule\?businessId=\d+&openingId=12$/));
    });
});
