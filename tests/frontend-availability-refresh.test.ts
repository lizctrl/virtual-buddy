// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import AvailabilityPlanner from "@/app/components/dashboard/AvailabilityPlanner";
import { apiGet, apiPost, apiPut, type ApiResult } from "@/app/lib/api/client";
import { chosen, pickTwoDates, openBasics } from "./dated-days";
import { accept } from "./helpers/alerts";

// La Agenda tiene sus propias pruebas; aquí solo importa que la pestaña Calendario la use.
vi.mock("@/app/components/dashboard/AppointmentCalendar", async () => {
    const { createElement } = await import("react");
    return { default: ({ initialDay }: { initialDay: string }) => createElement("section", { "aria-label": "Agenda" }, initialDay) };
});
// Real planner, editors and venue picker. Deferred transport only; no database.
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn(), apiPut: vi.fn(), apiDelete: vi.fn() }));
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

beforeAll(() => {
    HTMLElement.prototype.scrollIntoView = vi.fn();
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
});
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
    render(createElement(AvailabilityPlanner, { businessId: 7, ownerId: 1 }));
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
    it("adds a venue in a window, keeps typed data on an outside click or an error, and returns focus", async () => {
        const form = await setup("dated");
        await openBasics();
        const add = within(form).getByRole("button", { name: "+ Agregar lugar" });
        await userEvent.click(add);
        let dialog = screen.getByRole("dialog", { name: "Nuevo lugar" });
        const name = () => within(dialog).getByRole("textbox", { name: "Nombre" }) as HTMLInputElement;
        expect(document.activeElement).toBe(name());
        await userEvent.click(dialog);
        expect(screen.queryByRole("dialog")).toBeNull();
        await waitFor(() => expect(document.activeElement).toBe(add));
        await userEvent.click(add);
        dialog = screen.getByRole("dialog", { name: "Nuevo lugar" });
        await userEvent.type(name(), "Local QA");
        await userEvent.click(dialog);
        vi.mocked(apiPost).mockResolvedValueOnce(unavailable);
        await userEvent.type(name(), "{Enter}");
        expect(await accept("No pudimos guardar el lugar")).toContain(unavailable.message);
        expect(name().value).toBe("Local QA");
        expect(apiPost).toHaveBeenCalledTimes(1);
        await userEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));
        expect(screen.queryByRole("dialog")).toBeNull();
        expect(form.isConnected).toBe(true);
    });
    it("keeps the selected service and permits one weekly save during a slow schedule refresh", async () => {
        const form = await setup();
        const pending = deferred();
        const original = vi.mocked(apiGet).getMockImplementation()!;
        vi.mocked(apiGet).mockImplementation(url => url.startsWith("/api/v1/business-schedule?") ? pending.promise : url.startsWith("/api/v1/catalog?") ? new Promise(() => {}) : original(url));
        await openBasics();
        await addVenue(form);
        expect(screen.queryByText(/agrega un servicio/)).toBeNull();
        await userEvent.dblClick(within(form).getByRole("button", { name: "Guardar horario" }));
        await waitFor(() => expect(apiPut).toHaveBeenCalledTimes(1));
        expect(apiPut).toHaveBeenCalledWith("/api/v1/business-schedule/weekly?businessId=7", expect.objectContaining({ venueId: 5, serviceIds: null }));
        expect(catalogCalls()).toHaveLength(1);
        await act(async () => pending.resolve(ok({ ...schedule, venues: [venue, newVenue] })));
    });

    it("retains the dated draft, duration and selected service when schedule refresh fails and retries", async () => {
        const form = await setup("dated");
        await pickTwoDates();
        const pending = deferred();
        const original = vi.mocked(apiGet).getMockImplementation()!;
        let refreshes = 0;
        vi.mocked(apiGet).mockImplementation(url => url.startsWith("/api/v1/business-schedule?")
            ? ++refreshes === 1 ? pending.promise : Promise.resolve(ok({ ...schedule, venues: [venue, newVenue] })) : original(url));
        await addVenue(form);
        await act(async () => pending.resolve(unavailable));
        const alert = (await screen.findByText(new RegExp(unavailable.message))).closest<HTMLElement>("[role=alert]")!;
        expect(form.isConnected).toBe(true);
        expect((within(form).getByRole("combobox", { name: /^Servicio/ }) as HTMLSelectElement).value).toBe("2");
        expect(within(form).getByText(/32 turnos previstos de 30 min/)).toBeTruthy();
        expect([4, 5, 6].map(chosen)).toEqual([true, false, true]);
        expect(catalogCalls()).toHaveLength(1);
        await userEvent.click(within(alert).getByRole("button", { name: "Reintentar" }));
        await waitFor(() => expect(alert.isConnected).toBe(false));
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
        render(createElement(AvailabilityPlanner, { businessId: 7, ownerId: 1 }));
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
        render(createElement(AvailabilityPlanner, { businessId: 7, ownerId: 1 }));
        const open = screen.getByRole("button", { name: "Agregar fechas" });
        await waitFor(() => expect((open as HTMLButtonElement).disabled).toBe(false));
        await userEvent.click(screen.getByRole("button", { name: "Configurar horario" }));
        expect(screen.getByText(/agrega un servicio en la sección Servicios/)).toBeTruthy();
        expect((screen.getByRole("button", { name: "Guardar horario" }) as HTMLButtonElement).disabled).toBe(true);
        expect(screen.queryByRole("alert")).toBeNull();
        expect(apiPut).not.toHaveBeenCalled();
    });
});
