// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BusinessAvailability from "@/app/components/dashboard/BusinessAvailability";
import { apiDelete, apiGet, apiPost, type ApiResult } from "@/app/lib/api/client";

// Actual legacy panel and forms. Simulated transport, no database.
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn(), apiDelete: vi.fn() }));
const ok = <T,>(data: T) => ({ ok: true as const, data, message: "Correcto" });
const dated = [
    { id: 10, date: "2099-01-04T00:00:00.000Z", startTime: "09:00", endTime: "10:00", status: "available" },
    { id: 11, date: "2099-01-05T00:00:00.000Z", startTime: "11:00", endTime: "12:00", status: "available" },
];
const onChange = vi.fn();
beforeAll(() => { HTMLElement.prototype.scrollIntoView = vi.fn(); });
beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiDelete).mockResolvedValue(ok(null));
    vi.mocked(apiGet).mockImplementation(async url => {
        if (url.includes("/catalog?")) return ok({ catalogs: [{ id: 3, name: "QA", services: [{ id: 2, name: "Consulta QA", state: true, durationMinutes: 30 }] }], pagination: { hasNextPage: false } });
        if (url.includes("/schedule-block?")) return ok({ blocks: [] });
        if (url.includes("/workingHours?")) return ok({ workingHours: [], pagination: { hasNextPage: false } });
        if (url.includes("/availability?")) return ok({ availabilities: dated, pagination: { hasNextPage: false } });
        throw Error(`Unexpected request ${url}`);
    });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
async function setup() {
    render(createElement(BusinessAvailability, { businessId: 7, onChange }));
    await userEvent.click(screen.getByText("Horarios por servicio y aperturas puntuales"));
    const buttons = await screen.findAllByRole("button", { name: /^Quitar apertura/ });
    return buttons[0];
}
async function ask(trigger: HTMLElement) {
    await userEvent.click(trigger);
    return screen.getByRole("region", { name: "¿Eliminar esta apertura puntual?" });
}
describe("VB-40 safe legacy dated opening removal", () => {
    it("requires a decision with date and hours without deleting or closing an open form", async () => {
        const trigger = await setup();
        await userEvent.click(screen.getByRole("button", { name: /Agregar apertura/ }));
        const form = screen.getByRole("button", { name: "Guardar" }).closest("form")!;
        const input = form.querySelector('input[name="startTime"]')!;
        fireEvent.change(within(form).getByLabelText("Desde: hora"), { target: { value: "08" } });
        fireEvent.change(within(form).getByLabelText("Desde: minutos"), { target: { value: "30" } });
        const panel = await ask(trigger);
        expect(panel.textContent).toContain("4 ene 2099");
        expect(panel.textContent).toContain("09:00 – 10:00");
        expect(apiDelete).not.toHaveBeenCalled();
        await userEvent.click(within(panel).getByRole("button", { name: "Conservar apertura" }));
        await waitFor(() => expect(document.activeElement).toBe(trigger));
        expect(form.isConnected).toBe(true);
        expect((input as HTMLInputElement).value).toBe("08:30");
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("Escape cancels and restores focus without altering either opening", async () => {
        const trigger = await setup();
        const panel = await ask(trigger);
        fireEvent.keyDown(panel, { key: "Escape" });
        await waitFor(() => expect(document.activeElement).toBe(trigger));
        expect(screen.queryByRole("region", { name: "¿Eliminar esta apertura puntual?" })).toBeNull();
        expect(screen.getAllByRole("button", { name: /^Quitar apertura/ })).toHaveLength(2);
        expect(apiDelete).not.toHaveBeenCalled();
    });
    it("does not leave a heading frame that can steal focus from a later error", async () => {
        const frames: FrameRequestCallback[] = [];
        vi.spyOn(window, "requestAnimationFrame").mockImplementation(callback => { frames.push(callback); return frames.length; });
        vi.mocked(apiDelete).mockResolvedValueOnce({ ok: false, status: 503, data: null, code: null, message: "Fallo foco QA" });
        const panel = await ask(await setup());
        expect(document.activeElement).toBe(within(panel).getByRole("heading"));
        await userEvent.click(within(panel).getByRole("button", { name: "Eliminar apertura" }));
        const alert = await screen.findByRole("alert");
        expect(document.activeElement).toBe(alert);
        await act(async () => { for (const frame of frames) frame(0); });
        expect(document.activeElement).toBe(alert);
    });
    it("deletes only the confirmed id, retains other rows and focuses the dated section", async () => {
        const panel = await ask(await setup());
        await userEvent.click(within(panel).getByRole("button", { name: "Eliminar apertura" }));
        await screen.findByText("Apertura eliminada.");
        expect(apiDelete).toHaveBeenCalledExactlyOnceWith("/api/v1/availability/10");
        expect(screen.getAllByRole("button", { name: /^Quitar apertura/ })).toHaveLength(1);
        expect(screen.getByRole("button", { name: /^Quitar apertura/ }).textContent).toBe("Quitar");
        expect(screen.getByText("5 ene 2099")).toBeTruthy();
        expect(onChange).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Aperturas puntuales" })));
    });
    it.each([409, 503, 401])("preserves the row and decision on %s without retrying automatically", async status => {
        const trigger = await setup();
        vi.mocked(apiDelete).mockResolvedValueOnce({ ok: false, data: null, code: null, status, message: `Fallo QA ${status}` });
        const panel = await ask(trigger);
        // Simulate the frame arriving before React commits the async error.
        const frame = vi.spyOn(window, "requestAnimationFrame").mockImplementation(callback => { callback(performance.now()); return 0; });
        await userEvent.click(within(panel).getByRole("button", { name: "Eliminar apertura" }));
        const alert = await screen.findByRole("alert");
        expect(alert.textContent).toBe(`Fallo QA ${status}`);
        await waitFor(() => expect(document.activeElement).toBe(alert));
        frame.mockRestore();
        expect(screen.getAllByRole("button", { name: /^Quitar apertura/ })).toHaveLength(2);
        expect(onChange).not.toHaveBeenCalled();
        expect(apiDelete).toHaveBeenCalledTimes(1);
        await userEvent.click(within(panel).getByRole("button", { name: "Conservar apertura" }));
        await waitFor(() => expect(document.activeElement).toBe(trigger));
    });
    it("blocks duplicate submissions and cancellation while awaiting the response", async () => {
        const trigger = await setup();
        let finish!: (result: ApiResult<unknown>) => void;
        vi.mocked(apiDelete).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        const panel = await ask(trigger);
        const confirm = within(panel).getByRole("button", { name: "Eliminar apertura" });
        fireEvent.click(confirm); fireEvent.click(confirm);
        expect(apiDelete).toHaveBeenCalledTimes(1);
        expect((within(panel).getByRole("button", { name: "Conservar apertura" }) as HTMLButtonElement).disabled).toBe(true);
        fireEvent.keyDown(panel, { key: "Escape" });
        expect(panel.isConnected).toBe(true);
        await act(async () => finish({ ok: false, data: null, code: null, status: 503, message: "No disponible QA" }));
        expect((within(panel).getByRole("button", { name: "Conservar apertura" }) as HTMLButtonElement).disabled).toBe(false);
    });
});
