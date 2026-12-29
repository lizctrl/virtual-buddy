// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import CatalogsServices from "@/app/components/dashboard/CatalogsServices";
import { apiDelete, apiGet, apiPost, apiPut, type ApiResult } from "@/app/lib/api/client";
import { accept, ask, escape, modal, press } from "./helpers/alerts";

// Only transport is mocked; these are frontend interactions, not server permission tests.
vi.mock("@/app/lib/api/client", () => ({ apiDelete: vi.fn(), apiGet: vi.fn(), apiPost: vi.fn(), apiPut: vi.fn() }));
const service = { id: 10, name: "Consulta QA", catalogId: 2, durationMinutes: 30, state: true };
const catalogs = [{ id: 2, name: "Bienestar", services: [service] }, { id: 3, name: "Talleres", services: [] }];
const ok = <T,>(data: T) => ({ ok: true as const, data, message: "Correcto" });

beforeAll(() => {
    // jsdom lacks native modality and layout. Browser focus/top-layer is tested separately.
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
});
beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiGet).mockResolvedValue(ok({ catalogs, pagination: { hasNextPage: false } }));
});
afterEach(cleanup);

async function setup() {
    render(createElement(CatalogsServices, { businessId: 7 }));
    await screen.findByRole("button", { name: "Nuevo servicio" });
}
async function catalogDraft() {
    await setup();
    await userEvent.click(screen.getByRole("button", { name: /Nuevo catálogo/ }));
    await userEvent.type(screen.getByLabelText("Nombre del catálogo"), "Borrador QA");
}

describe("VB-63 catalog and service draft protection", () => {
    it("cancels a clean form without a warning or request", async () => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: /Nuevo catálogo/ }));
        await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(modal()).toBeNull();
        expect(screen.queryByLabelText("Nombre del catálogo")).toBeNull();
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("keeps the catalog draft and restores focus on Continue or native Escape", async () => {
        await catalogDraft();
        const cancel = screen.getByRole("button", { name: "Cancelar" });
        await userEvent.click(cancel);
        const dialog = await ask(/^¿Descartar/);
        expect(dialog.textContent).toContain("perderás su nombre");
        expect(document.activeElement).toBe(within(dialog).getByRole("button", { name: "Seguir editando" }));
        expect(document.getElementById(dialog.getAttribute("aria-describedby")!)?.textContent).toContain("aún no se ha guardado");
        await press("Seguir editando");
        expect((screen.getByLabelText("Nombre del catálogo") as HTMLInputElement).value).toBe("Borrador QA");
        await waitFor(() => expect(document.activeElement).toBe(cancel));
        await userEvent.click(cancel);
        await ask(/^¿Descartar/);
        await escape();
        expect(modal()).toBeNull();
        await waitFor(() => expect(document.activeElement).toBe(cancel));
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("defers changing the catalog until explicit discard and performs no save", async () => {
        await catalogDraft();
        const filter = screen.getByRole("button", { name: /Talleres/ });
        await userEvent.click(filter);
        await ask(/^¿Descartar/);
        expect(filter.getAttribute("aria-pressed")).toBe("false");
        await press("Descartar y salir");
        expect(filter.getAttribute("aria-pressed")).toBe("true");
        expect(screen.queryByLabelText("Nombre del catálogo")).toBeNull();
        expect(apiPost).not.toHaveBeenCalled();
        expect(apiPut).not.toHaveBeenCalled();
    });
    it("keeps all service fields when switching editor is cancelled", async () => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Nuevo servicio" }));
        await userEvent.selectOptions(screen.getByLabelText("Catálogo", { exact: true }), "3");
        await userEvent.type(screen.getByLabelText("Nombre del servicio"), "Taller QA");
        fireEvent.change(screen.getByLabelText("Duración (min)"), { target: { value: "75" } });
        await userEvent.click(screen.getByRole("button", { name: /Nuevo catálogo/ }));
        const dialog = await ask(/^¿Descartar/);
        expect(dialog.textContent).toContain("nombre, catálogo, duración y precio");
        await press("Seguir editando");
        expect((screen.getByLabelText("Nombre del servicio") as HTMLInputElement).value).toBe("Taller QA");
        expect((screen.getByLabelText("Catálogo", { exact: true }) as HTMLSelectElement).value).toBe("3");
        expect((screen.getByLabelText("Duración (min)") as HTMLInputElement).value).toBe("75");
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("discards only the duration draft and restores the stored duration", async () => {
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Editar Consulta QA" }));
        fireEvent.change(screen.getByLabelText("Duración (min)"), { target: { value: "45" } });
        await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
        const dialog = await ask(/^¿Descartar/);
        expect(dialog.textContent).toContain("se conservarán los valores anteriores");
        await press("Descartar y salir");
        expect(apiPut).not.toHaveBeenCalled();
        await userEvent.click(screen.getByRole("button", { name: "Editar Consulta QA" }));
        expect((screen.getByLabelText("Duración (min)") as HTMLInputElement).value).toBe("30");
    });
    it("preserves dirty values on API error and saves exactly once on deliberate double click", async () => {
        await catalogDraft();
        vi.mocked(apiPost).mockResolvedValueOnce({ ok: false, data: null, code: null, status: 503, message: "Sin conexión QA" });
        await userEvent.click(screen.getByRole("button", { name: "Crear catálogo" }));
        expect((await ask("No pudimos crear el catálogo")).textContent).toContain("Sin conexión QA");
        await press("Entendido");
        expect((screen.getByLabelText("Nombre del catálogo") as HTMLInputElement).value).toBe("Borrador QA");
        await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
        await press("Seguir editando");
        let finish!: (result: ApiResult<unknown>) => void;
        vi.mocked(apiPost).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        await userEvent.dblClick(screen.getByRole("button", { name: "Crear catálogo" }));
        expect(apiPost).toHaveBeenCalledTimes(2); // One failure and one deliberate retry.
        expect((screen.getByRole("button", { name: "Cancelar" }) as HTMLButtonElement).disabled).toBe(true);
        await act(async () => finish(ok({ catalog: { id: 4, name: "Borrador QA" } })));
        expect(screen.queryByLabelText("Nombre del catálogo")).toBeNull();
        expect(await accept("¡Catálogo creado correctamente!")).toContain("Borrador QA");
        await userEvent.click(screen.getByRole("button", { name: /Nuevo catálogo/ }));
        await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(modal()).toBeNull();
    });
    it("warns about a dirty draft on refresh and removes the warning after discard", async () => {
        await catalogDraft();
        const dirtyEvent = new Event("beforeunload", { cancelable: true });
        window.dispatchEvent(dirtyEvent);
        expect(dirtyEvent.defaultPrevented).toBe(true);
        await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
        await press("Descartar y salir");
        const cleanEvent = new Event("beforeunload", { cancelable: true });
        window.dispatchEvent(cleanEvent);
        expect(cleanEvent.defaultPrevented).toBe(false);
    });
});

it("edits service price and currency through the existing protected form", async () => {
    await setup();
    await userEvent.click(screen.getByRole("button", { name: "Editar Consulta QA" }));
    await userEvent.type(screen.getByLabelText("Precio del servicio"), "12500.50");
    expect((screen.getByLabelText("Moneda del precio") as HTMLSelectElement).value).toBe("CRC");
    vi.mocked(apiPut).mockResolvedValueOnce(ok({ service: { ...service, priceAmount: "12500.50", currency: "CRC" } }));
    await userEvent.click(screen.getByRole("button", { name: /^Guardar$/ }));
    await waitFor(() => expect(apiPut).toHaveBeenCalledExactlyOnceWith('/api/v1/service/10', {name:'Consulta QA',durationMinutes:30,priceAmount:'12500.50',currency:'CRC'}));
    expect(await accept("¡Servicio actualizado correctamente!")).toMatch(/₡12\s500,50/);
    expect(screen.getByText(/^₡12\s500,50$/)).toBeTruthy();
});
it("treats an empty amount as no price, whatever the currency says", async () => {
    vi.mocked(apiGet).mockResolvedValue(ok({ catalogs: [{ ...catalogs[0], services: [{ ...service, priceAmount: "9000", currency: "USD" }] }], pagination: { hasNextPage: false } }));
    vi.mocked(apiPut).mockResolvedValue(ok({ service }));
    await setup();
    await userEvent.click(screen.getByRole("button", { name: "Editar Consulta QA" }));
    expect((screen.getByLabelText("Moneda del precio") as HTMLSelectElement).value).toBe("USD");
    await userEvent.clear(screen.getByLabelText("Precio del servicio"));
    await userEvent.click(screen.getByRole("button", { name: /^Guardar$/ }));
    await waitFor(() => expect(apiPut).toHaveBeenLastCalledWith("/api/v1/service/10", { name: "Consulta QA", durationMinutes: 30, priceAmount: null, currency: null }));
    await accept("¡Servicio actualizado correctamente!");
    expect(screen.getByText("Sin precio")).toBeTruthy();
    // Sin precio anterior, guardar solo la duración no envía precio.
    await userEvent.click(screen.getByRole("button", { name: "Editar Consulta QA" }));
    await userEvent.click(screen.getByRole("button", { name: /^Guardar$/ }));
    await waitFor(() => expect(apiPut).toHaveBeenLastCalledWith("/api/v1/service/10", { name: "Consulta QA", durationMinutes: 30 }));
});
it("renames a service and rejects an empty name before any request", async () => {
    await setup();
    await userEvent.click(screen.getByRole("button", { name: "Editar Consulta QA" }));
    const name = screen.getByLabelText("Nombre del servicio");
    expect(document.activeElement).toBe(name);
    await userEvent.clear(name);
    await userEvent.click(screen.getByRole("button", { name: /^Guardar$/ }));
    expect(screen.getByText("Escribe el nombre del servicio.")).toBeTruthy();
    expect(apiPut).not.toHaveBeenCalled();
    await userEvent.type(name, "  Consulta larga ");
    vi.mocked(apiPut).mockResolvedValueOnce(ok({ service: { ...service, name: "Consulta larga" } }));
    await userEvent.click(screen.getByRole("button", { name: /^Guardar$/ }));
    await accept("¡Servicio actualizado correctamente!");
    screen.getByRole("button", { name: "Editar Consulta larga" });
    expect(apiPut).toHaveBeenCalledExactlyOnceWith("/api/v1/service/10", { name: "Consulta larga", durationMinutes: 30 });
});
it("deletes a service only after confirming and keeps it when the server refuses", async () => {
    await setup();
    const remove = () => userEvent.click(screen.getByRole("button", { name: "Eliminar Consulta QA" }));
    await remove();
    expect((await ask("¿Eliminar este servicio?")).textContent).toContain("Consulta QA");
    await press("Cancelar");
    expect(apiDelete).not.toHaveBeenCalled();
    await remove();
    await ask("¿Eliminar este servicio?");
    vi.mocked(apiDelete).mockResolvedValueOnce({ ok: false, data: null, code: null, status: 409, message: "Tiene citas próximas" });
    await press("Sí, eliminar");
    expect(await accept("No pudimos eliminar el servicio")).toContain("Tiene citas próximas");
    expect(screen.getByRole("button", { name: "Editar Consulta QA" })).toBeTruthy();
    vi.mocked(apiDelete).mockResolvedValueOnce(ok(null));
    await remove();
    await ask("¿Eliminar este servicio?");
    await press("Sí, eliminar");
    await accept("¡Servicio eliminado correctamente!");
    expect(apiDelete).toHaveBeenLastCalledWith("/api/v1/service/10");
    expect(modal()).toBeNull();
    expect(screen.queryByRole("button", { name: "Editar Consulta QA" })).toBeNull();
});
