// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import AvailabilityPlanner from "@/app/components/dashboard/AvailabilityPlanner";
import BusinessOnboarding from "@/app/components/dashboard/BusinessOnboarding";
import { AppointmentDetail } from "@/app/components/dashboard/AgendaDay";
import { apiDelete, apiGet, apiPost, type ApiResult } from "@/app/lib/api/client";
import { calendarDate, calendarInstant } from "@/app/lib/calendar";
import type { AvailabilityEntry } from "@/app/lib/flexible-schedule";
import type { Appointment } from "@/app/components/dashboard/agenda-events";
import DateRangePicker from "@/app/components/calendar/DateRangePicker";

vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn(), apiDelete: vi.fn(), apiPut: vi.fn(), apiPatch: vi.fn() }));
const ok = <T,>(data: T) => ({ ok: true as const, data, message: "Correcto" });
const fail = (status: number, message: string) => ({ ok: false as const, data: null, code: null, status, message });
const pagination = { page: 1, limit: 100, totalPages: 1, totalItems: 1, itemsOnPage: 1, hasPreviousPage: false, hasNextPage: false };
const day = calendarDate(new Date());
const service = { id: 2, name: "Consulta QA", catalogId: 3, state: true, durationMinutes: 30 };
const venue = { id: 4, name: "Sala QA", address: null, information: null, state: true };
const entry: AvailabilityEntry = { id: 8, date: day, mode: "GROUP", service, venue, hours: [{ start: "23:00" }], durationMinutes: 30, capacity: 2, replacesWeekly: true,
    slots: [{ id: 12, startsAt: calendarInstant(day, "23:00").toISOString(), endsAt: calendarInstant(day, "23:30").toISOString(), blocked: false, appointments: [] }] };
let entries: AvailabilityEntry[];

beforeAll(() => {
    // jsdom does not implement the browser's top layer or layout. Native modality,
    // focus trapping and rendered geometry are checked separately in the browser.
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
    HTMLElement.prototype.scrollIntoView = vi.fn();
});
beforeEach(() => {
    vi.clearAllMocks();
    entries = [entry];
    vi.mocked(apiGet).mockImplementation(async (url: string) => {
        if (url.includes("/business-schedule?")) return ok({ entries, venues: [venue], weekly: [], dated: [], blocks: [] });
        if (url.includes("/catalog?")) return ok({ catalogs: [{ id: 3, name: "Bienestar", services: [service] }], pagination });
        if (url.includes("/schedule-block?")) return ok({ blocks: [] });
        if (url.includes("/workingHours?")) return ok({ workingHours: [], pagination });
        if (url.includes("/availability?")) return ok({ availabilities: [], pagination });
        throw new Error(`Unexpected frontend request: ${url}`);
    });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); document.body.innerHTML = ""; });

async function openRemoval() {
    render(createElement(AvailabilityPlanner, { businessId: 7 }));
    const button = await screen.findByRole("button", { name: "Eliminar" });
    await userEvent.click(button);
    return { button, panel: screen.getByRole("region", { name: "¿Eliminar esta disponibilidad?" }) };
}

describe("PR 11 availability removal interaction", () => {
    it("requires confirmation, explains replacement and restores focus without deleting on Escape", async () => {
        const { button, panel } = await openRemoval();
        expect(apiDelete).not.toHaveBeenCalled();
        expect(panel.textContent).toContain("Consulta QA");
        expect(panel.textContent).toContain("dejará de reemplazar");
        await waitFor(() => expect(document.activeElement?.textContent).toBe("¿Eliminar esta disponibilidad?"));
        await userEvent.keyboard("{Escape}");
        expect(screen.queryByRole("region", { name: "¿Eliminar esta disponibilidad?" })).toBeNull();
        expect(apiDelete).not.toHaveBeenCalled();
        await waitFor(() => expect(document.activeElement).toBe(button));
    });
    it("does not leave a heading frame that can steal focus from a later error", async () => {
        const frames: FrameRequestCallback[] = [];
        vi.spyOn(window, "requestAnimationFrame").mockImplementation(callback => { frames.push(callback); return frames.length; });
        vi.mocked(apiDelete).mockResolvedValueOnce({ ok: false, status: 503, data: null, code: null, message: "Fallo foco QA" });
        const { panel } = await openRemoval();
        expect(document.activeElement).toBe(within(panel).getByRole("heading"));
        await userEvent.click(within(panel).getByRole("button", { name: "Eliminar disponibilidad" }));
        const alert = await screen.findByRole("alert");
        expect(document.activeElement).toBe(alert);
        await act(async () => { for (const frame of frames) frame(0); });
        expect(document.activeElement).toBe(alert);
    });
    it.each(["confirmed", "pending"])("disables removal when a %s participant exists", async status => {
        entries = [{ ...entry, slots: [{ ...entry.slots[0], appointments: [{ status }] }] }];
        render(createElement(AvailabilityPlanner, { businessId: 7 }));
        const button = await screen.findByRole("button", { name: "Eliminar" });
        expect((button as HTMLButtonElement).disabled).toBe(true);
        await userEvent.click(button);
        expect(apiDelete).not.toHaveBeenCalled();
    });
    it.each([404, 409])("keeps a %s error and target, refreshes protection and permits a deliberate retry", async status => {
        const message = status === 409 ? "Hay reservas activas." : "Disponibilidad no encontrada.";
        vi.mocked(apiDelete).mockResolvedValueOnce(fail(status, message));
        const { panel } = await openRemoval();
        // Simulate the frame arriving before React commits the async error.
        const frame = vi.spyOn(window, "requestAnimationFrame").mockImplementation(callback => { callback(performance.now()); return 0; });
        await userEvent.click(within(panel).getByRole("button", { name: "Eliminar disponibilidad" }));
        const alert = await within(panel).findByRole("alert");
        expect(alert.textContent).toBe(message);
        await waitFor(() => expect(document.activeElement).toBe(alert));
        frame.mockRestore();
        expect(apiDelete).toHaveBeenCalledWith("/api/v1/business-schedule?businessId=7&id=8");
        expect(screen.getByRole("region", { name: "¿Eliminar esta disponibilidad?" })).toBe(panel);
        let finish!: (result: ApiResult<unknown>) => void;
        vi.mocked(apiDelete).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        entries = [];
        await userEvent.dblClick(within(panel).getByRole("button", { name: "Eliminar disponibilidad" }));
        expect(apiDelete).toHaveBeenCalledTimes(2); // One failed attempt, one deliberate retry.
        expect((within(panel).getByRole("button", { name: "Conservar disponibilidad" }) as HTMLButtonElement).disabled).toBe(true);
        await act(async () => finish(ok(null)));
        await waitFor(() => expect(screen.queryByRole("region", { name: "¿Eliminar esta disponibilidad?" })).toBeNull());
        expect(screen.getByText("Disponibilidad eliminada.")).toBeTruthy();
    });
    it("keeps a block draft mounted through a failed calendar refresh and retry", async () => {
        const successfulGet = vi.mocked(apiGet).getMockImplementation()!;
        render(createElement(AvailabilityPlanner, { businessId: 7 }));
        await userEvent.click(screen.getByRole("button", { name: "Mes" }));
        const create = await screen.findByRole("button", { name: "Nuevo bloqueo" });
        await waitFor(() => expect((create as HTMLButtonElement).disabled).toBe(false));
        await userEvent.click(create);
        const start = document.querySelector<HTMLInputElement>('input[name="blockStart"]')!;
        fireEvent.change(start, { target: { value: "2099-01-15" } });
        vi.mocked(apiGet).mockImplementation(async url => url.includes("/business-schedule?") ? fail(503, "No se pudo actualizar el calendario.") : successfulGet(url));
        await userEvent.click(screen.getAllByRole("button", { name: "mes siguiente" })[0]);
        const alert = await screen.findByRole("alert");
        expect(screen.getAllByRole("alert")).toHaveLength(1);
        expect(start.isConnected).toBe(true);
        expect(start.value).toBe("2099-01-15");
        expect(screen.queryByRole("form", { name: "Crear bloqueo" })).toBeNull();
        vi.mocked(apiGet).mockImplementation(successfulGet);
        await userEvent.click(within(alert).getByRole("button", { name: "Reintentar" }));
        await screen.findByRole("form", { name: "Crear bloqueo" });
        expect(document.querySelector('input[name="blockStart"]')).toBe(start);
        expect(start.value).toBe("2099-01-15");
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("shows one recoverable error and never invents an empty schedule on initial failure", async () => {
        const successfulGet = vi.mocked(apiGet).getMockImplementation()!;
        vi.mocked(apiGet).mockResolvedValue(fail(503, "Servicio temporalmente no disponible."));
        render(createElement(AvailabilityPlanner, { businessId: 7 }));
        const alert = await screen.findByRole("alert");
        expect(screen.getAllByRole("alert")).toHaveLength(1);
        expect((screen.getByRole("button", { name: "Horario no disponible" }) as HTMLButtonElement).disabled).toBe(true);
        expect(screen.queryByRole("button", { name: "Configurar horario" })).toBeNull();
        expect(screen.queryByText("No hay bloqueos vigentes.")).toBeNull();
        entries = [];
        vi.mocked(apiGet).mockImplementation(successfulGet);
        await userEvent.click(within(alert).getByRole("button", { name: "Reintentar" }));
        await waitFor(() => expect((screen.getByRole("button", { name: "Configurar horario" }) as HTMLButtonElement).disabled).toBe(false));
        await waitFor(() => expect(screen.queryAllByRole("alert")).toHaveLength(0));
    });
});

const appointment: Appointment = { id: 31, userId: 11, serviceId: 2, status: "confirmed", dueDate: "2099-01-15T15:00:00Z", endsAt: "2099-01-15T15:30:00Z", service,
    user: { name: "Ana", last_name: "QA" } };
function detailProps(appointmentValue = appointment, personal = false) {
    const trigger = document.createElement("button"); document.body.appendChild(trigger);
    return { appointment: appointmentValue, personal, trigger, anchor: new DOMRect(10, 10, 20, 20), close: vi.fn(), saving: null, actionError: "" };
}
describe("PR 11 reservation cancellation interaction", () => {
    it("keeps the reservation on Escape and restores focus to its cancellation trigger", async () => {
        const update = vi.fn();
        render(createElement(AppointmentDetail, { ...detailProps(), updateStatus: update }));
        const button = screen.getByRole("button", { name: "Cancelar cita" });
        await userEvent.click(button);
        expect(update).not.toHaveBeenCalled();
        expect(document.activeElement?.textContent).toBe("Conservar cita");
        fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
        expect(screen.queryByRole("region", { name: "¿Cancelar esta cita?" })).toBeNull();
        await waitFor(() => expect(document.activeElement).toBe(button));
    });
    it("cancels only the selected real participant and prevents a double submission", async () => {
        const second = { ...appointment, id: 32, userId: 12, user: { name: "Beto", last_name: "QA" } };
        const group = { ...appointment, id: -15, group: { slotId: 15, capacity: 2, blocked: false, participants: [appointment, second] } };
        let finish!: (value: boolean) => void;
        const update = vi.fn(() => new Promise<boolean>(resolve => { finish = resolve; }));
        render(createElement(AppointmentDetail, { ...detailProps(group), updateStatus: update }));
        await userEvent.click(screen.getByRole("button", { name: "Cancelar cita de Ana QA" }));
        expect(screen.getByRole("region", { name: "¿Cancelar esta cita?" }).textContent).toContain("únicamente el cupo");
        await userEvent.type(screen.getByLabelText("Motivo de la cancelación"), "Emergencia");
        await userEvent.dblClick(screen.getByRole("button", { name: "Sí, cancelar cita" }));
        expect(update).toHaveBeenCalledTimes(1);
        expect(update).toHaveBeenCalledWith(appointment, "cancelled", { reason: "Emergencia" });
        await act(async () => finish(true));
        await waitFor(() => expect(screen.queryByRole("region", { name: "¿Cancelar esta cita?" })).toBeNull());
        expect(screen.getByText("Cancelaste la cita de Ana QA.")).toBeTruthy();
        expect(screen.getByText("Beto QA")).toBeTruthy();
    });
    it("moves a booking to a free slot with its reason and keeps the status", async () => {
        const slot = { id: 9, startsAt: "2099-01-16T16:00:00.000Z", endsAt: "2099-01-16T16:30:00.000Z", durationMinutes: 30, venue: null, mode: "EXACT", remaining: 1, capacity: 1 };
        vi.mocked(apiGet).mockResolvedValue(ok({ slots: [{ ...slot, id: null, startsAt: "2099-01-15T16:00:00.000Z", endsAt: "2099-01-15T16:30:00.000Z" }, slot] }));
        const update = vi.fn().mockResolvedValue("accepted");
        const pending = { ...appointment, status: "pending" };
        render(createElement(AppointmentDetail, { ...detailProps(pending), updateStatus: update }));
        expect(screen.queryByRole("button", { name: /^Confirmar/ })).toBeNull();
        expect(screen.getByText("AQ").closest('[aria-hidden="true"]')).not.toBeNull();
        await userEvent.click(screen.getByRole("button", { name: "Reprogramar" }));
        await userEvent.selectOptions(await screen.findByLabelText("Nuevo día"), "2099-01-16");
        expect((screen.getByRole("button", { name: "Guardar nuevo horario" }) as HTMLButtonElement).disabled).toBe(true);
        expect(screen.getByRole("button", { name: "Volver" }).compareDocumentPosition(screen.getByRole("button", { name: "Guardar nuevo horario" }))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
        await userEvent.click(screen.getByRole("radio"));
        await userEvent.type(screen.getByLabelText("Motivo (opcional)"), "Cerramos antes");
        await userEvent.click(screen.getByRole("button", { name: "Guardar nuevo horario" }));
        expect(update).toHaveBeenCalledExactlyOnceWith(pending, "pending", { slot, reason: "Cerramos antes" });
        expect((await screen.findByRole("status")).textContent).toMatch(/pasó a .*16.*correo está en camino/);
    });
    it("blocks the client from the detail only with a reason", async () => {
        const owned = { ...appointment, service: { name: "Consulta QA", catalog: { business: { id: 7, name: "QA" } } } };
        vi.mocked(apiGet).mockResolvedValue(ok({ clients: [{ id: appointment.userId, block: null }] }));
        vi.mocked(apiPost).mockResolvedValue(ok({ moderation: {} }));
        render(createElement(AppointmentDetail, { ...detailProps(owned), updateStatus: vi.fn() }));
        await userEvent.click(await screen.findByRole("button", { name: "Bloquear cliente: Ana QA" }));
        await userEvent.click(screen.getByRole("button", { name: "Confirmar bloqueo" }));
        expect(apiPost).not.toHaveBeenCalled();
        await userEvent.type(screen.getByLabelText("Motivo del bloqueo"), "No llega");
        await userEvent.click(screen.getByRole("button", { name: "Confirmar bloqueo" }));
        expect(apiPost).toHaveBeenCalledExactlyOnceWith("/api/v1/moderation", { businessId: 7, userId: appointment.userId, status: "banned", reason: "No llega" });
        expect(await screen.findByText("Bloqueado")).toBeTruthy();
        expect(screen.getByRole("button", { name: "Desbloquear cliente: Ana QA" })).toBeTruthy();
    });
    it("never offers the client to move or block anything", () => {
        render(createElement(AppointmentDetail, { ...detailProps(appointment, true), updateStatus: vi.fn() }));
        expect(screen.queryByRole("button", { name: /Reprogramar|Bloquear/ })).toBeNull();
    });
    it("retains a failed confirmation and focuses its error", async () => {
        const props = detailProps(); const update = vi.fn().mockResolvedValue(false);
        const view = render(createElement(AppointmentDetail, { ...props, updateStatus: update }));
        await userEvent.click(screen.getByRole("button", { name: "Cancelar cita" }));
        await userEvent.type(screen.getByLabelText("Motivo de la cancelación"), "Emergencia");
        await userEvent.click(screen.getByRole("button", { name: "Sí, cancelar cita" }));
        view.rerender(createElement(AppointmentDetail, { ...props, updateStatus: update, actionError: "No se pudo cancelar. Reintenta." }));
        const alert = screen.getByRole("alert");
        await waitFor(() => expect(document.activeElement).toBe(alert));
        expect(screen.getByRole("region", { name: "¿Cancelar esta cita?" })).toBeTruthy();
    });
    it.each(["confirmed", "pending"])("lets the client cancel a future %s appointment once", async status => {
        let finish!: (value: boolean) => void;
        const update = vi.fn(() => new Promise<boolean>(resolve => { finish = resolve; }));
        const own = { ...appointment, status };
        render(createElement(AppointmentDetail, { ...detailProps(own, true), updateStatus: update }));
        expect(screen.queryByRole("button", { name: /Confirmar|Rechazar/ })).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: "Cancelar cita" }));
        expect(document.activeElement?.textContent).toBe("Conservar mi cita");
        expect(screen.getByRole("region", { name: "¿Cancelar tu cita?" }).textContent).not.toContain("Ana QA");
        await userEvent.dblClick(screen.getByRole("button", { name: "Sí, cancelar mi cita" }));
        expect(update).toHaveBeenCalledTimes(1);
        expect(update).toHaveBeenCalledWith(own, "cancelled");
        await act(async () => finish(true));
        await waitFor(() => expect(document.activeElement?.tagName).toBe("H4"));
        expect(screen.getByText("Cancelaste tu cita de Consulta QA.")).toBeTruthy();
    });
    it.each([[true, "accepted", "El aviso por correo está en camino para ti y para el negocio."], [true, "failed", "el negocio verá el aviso en Virtual Buddy."],
        [false, "accepted", "para ti y para el cliente."], [false, "unconfigured", "Avísale al cliente por otro medio."]] as const)(
        "reports a saved cancellation with its email outcome (personal=%s, %s)", async (personal, outcome, text) => {
            render(createElement(AppointmentDetail, { ...detailProps(appointment, personal), updateStatus: vi.fn().mockResolvedValue(outcome) }));
            await userEvent.click(screen.getByRole("button", { name: "Cancelar cita" }));
            if (!personal) await userEvent.type(screen.getByLabelText("Motivo de la cancelación"), "Emergencia");
            await userEvent.click(screen.getByRole("button", { name: /^Sí, cancelar/ }));
            const status = await screen.findByRole("status");
            expect(status.textContent).toMatch(/^(Cancelaste tu cita|Cancelaste la cita de Ana QA)/);
            expect(status.textContent).toContain(text);
        });
    it.each([["past", { dueDate: "2020-01-15T15:00:00Z", endsAt: "2020-01-15T15:30:00Z" }], ["cancelled", { status: "cancelled" }], ["rejected", { status: "rejected" }]])(
        "does not offer the client to cancel a %s appointment", (_label, change) => {
            render(createElement(AppointmentDetail, { ...detailProps({ ...appointment, ...change }, true), updateStatus: vi.fn() }));
            expect(screen.queryByRole("button", { name: "Cancelar cita" })).toBeNull();
        });
});

describe("PR 11 business draft discard interaction", () => {
    it("exits a pristine form directly without a write", async () => {
        const cancel = vi.fn(); render(createElement(BusinessOnboarding, { onCreated: vi.fn(), onCancel: cancel }));
        await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(cancel).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole("alertdialog")).toBeNull();
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("keeps dirty input and focus on Continue/Escape, and discards only explicitly", async () => {
        const cancel = vi.fn(); render(createElement(BusinessOnboarding, { onCreated: vi.fn(), onCancel: cancel }));
        const name = screen.getByRole("textbox", { name: "Nombre del negocio" });
        await userEvent.type(name, "Borrador QA");
        await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
        let dialog = screen.getByRole("alertdialog", { name: "Descartar nuevo negocio" });
        expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
        expect(document.activeElement?.textContent).toBe("Seguir editando");
        expect(cancel).not.toHaveBeenCalled();
        const dialogButtons = within(dialog).getAllByRole("button");
        // jsdom has no layout; only visibility for the two real controls is supplied.
        for (const button of dialogButtons) vi.spyOn(button, "getClientRects").mockReturnValue([new DOMRect(0, 0, 100, 44)] as unknown as DOMRectList);
        await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
        expect(document.activeElement?.textContent).toBe("Descartar y salir");
        await userEvent.keyboard("{Tab}");
        expect(document.activeElement?.textContent).toBe("Seguir editando");
        await userEvent.click(within(dialog).getByRole("button", { name: "Seguir editando" }));
        expect((name as HTMLInputElement).value).toBe("Borrador QA");
        await waitFor(() => expect(document.activeElement?.textContent).toBe("Cancelar"));
        await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
        dialog = screen.getByRole("alertdialog");
        fireEvent(dialog, new Event("cancel", { cancelable: true }));
        expect(screen.queryByRole("alertdialog")).toBeNull();
        expect((name as HTMLInputElement).value).toBe("Borrador QA");
        expect(cancel).not.toHaveBeenCalled();
        await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
        await userEvent.click(screen.getByRole("button", { name: "Descartar y salir" }));
        expect(cancel).toHaveBeenCalledTimes(1);
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("shares one collapsed keyboard help between both date range calendars", () => {
        const view = render(createElement(DateRangePicker, { start: day, end: day, disabled: false, onChange: vi.fn() }));
        expect(screen.getAllByText("Ayuda de teclado del calendario")).toHaveLength(1);
        const groups = view.container.querySelectorAll('[role="group"][aria-describedby]');
        expect(groups.length).toBe(2);
        const ids = [...groups].map(group => group.getAttribute("aria-describedby"));
        expect(ids[0]).toBe(ids[1]);
        expect(document.getElementById(ids[0]!)?.closest("details")?.open).toBe(false);
    });
});
