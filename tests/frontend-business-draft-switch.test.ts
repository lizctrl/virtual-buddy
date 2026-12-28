// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import Dashboard from "@/app/(app)/dashboard/page";
import { apiDelete, apiGet, apiPost, apiPut, type ApiResult } from "@/app/lib/api/client";

vi.mock("@/app/components/dashboard/OwnerHome", () => ({ default: () => null }));

// Actual dashboard, selector, availability editor and dialog; only transport is simulated.
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn(), apiPut: vi.fn(), apiDelete: vi.fn() }));
const ok = <T,>(data: T) => ({ ok: true as const, data, message: "Correcto" });
const pagination = { hasNextPage: false };
const businesses = [{ id: 7, name: "Estudio QA", description: "Original", ownerId: 1 }, { id: 8, name: "Segundo QA", description: "Destino", ownerId: 1 }];
beforeAll(() => {
    window.scrollTo = vi.fn(); HTMLElement.prototype.scrollIntoView = vi.fn();
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
});
beforeEach(() => {
    vi.clearAllMocks(); window.sessionStorage.clear();
    vi.mocked(apiGet).mockImplementation(async url => {
        const id = new URL(url, "http://localhost").searchParams.get("businessId") ?? "7";
        const service = { id: 2, name: `Consulta QA ${id}`, catalogId: 3, durationMinutes: 30, state: true };
        if (url === "/api/v1/commerce") return { ok: true, data: { capabilities: { owner: true, superAdmin: false, authorizedBusinessIds: [7, 8] }, requests: [] }, message: "" };
        if (url === "/api/v1/auth/me") return ok({ id: 1, name: "Owner QA", email: "owner@virtualbuddy.test" });
        if (url.startsWith("/api/v1/business?")) return ok({ businesses, pagination });
        if (url.startsWith("/api/v1/appointment?")) return ok({ appointments: [], pagination });
        if (url.startsWith("/api/v1/business-schedule?")) return ok({ entries: [], weekly: [], dated: [], blocks: [], venues: [{ id: 4, name: `Sala QA ${id}`, address: null, information: null, state: true }] });
        if (url.startsWith("/api/v1/catalog?")) return ok({ catalogs: [{ id: 3, name: "QA", services: [service] }], pagination });
        if (url.startsWith("/api/v1/schedule-block?")) return ok({ blocks: [] });
        if (url.startsWith("/api/v1/workingHours?")) return ok({ workingHours: [], pagination });
        if (url.startsWith("/api/v1/availability?")) return ok({ availabilities: [], pagination });
        throw Error(`Unexpected request ${url}`);
    });
});
afterEach(cleanup);
async function setup(dirty = true) {
    render(createElement(Dashboard));
    await screen.findByRole("heading", { name: /Estudio QA$/, level: 1 });
    await userEvent.click(screen.getByRole("button", { name: "Disponibilidad" }));
    const add = await screen.findByRole("button", { name: "Agregar fechas" });
    await waitFor(() => expect((add as HTMLButtonElement).disabled).toBe(false));
    await userEvent.click(add);
    if (dirty) {
        await userEvent.click(screen.getByRole("button", { name: "Rango de fechas" }));
        fireEvent.change(document.querySelector('input[name="availabilityStart"]')!, { target: { value: "2099-01-04" } });
        fireEvent.change(document.querySelector('input[name="availabilityEnd"]')!, { target: { value: "2099-01-06" } });
        await userEvent.click(screen.getByRole("checkbox", { name: "5 ene 2099" }));
    }
}
function destinationReads() {
    return vi.mocked(apiGet).mock.calls.filter(([url]) => url.includes("businessId=8"));
}
function expectNoWrites() {
    expect(apiPost).not.toHaveBeenCalled(); expect(apiPut).not.toHaveBeenCalled(); expect(apiDelete).not.toHaveBeenCalled();
}

describe("VB-40 business switch with an availability draft", () => {
    it("keeps selected business, date exclusions, inputs and focus when switch is declined or escaped", async () => {
        await setup();
        const select = screen.getByRole("combobox", { name: "Seleccionar negocio" });
        const start = document.querySelector('input[name="availabilityStart"]');
        await userEvent.selectOptions(select, "8");
        const dialog = screen.getByRole("alertdialog", { name: "Cambiar de negocio con disponibilidad sin guardar" });
        expect(dialog.textContent).toContain("Estudio QA a Segundo QA");
        expect(screen.getByRole("heading", { name: /Estudio QA$/, level: 1 })).toBeTruthy();
        expect((select as HTMLSelectElement).value).toBe("7");
        expect(destinationReads()).toHaveLength(0);
        expect(window.sessionStorage.getItem("virtual-buddy:business:1")).toBeNull();
        await userEvent.click(within(dialog).getByRole("button", { name: "Seguir editando" }));
        await waitFor(() => expect(document.activeElement).toBe(select));
        expect(document.querySelector('input[name="availabilityStart"]')).toBe(start);
        expect((screen.getByRole("checkbox", { name: "5 ene 2099" }) as HTMLInputElement).checked).toBe(false);
        await userEvent.selectOptions(select, "8");
        fireEvent(screen.getByRole("alertdialog"), new Event("cancel", { cancelable: true }));
        await waitFor(() => expect(document.activeElement).toBe(select));
        expect(destinationReads()).toHaveLength(0);
        expectNoWrites();
    });
    it("changes business only after explicit discard, scopes reads to the destination and focuses its heading", async () => {
        await setup();
        const start = document.querySelector('input[name="availabilityStart"]');
        await userEvent.selectOptions(screen.getByRole("combobox", { name: "Seleccionar negocio" }), "8");
        await userEvent.click(screen.getByRole("button", { name: "Descartar y salir" }));
        const heading = await screen.findByRole("heading", { name: /Segundo QA$/, level: 1 });
        await waitFor(() => expect(document.activeElement).toBe(heading));
        expect(start?.isConnected).toBe(false);
        expect(window.sessionStorage.getItem("virtual-buddy:business:1")).toBe("8");
        await waitFor(() => expect(destinationReads().length).toBeGreaterThan(0));
        expect(screen.queryByRole("form", { name: "Configurar horario personalizado" })).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: "Agregar fechas" }));
        expect(screen.getByRole("form", { name: "Configurar horario personalizado" }).textContent).toContain("Consulta QA 8");
        expectNoWrites();
    });
    it("switches a pristine editor without prompting and does not carry draft protection to the next business", async () => {
        await setup(false);
        await userEvent.selectOptions(screen.getByRole("combobox", { name: "Seleccionar negocio" }), "8");
        await screen.findByRole("heading", { name: /Segundo QA$/, level: 1 });
        expect(screen.queryByRole("alertdialog")).toBeNull();
        await userEvent.selectOptions(screen.getByRole("combobox", { name: "Seleccionar negocio" }), "7");
        await screen.findByRole("heading", { name: /Estudio QA$/, level: 1 });
        expect(screen.queryByRole("alertdialog")).toBeNull();
        expectNoWrites();
    });
    it("preserves the reviewed payload when a business switch is declined", async () => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        const review = screen.getByRole("region", { name: "Revisa antes de publicar" });
        await userEvent.selectOptions(screen.getByRole("combobox", { name: "Seleccionar negocio" }), "8");
        await userEvent.click(screen.getByRole("button", { name: "Seguir editando" }));
        expect(screen.getByRole("region", { name: "Revisa antes de publicar" })).toBe(review);
        expect(review.textContent).toContain("2 fechas · 32 turnos previstos");
        expectNoWrites();
    });
    it("rejects switching while publication is pending and clears the guard after success", async () => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        let finish!: (result: ApiResult<unknown>) => void;
        vi.mocked(apiPost).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        await userEvent.click(screen.getByRole("button", { name: "Confirmar publicación" }));
        await userEvent.selectOptions(screen.getByRole("combobox", { name: "Seleccionar negocio" }), "8");
        const alert = screen.getByRole("alert");
        expect(alert.textContent).toContain("Espera a que termine la publicación");
        await waitFor(() => expect(document.activeElement).toBe(alert));
        expect(destinationReads()).toHaveLength(0);
        expect(screen.queryByRole("alertdialog")).toBeNull();
        await act(async () => finish(ok(null)));
        await screen.findByText("Disponibilidad guardada.");
        expect(screen.queryByText(/Espera a que termine la publicación/)).toBeNull();
        await userEvent.selectOptions(screen.getByRole("combobox", { name: "Seleccionar negocio" }), "8");
        await screen.findByRole("heading", { name: /Segundo QA$/, level: 1 });
        expect(screen.queryByRole("alertdialog")).toBeNull();
        expect(screen.queryByRole("alert")).toBeNull();
        expect(apiPost).toHaveBeenCalledTimes(1);
    });
    it("continues protecting the draft after a failed publication", async () => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        vi.mocked(apiPost).mockResolvedValueOnce({ ok: false, data: null, code: null, status: 409, message: "Conflicto QA" });
        await userEvent.click(screen.getByRole("button", { name: "Confirmar publicación" }));
        await screen.findByRole("alert");
        await userEvent.selectOptions(screen.getByRole("combobox", { name: "Seleccionar negocio" }), "8");
        expect(screen.getByRole("alertdialog")).toBeTruthy();
        expect(destinationReads()).toHaveLength(0);
    });
});

describe("VB-40 availability drafts when leaving the dashboard section", () => {
    it("keeps the mounted editor and excluded dates when changing section is declined", async () => {
        await setup();
        const form = screen.getByRole("form", { name: "Configurar horario personalizado" });
        const agenda = screen.getByRole("button", { name: "Agenda" });
        await userEvent.click(agenda);
        const dialog = screen.getByRole("alertdialog", { name: "Salir de disponibilidad sin guardar" });
        expect(dialog.textContent).toContain("Agenda");
        expect(screen.getByRole("button", { name: "Disponibilidad" }).getAttribute("aria-pressed")).toBe("true");
        await userEvent.click(within(dialog).getByRole("button", { name: "Seguir editando" }));
        await waitFor(() => expect(document.activeElement).toBe(agenda));
        expect(screen.getByRole("form", { name: "Configurar horario personalizado" })).toBe(form);
        expect((screen.getByRole("checkbox", { name: "5 ene 2099" }) as HTMLInputElement).checked).toBe(false);
        expectNoWrites();
    });
    it.each(["Inicio", "Servicios", "Mi negocio", "Clientes"])("does not enter %s or load its data before discarding", async label => {
        await setup();
        const form = screen.getByRole("form", { name: "Configurar horario personalizado" });
        const reads = vi.mocked(apiGet).mock.calls.filter(([url]) => url !== "/api/v1/commerce").length;
        await userEvent.click(screen.getByRole("button", { name: label }));
        expect(screen.getByRole("alertdialog").textContent).toContain(label);
        expect(vi.mocked(apiGet).mock.calls).toHaveLength(reads);
        fireEvent(screen.getByRole("alertdialog"), new Event("cancel", { cancelable: true }));
        expect(screen.getByRole("form", { name: "Configurar horario personalizado" })).toBe(form);
        expect((document.querySelector('input[name="availabilityStart"]') as HTMLInputElement).value).toBe("2099-01-04");
        expectNoWrites();
    });
    it("enters only the confirmed section and opens a clean availability editor on return", async () => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Agenda" }));
        await userEvent.click(screen.getByRole("button", { name: "Descartar y salir" }));
        const agenda = screen.getByRole("button", { name: "Agenda" });
        await waitFor(() => expect(document.activeElement).toBe(agenda));
        expect(agenda.getAttribute("aria-pressed")).toBe("true");
        expect(screen.queryByRole("form", { name: "Configurar horario personalizado" })).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: "Disponibilidad" }));
        await userEvent.click(await screen.findByRole("button", { name: "Agregar fechas" }));
        expect(screen.queryByRole("checkbox", { name: "5 ene 2099" })).toBeNull();
        expect(screen.queryByRole("alertdialog")).toBeNull();
        expectNoWrites();
    });
    it("leaves a pristine editor without a prompt", async () => {
        await setup(false);
        await userEvent.click(screen.getByRole("button", { name: "Agenda" }));
        expect(screen.queryByRole("alertdialog")).toBeNull();
        expect(screen.getByRole("button", { name: "Agenda" }).getAttribute("aria-pressed")).toBe("true");
        expectNoWrites();
    });
    it("keeps the publication review after Escape and ignores selecting the current section", async () => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        const review = screen.getByRole("region", { name: "Revisa antes de publicar" });
        await userEvent.click(screen.getByRole("button", { name: "Disponibilidad" }));
        expect(screen.queryByRole("alertdialog")).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: "Agenda" }));
        fireEvent(screen.getByRole("alertdialog"), new Event("cancel", { cancelable: true }));
        expect(screen.getByRole("region", { name: "Revisa antes de publicar" })).toBe(review);
        expect(review.textContent).toContain("2 fechas · 32 turnos previstos");
        expectNoWrites();
    });
    it("also protects a group draft and keeps its duration", async () => {
        await setup(false);
        await userEvent.click(screen.getByRole("button", { name: "Crear evento grupal" }));
        await waitFor(() => expect(document.activeElement).toBe(within(screen.getByRole("form", { name: "Configurar horario personalizado" })).getByRole("combobox", { name: "Servicio" })));
        await userEvent.clear(screen.getByRole("spinbutton", { name: /Duración/ }));
        await userEvent.type(screen.getByRole("spinbutton", { name: /Duración/ }), "90");
        await userEvent.click(screen.getByRole("button", { name: "Agenda" }));
        await userEvent.click(screen.getByRole("button", { name: "Seguir editando" }));
        expect((screen.getByRole("spinbutton", { name: /Duración/ }) as HTMLInputElement).value).toBe("90");
        expectNoWrites();
    });
    it.each([409, 503])("blocks navigation during publication and keeps the draft after %s", async status => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        let finish!: (result: ApiResult<unknown>) => void;
        vi.mocked(apiPost).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        await userEvent.click(screen.getByRole("button", { name: "Confirmar publicación" }));
        await userEvent.click(screen.getByRole("button", { name: "Agenda" }));
        expect(screen.getByRole("button", { name: "Disponibilidad" }).getAttribute("aria-pressed")).toBe("true");
        expect(screen.queryByRole("alertdialog")).toBeNull();
        const alert = screen.getByRole("alert");
        expect(alert.textContent).toContain("antes de cambiar de sección");
        await waitFor(() => expect(document.activeElement).toBe(alert));
        await act(async () => finish({ ok: false, data: null, code: null, status, message: `Fallo QA ${status}` }));
        expect(screen.queryByText(/Espera a que termine la publicación/)).toBeNull();
        expect(screen.getByRole("alert").textContent).toBe(`Fallo QA ${status}`);
        expect(screen.getByRole("form", { name: "Configurar horario personalizado" })).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Agenda" }));
        expect(screen.getByRole("alertdialog")).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Seguir editando" }));
        expect(screen.getByRole("region", { name: "Revisa antes de publicar" }).textContent).toContain("2 fechas · 32 turnos previstos");
        await userEvent.click(screen.getByRole("button", { name: "Volver a editar" }));
        expect((screen.getByRole("checkbox", { name: "5 ene 2099" }) as HTMLInputElement).checked).toBe(false);
        expect(apiPost).toHaveBeenCalledTimes(1);
        expect(apiPut).not.toHaveBeenCalled(); expect(apiDelete).not.toHaveBeenCalled();
    });
    it("clears protection after a successful publication without applying a previously blocked navigation", async () => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        let finish!: (result: ApiResult<unknown>) => void;
        vi.mocked(apiPost).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        await userEvent.click(screen.getByRole("button", { name: "Confirmar publicación" }));
        await userEvent.click(screen.getByRole("button", { name: "Agenda" }));
        await act(async () => finish(ok(null)));
        await screen.findByText("Disponibilidad guardada.");
        expect(screen.queryByText(/Espera a que termine la publicación/)).toBeNull();
        expect(screen.getByRole("button", { name: "Disponibilidad" }).getAttribute("aria-pressed")).toBe("true");
        await userEvent.click(screen.getByRole("button", { name: "Agenda" }));
        expect(screen.queryByRole("alertdialog")).toBeNull();
        expect(screen.queryByRole("alert")).toBeNull();
        expect(screen.getByRole("button", { name: "Agenda" }).getAttribute("aria-pressed")).toBe("true");
        expect(apiPost).toHaveBeenCalledTimes(1);
    });

});

describe("VB-40 availability draft before creating another business", () => {
    it("requires a decision before showing onboarding and preserves the editor when declined", async () => {
        await setup();
        const form = screen.getByRole("form", { name: "Configurar horario personalizado" });
        const create = screen.getByRole("button", { name: "Solicitar otro negocio" });
        await userEvent.click(create);
        const dialog = screen.getByRole("alertdialog", { name: "Crear negocio con disponibilidad sin guardar" });
        expect(screen.queryByRole("heading", { name: "Solicita activar tu negocio" })).toBeNull();
        expect(apiPost).not.toHaveBeenCalled();
        await userEvent.click(within(dialog).getByRole("button", { name: "Seguir editando" }));
        await waitFor(() => expect(document.activeElement).toBe(create));
        expect(screen.getByRole("form", { name: "Configurar horario personalizado" })).toBe(form);
        expect((screen.getByRole("checkbox", { name: "5 ene 2099" }) as HTMLInputElement).checked).toBe(false);
        await userEvent.click(create);
        fireEvent(screen.getByRole("alertdialog"), new Event("cancel", { cancelable: true }));
        expect(screen.getByRole("form", { name: "Configurar horario personalizado" })).toBe(form);
        expectNoWrites();
    });
    it("discards the availability editor only after approval and does not revive it when onboarding is cancelled", async () => {
        await setup();
        const before = new Event("beforeunload", { cancelable: true });
        window.dispatchEvent(before);
        expect(before.defaultPrevented).toBe(true);
        await userEvent.click(screen.getByRole("button", { name: "Solicitar otro negocio" }));
        await userEvent.click(screen.getByRole("button", { name: "Descartar y salir" }));
        await screen.findByRole("heading", { name: "Solicita activar tu negocio" });
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Nombre del negocio" })));
        const after = new Event("beforeunload", { cancelable: true });
        window.dispatchEvent(after);
        expect(after.defaultPrevented).toBe(false);
        await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
        await screen.findByRole("heading", { name: /Estudio QA$/, level: 1 });
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Solicitar otro negocio" })));
        expect(screen.queryByRole("form", { name: "Configurar horario personalizado" })).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: "Agregar fechas" }));
        expect(screen.queryByRole("checkbox", { name: "5 ene 2099" })).toBeNull();
        expectNoWrites();
    });
    it("opens and cancels onboarding directly without remounting a pristine availability editor", async () => {
        await setup(false);
        const form = screen.getByRole("form", { name: "Configurar horario personalizado" });
        const reads = vi.mocked(apiGet).mock.calls.filter(([url]) => url !== "/api/v1/commerce").length;
        await userEvent.click(screen.getByRole("button", { name: "Solicitar otro negocio" }));
        expect(screen.queryByRole("alertdialog")).toBeNull();
        await screen.findByRole("heading", { name: "Solicita activar tu negocio" });
        await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(screen.getByRole("form", { name: "Configurar horario personalizado" })).toBe(form);
        expect(vi.mocked(apiGet).mock.calls.filter(([url]) => url !== "/api/v1/commerce")).toHaveLength(reads);
        expectNoWrites();
    });
    it("also preserves a group draft when the owner declines creating another business", async () => {
        await setup(false);
        await userEvent.click(screen.getByRole("button", { name: "Crear evento grupal" }));
        const form = screen.getByRole("form", { name: "Configurar horario personalizado" });
        await waitFor(() => expect(document.activeElement).toBe(within(form).getByRole("combobox", { name: "Servicio" })));
        fireEvent.change(screen.getByRole("spinbutton", { name: /Capacidad máxima/ }), { target: { value: "8" } });
        await userEvent.click(screen.getByRole("button", { name: "Solicitar otro negocio" }));
        await userEvent.click(screen.getByRole("button", { name: "Seguir editando" }));
        expect(screen.getByRole("form", { name: "Configurar horario personalizado" })).toBe(form);
        expect((screen.getByRole("spinbutton", { name: /Capacidad máxima/ }) as HTMLInputElement).value).toBe("8");
        expectNoWrites();
    });
    it.each([409, 503])("does not open onboarding during publication and protects the draft after %s", async status => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        let finish!: (result: ApiResult<unknown>) => void;
        vi.mocked(apiPost).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        await userEvent.click(screen.getByRole("button", { name: "Confirmar publicación" }));
        await userEvent.click(screen.getByRole("button", { name: "Solicitar otro negocio" }));
        expect(screen.queryByRole("heading", { name: "Solicita activar tu negocio" })).toBeNull();
        expect(screen.queryByRole("alertdialog")).toBeNull();
        const alert = screen.getByRole("alert");
        expect(alert.textContent).toContain("antes de crear otro negocio");
        await waitFor(() => expect(document.activeElement).toBe(alert));
        await act(async () => finish({ ok: false, data: null, code: null, status, message: `Fallo QA ${status}` }));
        expect(screen.queryByText(/Espera a que termine la publicación/)).toBeNull();
        expect(screen.getByRole("alert").textContent).toBe(`Fallo QA ${status}`);
        await userEvent.click(screen.getByRole("button", { name: "Solicitar otro negocio" }));
        expect(screen.getByRole("alertdialog", { name: "Crear negocio con disponibilidad sin guardar" })).toBeTruthy();
        expect(apiPost).toHaveBeenCalledTimes(1);
    });
    it("allows opening onboarding after a successful publication without reopening it automatically", async () => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        let finish!: (result: ApiResult<unknown>) => void;
        vi.mocked(apiPost).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        await userEvent.click(screen.getByRole("button", { name: "Confirmar publicación" }));
        await userEvent.click(screen.getByRole("button", { name: "Solicitar otro negocio" }));
        await act(async () => finish(ok(null)));
        await screen.findByText("Disponibilidad guardada.");
        expect(screen.queryByText(/Espera a que termine la publicación/)).toBeNull();
        expect(screen.queryByRole("heading", { name: "Solicita activar tu negocio" })).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: "Solicitar otro negocio" }));
        expect(screen.queryByRole("alertdialog")).toBeNull();
        expect(screen.queryByRole("alert")).toBeNull();
        await screen.findByRole("heading", { name: "Solicita activar tu negocio" });
        expect(apiPost).toHaveBeenCalledTimes(1);
    });

});

it("VB-40 returns focus to the publication warning when the same section is clicked again", async () => {
    await setup();
    await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
    let finish!: (result: ApiResult<unknown>) => void;
    vi.mocked(apiPost).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar publicación" }));
    const agenda = screen.getByRole("button", { name: "Agenda" });
    for (let attempt = 0; attempt < 2; attempt++) {
        await userEvent.click(agenda);
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("alert")));
        expect(screen.getByRole("button", { name: "Disponibilidad" }).getAttribute("aria-pressed")).toBe("true");
    }
    await act(async () => finish({ ok: false, data: null, code: null, status: 409, message: "Conflicto QA" }));
    expect(apiPost).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("form", { name: "Configurar horario personalizado" })).toBeTruthy();
    expect(destinationReads()).toHaveLength(0);
});
