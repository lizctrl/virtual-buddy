// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import AvailabilityPlanner from "@/app/components/dashboard/AvailabilityPlanner";
import { apiDelete, apiGet, apiPost, apiPut, type ApiResult } from "@/app/lib/api/client";

import { chosen, pickTwoDates } from "./dated-days";
import { accept, ask, escape, modal, press } from "./helpers/alerts";

// La Agenda tiene sus propias pruebas; aquí solo importa que la pestaña Calendario la use.
vi.mock("@/app/components/dashboard/AppointmentCalendar", async () => {
    const { createElement } = await import("react");
    return { default: ({ initialDay }: { initialDay: string }) => createElement("section", { "aria-label": "Agenda" }, initialDay) };
});
// Real planner/editors/dialog, simulated transport. No database or permission proof.
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn(), apiPut: vi.fn(), apiDelete: vi.fn() }));
const ok = <T,>(data: T) => ({ ok: true as const, data, message: "Correcto" });
const pagination = { hasNextPage: false };
const service = { id: 2, name: "Consulta QA", catalogId: 3, state: true, durationMinutes: 30 };
const venue = { id: 4, name: "Sala QA", address: null, information: null, state: true };

beforeAll(() => {
    // jsdom does not implement native top-layer behavior or layout.
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
    HTMLElement.prototype.scrollIntoView = vi.fn();
});
beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiGet).mockImplementation(async url => {
        if (url.includes("/business-schedule?")) return ok({ entries: [], venues: [venue], weekly: [], dated: [], blocks: [] });
        if (url.includes("/catalog?")) return ok({ catalogs: [{ id: 3, name: "QA", services: [service] }], pagination });
        if (url.includes("/schedule-block?")) return ok({ blocks: [] });
        if (url.includes("/workingHours?")) return ok({ workingHours: [], pagination });
        if (url.includes("/availability?")) return ok({ availabilities: [], pagination });
        throw Error(`Unexpected request ${url}`);
    });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
function unload() {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
}
async function setup(dirty = true) {
    render(createElement(AvailabilityPlanner, { businessId: 7, ownerId: 1 }));
    const add = await screen.findByRole("button", { name: "Agregar fechas" });
    await waitFor(() => expect((add as HTMLButtonElement).disabled).toBe(false));
    await userEvent.click(add);
    if (dirty) {
        await pickTwoDates();
    }
}
function expectNoWrites() {
    expect(apiPost).not.toHaveBeenCalled();
    expect(apiPut).not.toHaveBeenCalled();
    expect(apiDelete).not.toHaveBeenCalled();
}

describe("VB-40 dated availability draft protection", () => {
    it("closes a pristine editor without prompting or enabling the unload guard", async () => {
        await setup(false);
        expect(unload()).toBe(false);
        await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(modal()).toBeNull();
        expect(screen.queryByRole("form", { name: "Configurar horario personalizado" })).toBeNull();
        expectNoWrites();
    });
    it("preserves range, exclusions and focus when cancellation is declined or Escape is used", async () => {
        await setup();
        const cancel = screen.getByRole("button", { name: "Cancelar" });
        await userEvent.click(cancel);
        const dialog = await ask(/^¿Descartar/);
        expect(document.activeElement).toBe(within(dialog).getByRole("button", { name: "Seguir editando" }));
        expect(dialog.textContent).toContain("los horarios publicados y las reservas se conservan");
        await press("Seguir editando");
        await waitFor(() => expect(document.activeElement).toBe(cancel));
        expect([4, 5, 6].map(chosen)).toEqual([true, false, true]);
        await userEvent.click(cancel);
        await ask(/^¿Descartar/);
        await escape();
        await waitFor(() => expect(document.activeElement).toBe(cancel));
        expect(modal()).toBeNull();
        expect(unload()).toBe(true);
        expectNoWrites();
    });
    it("discards only after confirmation, removes the unload listener and restores the opener", async () => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
        await press("Descartar y salir");
        expect(screen.queryByRole("form", { name: "Configurar horario personalizado" })).toBeNull();
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Agregar fechas" })));
        expect(unload()).toBe(false);
        expectNoWrites();
    });
    it.each(["Configurar horario", "Crear evento grupal", "Agregar fechas"])("defers switching to %s and starts clean only on explicit discard", async destination => {
        await setup();
        const form = screen.getByRole("form", { name: "Configurar horario personalizado" });
        const target = screen.getByRole("button", { name: destination });
        await userEvent.click(target);
        await press("Seguir editando");
        expect(form.isConnected).toBe(true);
        expect([4, 5, 6].map(chosen)).toEqual([true, false, true]);
        await waitFor(() => expect(document.activeElement).toBe(target));
        await userEvent.click(target);
        await press("Descartar y salir");
        expect(form.isConnected).toBe(false);
        expect(modal()).toBeNull();
        expect(unload()).toBe(false);
        expectNoWrites();
    });
    it("keeps a reviewed draft intact when another editor is requested", async () => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        const review = await ask(/^¿Publicar est/);
        expect(review.textContent).toContain("2 fechas");
        expect(review.textContent).toContain("Turnos previstos32");
        await press("Volver a editar");
        await userEvent.click(screen.getByRole("button", { name: "Crear evento grupal" }));
        await press("Seguir editando");
        expect([4, 5, 6].map(chosen)).toEqual([true, false, true]);
        expectNoWrites();
    });
    it("prevents switching during publication and clears protection after success", async () => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        let finish!: (value: ApiResult<unknown>) => void;
        vi.mocked(apiPost).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        await ask(/^¿Publicar est/);
        await userEvent.dblClick(screen.getByRole("button", { name: "Publicar" }));
        // Mientras publica, el aviso no se cierra ni con Escape, y lo de atrás no cambia de editor.
        await userEvent.keyboard("{Escape}");
        await userEvent.click(screen.getByRole("button", { name: "Configurar horario", hidden: true }));
        expect((await ask(/^¿Publicar est/)).textContent).toContain("Agregando disponibilidad…");
        expect(unload()).toBe(true);
        expect(apiPost).toHaveBeenCalledTimes(1);
        await act(async () => finish(ok(null)));
        await accept("¡Disponibilidad agregada correctamente!");
        expect(unload()).toBe(false);
        await userEvent.click(screen.getByRole("button", { name: "Configurar horario" }));
        expect(modal()).toBeNull();
        expect(screen.getByRole("form", { name: "Configurar horario habitual" })).toBeTruthy();
    });
    it.each([409, 503])("keeps the draft protected after a %s response", async status => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        vi.mocked(apiPost).mockResolvedValueOnce({ ok: false, status, code: null, data: null, message: "No se pudo publicar QA" });
        await press("Publicar");
        expect(await accept("No pudimos agregar la disponibilidad")).toContain("No se pudo publicar QA");
        await userEvent.click(screen.getByRole("button", { name: "Crear evento grupal" }));
        await ask(/^¿Descartar/);
        await press("Seguir editando");
        expect([4, 5, 6].map(chosen)).toEqual([true, false, true]);
        expect(unload()).toBe(true);
        expect(apiPost).toHaveBeenCalledTimes(1);
    });
});

it("VB-40 restores the Add dates opener after a slow successful publication refresh", async () => {
    await setup();
    await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
    const previousGet = vi.mocked(apiGet).getMockImplementation()!;
    let refresh!: (result: ApiResult<unknown>) => void;
    vi.mocked(apiGet).mockImplementation(url => url.includes("/business-schedule?")
        ? new Promise(resolve => { refresh = resolve; }) : previousGet(url));
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { frames.push(callback); return frames.length; });
    vi.mocked(apiPost).mockResolvedValueOnce(ok(null));
    await press("Publicar");
    await ask("¡Disponibilidad agregada correctamente!");
    const opener = screen.getByRole("button", { name: "Agregar fechas", hidden: true });
    expect((opener as HTMLButtonElement).disabled).toBe(true);
    await act(async () => { frames.splice(0).forEach(callback => callback(0)); });
    expect(screen.queryByRole("form", { name: "Configurar horario personalizado" })).toBeNull();
    await act(async () => refresh(ok({ entries: [], venues: [venue], weekly: [], dated: [], blocks: [] })));
    await press("Entendido");
    await waitFor(() => expect(document.activeElement).toBe(opener));
    expect(apiPost).toHaveBeenCalledTimes(1);
    expect(unload()).toBe(false);
});

it("returns to the calendar from its tab, asking first when a draft would be lost", async () => {
    await setup();
    const calendar = screen.getByRole("button", { name: "Calendario" });
    expect(calendar.getAttribute("aria-pressed")).toBe("false");
    await userEvent.click(calendar);
    await ask(/^¿Descartar/);
    expect(screen.getByRole("form", { name: "Configurar horario personalizado", hidden: true })).toBeTruthy();
    await press("Descartar y salir");
    expect(screen.queryByRole("form", { name: "Configurar horario personalizado" })).toBeNull();
    expect(calendar.getAttribute("aria-pressed")).toBe("true");
});
