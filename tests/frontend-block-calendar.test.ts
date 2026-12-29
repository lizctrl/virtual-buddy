// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import AvailabilityPlanner from "@/app/components/dashboard/AvailabilityPlanner";
import { apiDelete, apiGet, apiPost } from "@/app/lib/api/client";

// La Agenda tiene sus propias pruebas; aquí solo importa que la pestaña Calendario la use.
vi.mock("@/app/components/dashboard/AppointmentCalendar", async () => {
    const { createElement } = await import("react");
    return { default: ({ initialDay }: { initialDay: string }) => createElement("section", { "aria-label": "Agenda" }, initialDay) };
});
// The real calendar and dialog run against a simulated transport.
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPut: vi.fn(), apiPost: vi.fn(), apiDelete: vi.fn() }));
const endpoint = "/api/v1/schedule-block?businessId=7";
const ok = <T,>(data: T) => ({ ok: true as const, data, message: "" });
const failure = (message: string) => ({ ok: false as const, status: 503, data: null, code: null, message });
let blocks: { id: number; startsAt: string; endsAt: string }[] = [];
let scheduleFails = false;

beforeAll(() => {
    HTMLElement.prototype.scrollIntoView = vi.fn();
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
});
beforeEach(() => {
    vi.clearAllMocks();
    // Lunes 4 de enero de 2027, 10:30 a. m. en Costa Rica.
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-04T16:30:00Z") });
    blocks = [];
    scheduleFails = false;
    vi.mocked(apiPost).mockResolvedValue(ok({}));
    vi.mocked(apiDelete).mockResolvedValue(ok(null));
    vi.mocked(apiGet).mockImplementation(async url => url.startsWith("/api/v1/catalog?")
        ? ok({ catalogs: [], pagination: { hasNextPage: false } })
        : scheduleFails ? failure("Sin conexión QA") : url.startsWith("/api/v1/appointment?") ? ok({ appointments: [], pagination: { hasNextPage: false } }) : ok({ entries: [], venues: [], dated: [], weekly: [], blocks }));
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

async function open(start = true) {
    render(createElement(AvailabilityPlanner, { businessId: 7, ownerId: 1 }));
    const button = screen.getByRole("button", { name: "Bloquear tiempo" });
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
    if (!start) return;
    await userEvent.click(button);
    // Sin los bloqueos guardados todavía no se puede elegir.
    await waitFor(() => expect(screen.getByRole("region", { name: "Bloquear tiempo" }).querySelector("[data-zoom]")!.getAttribute("aria-busy")).toBe("false"));
    // Al abrir, el foco pasa al calendario en el siguiente cuadro; antes de eso le quitaría el foco a la prueba.
    await waitFor(() => expect(screen.getByRole("region", { name: "Bloquear tiempo" }).contains(document.activeElement)).toBe(true));
}
const cell = (name: RegExp) => screen.getByRole("button", { name });
const words = (element: Element) => element.textContent!.replaceAll("\u00a0", " ");
const confirm = (name: string) => userEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name }));


const sent = (index = -1) => vi.mocked(apiPost).mock.calls.at(index)![1] as { blocks: object[]; dryRun?: boolean; reason?: string; keepReservations?: boolean };
const save = () => userEvent.click(cell(/^Guardar bloqueos$/));
const bar = () => words(cell(/^Guardar bloqueos$/).closest(".sticky")!);
const pressed = (name: RegExp) => cell(name).getAttribute("aria-pressed");
const see = (name: "Año" | "Mes" | "Semana" | "Día") => userEvent.click(within(screen.getByLabelText("Vista del calendario")).getByRole("button", { name }));
const drag = (from: RegExp, to: RegExp) => { fireEvent.pointerDown(cell(from), { button: 0, pointerType: "mouse" }); fireEvent.pointerMove(cell(to)); fireEvent.pointerUp(window); };
const review = (reservations = 0) => ok({ blocks: [], reservations, firstReservations: reservations ? ["2027-01-06T16:00:00Z"] : [] });
const stored = (...ids: number[]) => ok({ blocks: ids.map(id => ({ id })), reservations: 0, firstReservations: [] });

describe("blocking time on the calendar", () => {
    beforeEach(() => { vi.mocked(apiPost).mockImplementation(async (_url, body) => (body as { dryRun?: boolean }).dryRun ? review() : stored(31)); });

    it("selects a day with one click, saves it once and undoes it", async () => {
        await open();
        expect(screen.queryByRole("button", { name: "Guardar bloqueos" })).toBeNull();
        expect((cell(/^domingo, 3 de enero/) as HTMLButtonElement).disabled).toBe(true);
        await userEvent.click(cell(/^viernes, 8 de enero/));
        expect(bar()).toContain("1 día seleccionado8 de enero");
        expect(apiPost).not.toHaveBeenCalled();
        const button = cell(/^Guardar bloqueos$/);
        fireEvent.click(button); fireEvent.click(button);
        expect(await screen.findByText(/^Bloqueo guardado: 8 de enero\.$/)).toBeTruthy();
        expect(apiPost).toHaveBeenCalledTimes(2);
        expect(sent(0)).toMatchObject({ dryRun: true });
        expect(sent()).toEqual({ blocks: [{ startsAt: "2027-01-08T00:00", endsAt: "2027-01-09T00:00" }] });
        expect(vi.mocked(apiPost).mock.calls[0][0]).toBe(endpoint);
        expect(pressed(/^viernes, 8 de enero/)).toBe("false");
        await waitFor(() => expect((cell(/^viernes, 8 de enero/) as HTMLButtonElement).disabled).toBe(false));
        await userEvent.click(screen.getAllByRole("button", { name: "Deshacer" }).at(-1)!);
        expect(apiDelete).toHaveBeenCalledExactlyOnceWith(`${endpoint}&ids=31`);
        expect(await screen.findByText("Bloqueo deshecho.")).toBeTruthy();
    });
    it("deselects, undoes and redoes with buttons and keys, and Escape clears", async () => {
        await open();
        await userEvent.click(cell(/^martes, 5 de enero/));
        await userEvent.click(cell(/^jueves, 7 de enero/));
        expect(bar()).toContain("2 días seleccionados");
        await userEvent.click(cell(/^jueves, 7 de enero/));
        expect(bar()).toContain("1 día seleccionado");
        fireEvent.keyDown(window, { key: "z", metaKey: true });
        expect(bar()).toContain("2 días seleccionados");
        fireEvent.keyDown(window, { key: "Z", ctrlKey: true, shiftKey: true });
        expect(bar()).toContain("1 día seleccionado");
        await userEvent.click(cell(/^Deshacer$/));
        fireEvent.keyDown(window, { key: "Escape" });
        expect(screen.queryByRole("button", { name: "Guardar bloqueos" })).toBeNull();
        await userEvent.click(cell(/^Deshacer$/));
        expect(bar()).toContain("2 días seleccionados");
    });
    it("selects ranges by dragging and with Shift, a week and the month", async () => {
        await open();
        drag(/^martes, 5 de enero/, /^jueves, 7 de enero/);
        expect(bar()).toContain("3 días seleccionados5 al 7 de enero");
        // El clic que cierra el arrastre no quita el último día.
        fireEvent.click(cell(/^jueves, 7 de enero/), { detail: 1 });
        expect(pressed(/^jueves, 7 de enero/)).toBe("true");
        await userEvent.click(cell(/^Limpiar/));
        await userEvent.click(cell(/^lunes, 11 de enero/));
        fireEvent.click(cell(/^miércoles, 13 de enero/), { detail: 1, shiftKey: true });
        expect(bar()).toContain("3 días seleccionados11 al 13 de enero");
        await userEvent.click(cell(/^Seleccionar semana del 11 al 17/));
        expect(bar()).toContain("7 días seleccionados11 al 17 de enero");
        await userEvent.click(cell(/^Todo el mes$/));
        expect(bar()).toContain("1 mes seleccionadoEnero");
        await userEvent.click(cell(/^enero de 2027: seleccionar todo el mes$/));
        expect(screen.queryByRole("button", { name: "Guardar bloqueos" })).toBeNull();
    });
    it("opens a day with a double click without blocking it, then drags two hours", async () => {
        await open();
        await userEvent.dblClick(cell(/^miércoles, 6 de enero/));
        expect(screen.queryByRole("button", { name: "Guardar bloqueos" })).toBeNull();
        drag(/^miércoles, 6 de enero, 12:00\spm/, /^miércoles, 6 de enero, 1:30\spm/);
        expect(bar()).toContain("2 horas seleccionadas6 de enero, 12:00 pm – 2:00 pm");
        drag(/^miércoles, 6 de enero, 1:30\spm/, /^miércoles, 6 de enero, 2:30\spm/);
        expect(bar()).toContain("12:00 pm – 3:00 pm");
        drag(/^miércoles, 6 de enero, 1:00\spm/, /^miércoles, 6 de enero, 3:00\spm/);
        expect(bar()).toContain("2:00 pm – 5:00 pm");
        await userEvent.click(cell(/^Editar 6 de enero/));
        const popover = within(screen.getByRole("dialog"));
        fireEvent.change(popover.getByLabelText("Hasta"), { target: { value: "13:00" } });
        expect(popover.getByRole("alert").textContent).toContain("después del inicio");
        fireEvent.change(popover.getByLabelText("Hasta"), { target: { value: "16:15" } });
        await userEvent.type(popover.getByRole("textbox", { name: /^Motivo/ }), " Capacitación ");
        await userEvent.click(popover.getByRole("button", { name: "Aplicar horas" }));
        await save();
        await screen.findByText(/^Bloqueo guardado/);
        expect(sent()).toEqual({ blocks: [{ startsAt: "2027-01-06T14:00", endsAt: "2027-01-06T16:15" }], reason: "Capacitación" });
    });
    it("keeps a selected month while opening a day to leave some hours free", async () => {
        await open();
        await see("Año");
        await userEvent.click(cell(/^febrero de 2027/));
        await userEvent.dblClick(cell(/^febrero de 2027/));
        expect(bar()).toContain("1 mes seleccionadoFebrero");
        await userEvent.dblClick(await screen.findByRole("button", { name: /^miércoles, 10 de febrero/ }));
        await userEvent.click(cell(/^miércoles, 10 de febrero, 9:00\sam/));
        await see("Año");
        expect(cell(/^febrero de 2027/).getAttribute("aria-label")).toContain("selección parcial");
        await save();
        await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Guardar bloqueos" }));
        await screen.findByText(/^Bloqueo guardado/);
        expect(sent().blocks).toEqual([{ startsAt: "2027-02-01T00:00", endsAt: "2027-02-10T09:00" }, { startsAt: "2027-02-10T09:30", endsAt: "2027-03-01T00:00" }]);
    });
    it("lets a finger choose hours after touching a day, and dates without dragging", async () => {
        await open();
        await userEvent.click(cell(/^viernes, 8 de enero/));
        await userEvent.click(cell(/^Elegir horas$/));
        expect(screen.queryByRole("button", { name: "Guardar bloqueos" })).toBeNull();
        await userEvent.click(cell(/^viernes, 8 de enero, 11:30\spm/));
        expect(bar()).toContain("11:30 pm – medianoche");
        await userEvent.click(cell(/^Limpiar/));
        await userEvent.click(cell(/^Elegir fechas$/));
        await userEvent.click(cell(/^Último día/));
        await userEvent.click(within(screen.getByRole("group", { name: "Último día" })).getByRole("button", { name: /^lunes, 11 de enero/ }));
        await userEvent.click(cell(/^Seleccionar días$/));
        expect(bar()).toContain("4 días seleccionados8 al 11 de enero");
    });
    it("warns about appointments and never cancels them", async () => {
        vi.mocked(apiPost).mockImplementation(async (_url, body) => (body as { dryRun?: boolean }).dryRun ? review(1) : ok({ blocks: [{ id: 5 }], reservations: 1, firstReservations: [] }));
        await open();
        await userEvent.click(cell(/^miércoles, 6 de enero/));
        await save();
        const dialog = await screen.findByRole("alertdialog");
        expect(dialog.textContent).toContain("Ya tienes una cita en ese tiempo");
        expect(dialog.textContent).toContain("No se cancela.");
        expect(apiPost).toHaveBeenCalledTimes(1);
        await confirm("Bloquear igual");
        expect(await screen.findByText(/La cita que tenías se conserva\./)).toBeTruthy();
        expect(sent()).toMatchObject({ keepReservations: true });
    });
    it("keeps the draft when the server fails, and asks before leaving it", async () => {
        await open();
        await userEvent.click(cell(/^viernes, 8 de enero/));
        vi.mocked(apiPost).mockResolvedValueOnce(failure("Fallo QA"));
        await save();
        const alert = await screen.findByRole("alert");
        expect(alert.textContent).toBe("Fallo QA");
        expect(document.activeElement).toBe(alert);
        expect(bar()).toContain("1 día seleccionado");
        const leaving = new Event("beforeunload", { cancelable: true });
        window.dispatchEvent(leaving);
        expect(leaving.defaultPrevented).toBe(true);
        await userEvent.click(cell(/^Cancelar$/));
        await userEvent.click(await screen.findByRole("button", { name: /^Descartar/ }));
        expect(screen.getByRole("region", { name: "Agenda" })).toBeTruthy();
    });
    it("moves through days and hours with the arrow keys", async () => {
        await open();
        cell(/^martes, 5 de enero/).focus();
        await userEvent.keyboard("{ArrowRight}{Enter}");
        expect(pressed(/^miércoles, 6 de enero/)).toBe("true");
        await userEvent.click(cell(/^Limpiar/));
        await see("Semana");
        cell(/^martes, 5 de enero, 9:00\sam/).focus();
        await userEvent.keyboard("{ArrowDown}{ArrowRight} ");
        expect(bar()).toContain("6 de enero, 9:30 am – 10:00 am");
    });
    it("shows saved blocks and removes one, keeping it when the server fails", async () => {
        blocks = [{ id: 12, startsAt: "2027-01-06T18:00:00Z", endsAt: "2027-01-06T21:00:00Z" }, { id: 14, startsAt: "2027-01-07T06:00:00Z", endsAt: "2027-01-08T06:00:00Z" }];
        await open();
        const full = await screen.findByRole("button", { name: /^jueves, 7 de enero, bloqueado/ });
        expect(full.querySelector("svg.lucide-ban")).toBeTruthy();
        expect(words(cell(/^miércoles, 6 de enero, .*bloqueo parcial, 12:00\spm – 3:00\spm/))).toContain("12:00 pm – 3:00 pm");
        // Un día ya bloqueado no se vuelve a elegir: se ofrece quitarlo.
        await userEvent.click(full);
        expect(screen.queryByRole("button", { name: "Guardar bloqueos" })).toBeNull();
        await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Quitar bloqueo" }));
        vi.mocked(apiDelete).mockResolvedValueOnce(failure("Fallo QA"));
        await confirm("Quitar bloqueo");
        expect((await screen.findByRole("alert")).textContent).toBe("Fallo QA");
        blocks = blocks.slice(0, 1);
        await confirm("Quitar bloqueo");
        expect(apiDelete).toHaveBeenLastCalledWith(`${endpoint}&id=14`);
        expect(await screen.findByText(/^Bloqueo quitado: el jueves 7 de enero/)).toBeTruthy();
        await waitFor(() => expect(screen.queryByRole("button", { name: /^jueves, 7 de enero, bloqueado/ })).toBeNull());
    });
    it("says when the calendar did not load, and retries", async () => {
        await open();
        scheduleFails = true;
        await userEvent.click(cell(/^mes siguiente$/));
        const alert = await screen.findByRole("alert");
        expect(alert.textContent).toContain("Sin conexión QA");
        scheduleFails = false;
        await userEvent.click(within(alert).getByRole("button", { name: "Reintentar" }));
        await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    });
    it("removes a block from the day chosen in the calendar", async () => {
        blocks = [{ id: 13, startsAt: "2027-01-04T06:00:00Z", endsAt: "2027-01-09T06:00:00Z" }];
        await open(false);
        await userEvent.click(await screen.findByRole("button", { name: /^Quitar bloqueo, / }));
        expect(screen.getByRole("alertdialog").textContent).toContain("del lunes 4 al viernes 8 de enero");
        await confirm("Quitar bloqueo");
        expect(apiDelete).toHaveBeenCalledExactlyOnceWith(`${endpoint}&id=13`);
    });
});
