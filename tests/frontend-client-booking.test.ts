// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ServiceDetailPage from "@/app/(app)/services/[id]/page";
import { apiGet, apiPost, type ApiResult } from "@/app/lib/api/client";

// Actual booking page/calendar; only session navigation and API transport are simulated.
// These checks do not prove database integrity, email delivery or remote authorization.
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "22" }) }));
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn() }));
const slot = { id: 11, startsAt: "2099-01-05T15:00:00.000Z", endsAt: "2099-01-05T15:30:00.000Z", durationMinutes: 30, mode: "EXACT", capacity: 1, remaining: 1, venue: { id: 4, name: "Sala QA", address: null, information: null } };
const options = { service: { id: 22, name: "Servicio QA", business: "Negocio QA", durationMinutes: 30 }, slots: [slot] };
const ok = <T,>(data: T) => ({ ok: true as const, data, message: "Correcto" });
const fail = (status: number) => ({ ok: false as const, status, data: null, code: null, message: `Fallo QA ${status}` });
function deferred() {
    let resolve!: (result: ApiResult<unknown>) => void;
    const promise = new Promise<ApiResult<unknown>>(done => { resolve = done; });
    return { promise, resolve };
}
beforeEach(() => {
    vi.clearAllMocks();
    HTMLElement.prototype.scrollIntoView = vi.fn();
    vi.mocked(apiGet).mockResolvedValue(ok(options));
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
async function setup() {
    render(createElement(ServiceDetailPage));
    await screen.findByRole("heading", { name: "Servicio QA" });
    await userEvent.click(screen.getByRole("radio"));
    await userEvent.click(screen.getByText("Agregar una nota"));
    return screen.getByRole("textbox", { name: "Nota para el negocio (opcional)" });
}

describe("VB-94 client booking and recovery", () => {
    it("submits one real slot payload while pending and confirms independently of email", async () => {
        const pending = deferred();
        vi.mocked(apiPost).mockImplementationOnce(() => pending.promise);
        const note = await setup();
        expect(document.getElementById(note.getAttribute("aria-describedby")!)?.textContent).toContain("No escribas datos de salud");
        await userEvent.type(note, "Nota QA");
        const confirm = screen.getByRole("button", { name: "Confirmar cita" });
        fireEvent.click(confirm); fireEvent.click(confirm);
        expect(apiPost).toHaveBeenCalledExactlyOnceWith("/api/v1/appointment", { serviceId: 22, dueDate: slot.startsAt, slotId: 11, venueId: 4, description: "Nota QA" });
        expect((note as HTMLTextAreaElement).disabled).toBe(true);
        expect((screen.getByRole("button", { name: "Actualizar horarios" }) as HTMLButtonElement).disabled).toBe(true);
        await act(async () => pending.resolve(ok({ appointment: { id: 88, dueDate: slot.startsAt, venue: slot.venue }, email: "failed" })));
        const heading = screen.getByRole("heading", { name: "Cita confirmada" });
        expect(document.activeElement).toBe(heading);
        expect(screen.getByText(/El correo de confirmación no pudo enviarse/)).toBeTruthy();
        expect(screen.getByRole("link", { name: "Ver mis citas" }).getAttribute("href")).toBe("/my-appointments");
        expect(screen.queryByRole("button", { name: "Confirmar cita" })).toBeNull();
    });
    it("shows the hours of the chosen day at once, clears the old hour and moves focus to them", async () => {
        const next = { ...slot, id: 12, startsAt: "2099-01-07T21:00:00.000Z", endsAt: "2099-01-07T21:30:00.000Z" };
        vi.mocked(apiGet).mockResolvedValueOnce(ok({ ...options, slots: [slot, next] }));
        await setup();
        const summary = screen.getByRole("region", { name: "Resumen de reserva" });
        expect(summary.textContent).toContain("9:00");
        expect((screen.getByRole("button", { name: /^martes, 6 de enero de 2099/ }) as HTMLButtonElement).disabled).toBe(true);
        await userEvent.click(screen.getByRole("button", { name: /^miércoles, 7 de enero de 2099/ }));
        expect(document.activeElement).toBe(screen.getByRole("heading", { name: "miércoles, 7 de enero" }));
        expect(summary.textContent).toContain("Todavía no has elegido la hora");
        expect((screen.getByRole("button", { name: "Confirmar cita" }) as HTMLButtonElement).disabled).toBe(true);
        const radio = within(screen.getByRole("group", { name: "Horarios del miércoles, 7 de enero" })).getByRole("radio") as HTMLInputElement;
        expect(radio.checked).toBe(false);
        await userEvent.click(radio);
        expect(summary.textContent).toContain("3:00");
        // The arrows skip the days without hours and clear the choice too.
        expect((screen.getByRole("button", { name: "Día siguiente con horarios" }) as HTMLButtonElement).disabled).toBe(true);
        await userEvent.click(screen.getByRole("button", { name: "Día anterior con horarios" }));
        expect(screen.getByRole("heading", { name: "lunes, 5 de enero" })).toBeTruthy();
        expect(summary.textContent).toContain("Todavía no has elegido la hora");
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("offers day, week and month over the same published hours and keeps the choice between views", async () => {
        const sameWeek = { ...slot, id: 12, startsAt: "2099-01-07T21:00:00.000Z", endsAt: "2099-01-07T21:30:00.000Z" };
        const nextMonth = { ...slot, id: 13, startsAt: "2099-02-10T15:00:00.000Z", endsAt: "2099-02-10T15:30:00.000Z" };
        vi.mocked(apiGet).mockResolvedValueOnce(ok({ ...options, slots: [slot, sameWeek, nextMonth] }));
        await setup();
        const summary = screen.getByRole("region", { name: "Resumen de reserva" });
        await userEvent.click(screen.getByRole("button", { name: "Semana" }));
        expect(screen.getAllByRole("radio")).toHaveLength(2);
        expect((screen.getByRole("radio", { name: /^lunes, 5 de enero, 9:00/ }) as HTMLInputElement).checked).toBe(true);
        await userEvent.click(screen.getByRole("radio", { name: /^miércoles, 7 de enero, 3:00/ }));
        expect(summary.textContent).toMatch(/miércoles, 7 de enero.*3:00/i);
        await userEvent.click(screen.getByRole("button", { name: "Mes" }));
        expect(screen.getByRole("heading", { name: "enero de 2099" })).toBeTruthy();
        expect(screen.queryByRole("radio")).toBeNull();
        expect(summary.textContent).toContain("3:00");
        expect((screen.getByRole("button", { name: "Mes anterior con horarios" }) as HTMLButtonElement).disabled).toBe(true);
        await userEvent.click(screen.getByRole("button", { name: "Mes siguiente con horarios" }));
        await userEvent.click(screen.getByRole("button", { name: /10 de febrero de 2099, 1 horario$/ }));
        expect(document.activeElement).toBe(screen.getByRole("heading", { name: "martes, 10 de febrero" }));
        expect((screen.getByRole("radio") as HTMLInputElement).checked).toBe(false);
        expect(apiGet).toHaveBeenCalledTimes(1);
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("preserves the note and service return destination when the session expires", async () => {
        vi.mocked(apiPost).mockResolvedValueOnce(fail(401));
        const note = await setup();
        await userEvent.type(note, "Conservar QA");
        await userEvent.click(screen.getByRole("button", { name: "Confirmar cita" }));
        const alert = screen.getByRole("alert");
        expect(alert.textContent).toContain("El horario todavía no está reservado");
        expect(document.activeElement).toBe(alert);
        expect((note as HTMLTextAreaElement).value).toBe("Conservar QA");
        expect(screen.getByRole("link", { name: "Inicia sesión para continuar" }).getAttribute("href")).toBe("/login?next=/services/22");
        expect(apiPost).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole("heading", { name: "Cita confirmada" })).toBeNull();
    });
    it("invalidates a conflicting choice, preserves the note and requires another deliberate confirmation", async () => {
        vi.mocked(apiPost).mockResolvedValueOnce(fail(409));
        const note = await setup();
        await userEvent.type(note, "Nota retenida QA");
        const replacement = { ...slot, id: 12, startsAt: "2099-01-05T16:00:00.000Z", endsAt: "2099-01-05T16:30:00.000Z" };
        vi.mocked(apiGet).mockResolvedValueOnce(ok({ ...options, slots: [replacement] }));
        await userEvent.click(screen.getByRole("button", { name: "Confirmar cita" }));
        await screen.findByRole("heading", { name: "Servicio QA" });
        expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("Nota retenida QA");
        expect((screen.getByRole("button", { name: "Confirmar cita" }) as HTMLButtonElement).disabled).toBe(true);
        expect(apiGet).toHaveBeenCalledTimes(2);
        expect(apiPost).toHaveBeenCalledTimes(1);
        const list = screen.getByRole("region", { name: "lunes, 5 de enero" });
        await userEvent.click(within(list).getByRole("radio"));
        expect(screen.getByRole("region", { name: "Resumen de reserva" }).textContent).toContain("10:00");
        expect(apiPost).toHaveBeenCalledTimes(1);
    });
    it("keeps the note during refresh, clears the old choice and prevents booking stale availability", async () => {
        const note = await setup();
        await userEvent.type(note, "Conservar al actualizar QA");
        const pending = deferred();
        vi.mocked(apiGet).mockImplementationOnce(() => pending.promise);
        await userEvent.click(screen.getByRole("button", { name: "Actualizar horarios" }));
        expect(screen.getByRole("status").textContent).toBe("Cargando horarios…");
        expect(screen.queryByRole("button", { name: "Confirmar cita" })).toBeNull();
        await act(async () => pending.resolve(ok(options)));
        expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("Conservar al actualizar QA");
        expect((screen.getByRole("button", { name: "Confirmar cita" }) as HTMLButtonElement).disabled).toBe(true);
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("recovers when a conflict refresh fails without silently resubmitting the reservation", async () => {
        vi.mocked(apiPost).mockResolvedValueOnce(fail(409));
        const note = await setup();
        await userEvent.type(note, "Conflicto QA");
        vi.mocked(apiGet).mockResolvedValueOnce(fail(503));
        await userEvent.click(screen.getByRole("button", { name: "Confirmar cita" }));
        await screen.findByRole("heading", { name: "No se pudieron actualizar los horarios" });
        expect(screen.queryByRole("button", { name: "Confirmar cita" })).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
        await screen.findByRole("heading", { name: "Servicio QA" });
        expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("Conflicto QA");
        expect(screen.queryByRole("alert")).toBeNull();
        expect(apiPost).toHaveBeenCalledTimes(1);
        expect(apiGet).toHaveBeenCalledTimes(3);
    });
    it("distinguishes a missing service from an empty calendar and offers no inappropriate retry", async () => {
        vi.mocked(apiGet).mockResolvedValueOnce(fail(404));
        render(createElement(ServiceDetailPage));
        await screen.findByRole("heading", { name: "Este servicio no está disponible" });
        expect(screen.queryByRole("button", { name: "Reintentar" })).toBeNull();
        expect(screen.queryByText(/No hay horarios disponibles/)).toBeNull();
        expect(screen.getByRole("link", { name: "Explorar servicios" }).getAttribute("href")).toBe("/explore");
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("focuses the recovered service after a retry even when a frame precedes the async render", async () => {
        vi.mocked(apiGet).mockResolvedValueOnce(fail(503));
        render(createElement(ServiceDetailPage));
        await screen.findByRole("alert");
        vi.spyOn(window, "requestAnimationFrame").mockImplementation(callback => { callback(performance.now()); return 0; });
        await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
        const heading = await screen.findByRole("heading", { name: "Servicio QA" });
        await waitFor(() => expect(document.activeElement).toBe(heading));
        expect(apiPost).not.toHaveBeenCalled();
    });
});
