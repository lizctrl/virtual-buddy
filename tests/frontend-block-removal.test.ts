// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ScheduleBlocks from "@/app/components/dashboard/ScheduleBlocks";
import { apiDelete, apiGet, apiPost, type ApiResult } from "@/app/lib/api/client";

// Real component and date controls; mocked transport, no server/data writes.
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn(), apiDelete: vi.fn() }));
const block = { id: 12, startsAt: "2099-01-04T06:00:00.000Z", endsAt: "2099-01-06T06:00:00.000Z" };
const changed = vi.fn();
beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiGet).mockResolvedValue({ ok: true, data: { blocks: [block] }, message: "" });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
async function setup(withDraft = false) {
    render(createElement(ScheduleBlocks, { businessId: 7, onChange: changed }));
    const remove = await screen.findByRole("button", { name: /^Quitar bloqueo,/ });
    if (withDraft) {
        await userEvent.click(screen.getByRole("button", { name: /Nuevo bloqueo/ }));
        fireEvent.change(document.querySelector('input[name="blockStart"]')!, { target: { value: "2099-02-01" } });
        fireEvent.change(document.querySelector('input[name="blockEnd"]')!, { target: { value: "2099-02-03" } });
    }
    await userEvent.click(remove);
    return { remove, panel: screen.getByRole("region", { name: "¿Quitar este bloqueo?" }) };
}
describe("VB-23 block removal confirmation", () => {
    it.each(["button", "Escape"])("preserves a draft and returns focus without deleting through %s", async action => {
        const { remove, panel } = await setup(true);
        expect(apiDelete).not.toHaveBeenCalled();
        expect(panel.textContent).toContain("todos los servicios");
        expect(panel.textContent).toContain("Las citas existentes se conservan");
        await waitFor(() => expect(document.activeElement).toBe(within(panel).getByRole("heading")));
        if (action === "Escape") fireEvent.keyDown(panel, { key: "Escape" });
        else await userEvent.click(within(panel).getByRole("button", { name: "Conservar bloqueo" }));
        expect(screen.queryByRole("region", { name: "¿Quitar este bloqueo?" })).toBeNull();
        await waitFor(() => expect(document.activeElement).toBe(remove));
        expect((document.querySelector('input[name="blockStart"]') as HTMLInputElement).value).toBe("2099-02-01");
        expect((document.querySelector('input[name="blockEnd"]') as HTMLInputElement).value).toBe("2099-02-03");
        expect(apiDelete).not.toHaveBeenCalled();
        expect(apiPost).not.toHaveBeenCalled();
        expect(changed).not.toHaveBeenCalled();
    });
    it.each([404, 409, 503])("preserves target, list and draft after %s, and permits retry", async status => {
        vi.mocked(apiDelete).mockResolvedValueOnce({ ok: false, data: null, code: null, status, message: `Error QA ${status}` });
        const { panel } = await setup(true);
        // Simulate the frame arriving before React commits the async error.
        const frame = vi.spyOn(window, "requestAnimationFrame").mockImplementation(callback => { callback(performance.now()); return 0; });
        await userEvent.click(within(panel).getByRole("button", { name: "Confirmar quitar bloqueo" }));
        const alert = await within(panel).findByRole("alert");
        expect(alert.textContent).toBe(`Error QA ${status}`);
        await waitFor(() => expect(document.activeElement).toBe(alert));
        frame.mockRestore();
        expect(screen.getByRole("button", { name: /^Quitar bloqueo,/ })).toBeTruthy();
        expect(changed).not.toHaveBeenCalled();
        vi.mocked(apiDelete).mockResolvedValueOnce({ ok: true, data: null, message: "" });
        await userEvent.click(within(panel).getByRole("button", { name: "Confirmar quitar bloqueo" }));
        expect(apiDelete).toHaveBeenCalledTimes(2);
        expect(apiDelete).toHaveBeenNthCalledWith(1, "/api/v1/schedule-block?businessId=7&id=12");
        expect(apiDelete).toHaveBeenNthCalledWith(2, "/api/v1/schedule-block?businessId=7&id=12");
        expect(changed).toHaveBeenCalledTimes(1);
        expect((document.querySelector('input[name="blockStart"]') as HTMLInputElement).value).toBe("2099-02-01");
        expect(screen.getByText("Bloqueo eliminado.")).toBeTruthy();
    });
    it("deletes once on double click and prevents cancelling a pending removal", async () => {
        const { panel } = await setup();
        let finish!: (result: ApiResult<unknown>) => void;
        vi.mocked(apiDelete).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        await userEvent.dblClick(within(panel).getByRole("button", { name: "Confirmar quitar bloqueo" }));
        expect(apiDelete).toHaveBeenCalledTimes(1);
        expect((within(panel).getByRole("button", { name: "Conservar bloqueo" }) as HTMLButtonElement).disabled).toBe(true);
        fireEvent.keyDown(panel, { key: "Escape" });
        expect(panel.isConnected).toBe(true);
        await act(async () => finish({ ok: true, data: null, message: "" }));
        expect(screen.queryByRole("region", { name: "¿Quitar este bloqueo?" })).toBeNull();
        expect(screen.queryByRole("button", { name: /^Quitar bloqueo,/ })).toBeNull();
        expect(screen.getByText("No hay bloqueos vigentes.")).toBeTruthy();
        expect(changed).toHaveBeenCalledTimes(1);
    });
});
