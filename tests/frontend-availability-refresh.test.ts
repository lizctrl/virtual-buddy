// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import AvailabilityPlanner from "@/app/components/dashboard/AvailabilityPlanner";
import { apiGet, apiPost, apiPut, type ApiResult } from "@/app/lib/api/client";

// Real planner, editors and venue picker. Deferred transport only; no database.
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn(), apiPut: vi.fn(), apiDelete: vi.fn() }));
// The independent legacy schedule panel is outside this regression boundary.
vi.mock("@/app/components/dashboard/BusinessAvailability", () => ({ default: () => null }));
const ok = <T,>(data: T) => ({ ok: true as const, data, message: "Correcto" });
const service = { id: 2, name: "Consulta QA", catalogId: 3, state: true, durationMinutes: 30 };
const venue = { id: 4, name: "Sala QA", state: true, address: null, information: null };
const newVenue = { ...venue, id: 5, name: "Nuevo lugar QA" };
const schedule = { entries: [], venues: [venue], weekly: [], dated: [], blocks: [] };
const catalogs = { catalogs: [{ id: 3, name: "QA", services: [service] }], pagination: { hasNextPage: false } };
const unavailable = { ok: false as const, status: 503, data: null, code: null, message: "No se pudo actualizar la agenda QA." };
function deferred() {
    let resolve!: (value: ApiResult<unknown>) => void;
    const promise = new Promise<ApiResult<unknown>>(done => { resolve = done; });
    return { promise, resolve };
}
const catalogCalls = () => vi.mocked(apiGet).mock.calls.filter(([url]) => url.startsWith("/api/v1/catalog?"));

beforeAll(() => { HTMLElement.prototype.scrollIntoView = vi.fn(); });
beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(apiGet).mockImplementation(async url => {
        if (url.startsWith("/api/v1/business-schedule?")) return ok(schedule);
        if (url.startsWith("/api/v1/catalog?")) return ok(catalogs);
        if (url.startsWith("/api/v1/schedule-block?")) return ok({ blocks: [] });
        if (url.startsWith("/api/v1/workingHours?")) return ok({ workingHours: [], pagination: { hasNextPage: false } });
        if (url.startsWith("/api/v1/availability?")) return ok({ availabilities: [], pagination: { hasNextPage: false } });
        throw Error(`Unexpected request ${url}`);
    });
    vi.mocked(apiPost).mockResolvedValue(ok({ venue: newVenue }));
    vi.mocked(apiPut).mockResolvedValue(ok(null));
});
afterEach(cleanup);
async function setup(kind: "weekly" | "dated" = "weekly") {
    render(createElement(AvailabilityPlanner, { businessId: 7 }));
    const open = await screen.findByRole("button", { name: "Configurar horario" });
    await waitFor(() => expect((open as HTMLButtonElement).disabled).toBe(false));
    await userEvent.click(kind === "weekly" ? open : screen.getByRole("button", { name: "Agregar fechas" }));
    return screen.getByRole("form", { name: kind === "weekly" ? "Configurar horario habitual" : "Configurar horario personalizado" });
}
async function addVenue(form: HTMLElement) {
    await userEvent.click(within(form).getByRole("button", { name: "+ Agregar lugar" }));
    await userEvent.type(within(form).getByRole("textbox", { name: "Nombre" }), newVenue.name);
    await userEvent.click(within(form).getByRole("button", { name: "Guardar lugar" }));
    await waitFor(() => expect((within(form).getByRole("combobox", { name: "Lugar de atención" }) as HTMLSelectElement).value).toBe("5"));
}

describe("VB-23 availability refresh after saving a venue", () => {
    it("keeps the selected service and permits one weekly save during a slow schedule refresh", async () => {
        const form = await setup();
        const pending = deferred();
        const original = vi.mocked(apiGet).getMockImplementation()!;
        vi.mocked(apiGet).mockImplementation(url => url.startsWith("/api/v1/business-schedule?") ? pending.promise : url.startsWith("/api/v1/catalog?") ? new Promise(() => {}) : original(url));
        await addVenue(form);
        expect(within(form).getByRole("checkbox", { name: service.name })).toHaveProperty("checked", true);
        expect(screen.queryByText("Agrega un servicio en Catálogos y servicios.")).toBeNull();
        await userEvent.dblClick(within(form).getByRole("button", { name: "Guardar horario" }));
        await waitFor(() => expect(apiPut).toHaveBeenCalledTimes(1));
        expect(apiPut).toHaveBeenCalledWith("/api/v1/business-schedule/weekly?businessId=7", expect.objectContaining({ venueId: 5, serviceIds: [2] }));
        expect(catalogCalls()).toHaveLength(1);
        await act(async () => pending.resolve(ok({ ...schedule, venues: [venue, newVenue] })));
    });

    it("retains the dated draft, duration and selected service when schedule refresh fails and retries", async () => {
        const form = await setup("dated");
        await userEvent.click(within(form).getByRole("button", { name: "Rango de fechas" }));
        fireEvent.change(form.querySelector('input[name="availabilityStart"]')!, { target: { value: "2099-01-04" } });
        fireEvent.change(form.querySelector('input[name="availabilityEnd"]')!, { target: { value: "2099-01-05" } });
        const pending = deferred();
        const original = vi.mocked(apiGet).getMockImplementation()!;
        let refreshes = 0;
        vi.mocked(apiGet).mockImplementation(url => url.startsWith("/api/v1/business-schedule?")
            ? ++refreshes === 1 ? pending.promise : Promise.resolve(ok({ ...schedule, venues: [venue, newVenue] })) : original(url));
        await addVenue(form);
        await act(async () => pending.resolve(unavailable));
        const alert = await screen.findByRole("alert");
        expect(alert.textContent).toContain(unavailable.message);
        expect(form.isConnected).toBe(true);
        expect((within(form).getByRole("combobox", { name: /^Servicio/ }) as HTMLSelectElement).value).toBe("2");
        expect(within(form).getByText("30 min por cita", { exact: true })).toBeTruthy();
        expect((form.querySelector('input[name="availabilityStart"]') as HTMLInputElement).value).toBe("2099-01-04");
        expect(catalogCalls()).toHaveLength(1);
        await userEvent.click(within(alert).getByRole("button", { name: "Reintentar" }));
        await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
        expect(form.isConnected).toBe(true);
        expect((within(form).getByRole("combobox", { name: "Lugar de atención" }) as HTMLSelectElement).value).toBe("5");
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Tu disponibilidad" })));
        expect(catalogCalls()).toHaveLength(1);
        expect(apiPost).toHaveBeenCalledTimes(1); // Only venue creation, never publication.
        expect(apiPut).not.toHaveBeenCalled();
    });

    it("still retries a failed initial catalog load instead of showing an empty service list", async () => {
        const original = vi.mocked(apiGet).getMockImplementation()!;
        let calls = 0;
        vi.mocked(apiGet).mockImplementation(url => url.startsWith("/api/v1/catalog?") && ++calls === 1 ? Promise.resolve(unavailable) : original(url));
        render(createElement(AvailabilityPlanner, { businessId: 7 }));
        const alert = await screen.findByRole("alert");
        expect((screen.getByRole("button", { name: "Agregar fechas" }) as HTMLButtonElement).disabled).toBe(true);
        await userEvent.click(within(alert).getByRole("button", { name: "Reintentar" }));
        await waitFor(() => expect((screen.getByRole("button", { name: "Agregar fechas" }) as HTMLButtonElement).disabled).toBe(false));
        expect(catalogCalls()).toHaveLength(2);
        expect(screen.queryByRole("alert")).toBeNull();
        expect(apiPost).not.toHaveBeenCalled();
    });

    it("shows a genuinely empty catalog only after a successful load", async () => {
        const original = vi.mocked(apiGet).getMockImplementation()!;
        vi.mocked(apiGet).mockImplementation(url => url.startsWith("/api/v1/catalog?")
            ? Promise.resolve(ok({ ...catalogs, catalogs: [] })) : original(url));
        render(createElement(AvailabilityPlanner, { businessId: 7 }));
        const open = screen.getByRole("button", { name: "Agregar fechas" });
        await waitFor(() => expect((open as HTMLButtonElement).disabled).toBe(false));
        await userEvent.click(screen.getByRole("button", { name: "Configurar horario" }));
        expect(screen.getByText("Agrega un servicio en Catálogos y servicios.", { exact: true })).toBeTruthy();
        expect((screen.getByRole("button", { name: "Guardar horario" }) as HTMLButtonElement).disabled).toBe(true);
        expect(screen.queryByRole("alert")).toBeNull();
        expect(apiPut).not.toHaveBeenCalled();
    });
});
