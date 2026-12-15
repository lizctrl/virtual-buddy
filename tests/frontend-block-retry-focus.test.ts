// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ScheduleBlocks from "@/app/components/dashboard/ScheduleBlocks";
import { apiDelete, apiGet, apiPost, type ApiResult } from "@/app/lib/api/client";

// Real component and controls, simulated transport; no database or permissions proof.
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn(), apiDelete: vi.fn() }));
const ok = { ok: true as const, data: { blocks: [] }, message: "Correcto" };
const fail = { ok: false as const, data: null, code: null, status: 503, message: "Servicio QA no disponible" };
beforeEach(() => { vi.clearAllMocks(); vi.mocked(apiGet).mockResolvedValue(fail); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("VB-63 retry focus in business blocks", () => {
    it("cancels an older heading focus when a removal error arrives before the next animation frame", async () => {
        const frames = new Map<number, FrameRequestCallback>();
        let sequence = 0;
        vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { frames.set(++sequence, callback); return sequence; });
        vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
        vi.mocked(apiGet).mockResolvedValueOnce({ ...ok, data: { blocks: [{ id: 12, startsAt: "2099-01-04T06:00:00Z", endsAt: "2099-01-05T06:00:00Z" }] } });
        vi.mocked(apiDelete).mockResolvedValueOnce(fail);
        render(createElement(ScheduleBlocks, { businessId: 7, onChange: vi.fn() }));
        await userEvent.click(await screen.findByRole("button", { name: /^Quitar bloqueo,/ }));
        await userEvent.click(screen.getByRole("button", { name: "Confirmar quitar bloqueo" }));
        const alert = await screen.findByRole("alert");
        expect(frames.size).toBe(0);
        await act(async () => { for (const callback of frames.values()) callback(0); frames.clear(); });
        expect(document.activeElement).toBe(alert);
    });
    it("keeps the retry control focused while pending, sends one GET and focuses the heading on success", async () => {
        render(createElement(ScheduleBlocks, { businessId: 7, onChange: vi.fn() }));
        const alert = await screen.findByRole("alert");
        const retry = within(alert).getByRole("button", { name: "Reintentar" });
        let finish!: (result: ApiResult<unknown>) => void;
        vi.mocked(apiGet).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        await userEvent.dblClick(retry);
        expect(apiGet).toHaveBeenCalledTimes(2);
        expect(retry.isConnected).toBe(true);
        expect(document.activeElement).toBe(retry);
        expect(retry.getAttribute("aria-disabled")).toBe("true");
        expect(alert.getAttribute("aria-busy")).toBe("true");
        await act(async () => finish(ok));
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Bloqueos del negocio" })));
        expect(screen.queryByRole("alert")).toBeNull();
        expect(screen.getByText("No hay bloqueos vigentes.")).toBeTruthy();
        expect(apiPost).not.toHaveBeenCalled();
        expect(apiDelete).not.toHaveBeenCalled();
    });
    it("focuses the retained error on repeated failure and permits a deliberate retry", async () => {
        render(createElement(ScheduleBlocks, { businessId: 7, onChange: vi.fn() }));
        const alert = await screen.findByRole("alert");
        await userEvent.click(within(alert).getByRole("button", { name: "Reintentar" }));
        await waitFor(() => expect(document.activeElement).toBe(alert));
        expect(screen.getAllByRole("alert")).toHaveLength(1);
        expect(alert.getAttribute("aria-busy")).toBe("false");
        vi.mocked(apiGet).mockResolvedValueOnce(ok);
        await userEvent.click(within(alert).getByRole("button", { name: "Reintentar" }));
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Bloqueos del negocio" })));
        expect(apiGet).toHaveBeenCalledTimes(3);
    });
    it("keeps an existing date draft through a failed refresh and successful retry", async () => {
        vi.mocked(apiGet).mockResolvedValueOnce(ok);
        const props = { businessId: 7, onChange: vi.fn(), refreshKey: 0 };
        const { rerender } = render(createElement(ScheduleBlocks, props));
        await screen.findByText("No hay bloqueos vigentes.");
        await userEvent.click(screen.getByRole("button", { name: "Nuevo bloqueo" }));
        const start = document.querySelector<HTMLInputElement>('input[name="blockStart"]')!;
        fireEvent.change(start, { target: { value: "2099-01-04" } });
        rerender(createElement(ScheduleBlocks, { ...props, refreshKey: 1 }));
        const alert = await screen.findByRole("alert");
        vi.mocked(apiGet).mockResolvedValueOnce(ok);
        await userEvent.click(within(alert).getByRole("button", { name: "Reintentar" }));
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Bloqueos del negocio" })));
        expect(document.querySelector('input[name="blockStart"]')).toBe(start);
        expect(start.value).toBe("2099-01-04");
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("ignores a retry result after unmount instead of moving focus elsewhere", async () => {
        const { unmount } = render(createElement(ScheduleBlocks, { businessId: 7, onChange: vi.fn() }));
        await screen.findByRole("alert");
        let finish!: (result: ApiResult<unknown>) => void;
        vi.mocked(apiGet).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
        unmount();
        const target = document.createElement("button");
        document.body.append(target); target.focus();
        await act(async () => finish(ok));
        expect(document.activeElement).toBe(target);
        target.remove();
    });
});

it("VB-40 focuses the same validation error on every block submission without sending a request", async () => {
    vi.mocked(apiGet).mockResolvedValueOnce(ok);
    render(createElement(ScheduleBlocks, { businessId: 7, onChange: vi.fn() }));
    await userEvent.click(await screen.findByRole("button", { name: "Nuevo bloqueo" }));
    const form = screen.getByRole("form", { name: "Crear bloqueo" });
    const submit = within(form).getByRole("button", { name: "Bloquear" });
    for (let attempt = 0; attempt < 2; attempt++) {
        submit.focus();
        fireEvent.submit(form);
        await waitFor(() => expect(document.activeElement).toBe(within(form).getByRole("alert")));
    }
    expect(apiPost).not.toHaveBeenCalled();
    expect(apiDelete).not.toHaveBeenCalled();
});
