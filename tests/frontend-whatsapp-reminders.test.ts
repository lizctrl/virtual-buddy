// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import WhatsappReminders from "@/app/components/ui/WhatsappReminders";
import { apiGet, apiPut } from "@/app/lib/api/client";
import { reminderConsentText } from "@/app/lib/reminder-rules";

vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPut: vi.fn() }));
const ok = (data: unknown) => ({ ok: true, data, message: "" }) as never;
const off = { available: true, active: false, phone: "+506 8888 0000" };
beforeEach(() => { vi.clearAllMocks(); vi.mocked(apiGet).mockResolvedValue(ok(off)); });
afterEach(cleanup);
const heading = () => screen.queryByRole("heading", { name: "Recordatorios por WhatsApp" });

it("asks for an explicit yes, sends it once and offers the way out", async () => {
    vi.mocked(apiPut).mockImplementation(async (_, body) => ok({ ...off, ...body as object }));
    render(createElement(WhatsappReminders));
    const accept = await screen.findByRole("button", { name: "Acepto, activar recordatorios" });
    expect(screen.getByText(new RegExp(reminderConsentText.slice(0, 40)))).toBeTruthy(); expect(screen.getByText("+506 8888 0000")).toBeTruthy();
    await userEvent.dblClick(accept);
    await screen.findByText("Activados"); expect(apiPut).toHaveBeenCalledExactlyOnceWith("/api/v1/reminders", { active: true });
    await waitFor(() => expect(document.activeElement).toBe(heading()));
    await userEvent.click(screen.getByRole("button", { name: "Desactivar recordatorios" }));
    await screen.findByRole("button", { name: "Acepto, activar recordatorios" });
});

it("stays hidden while the feature is off, unknown or useless for this appointment", async () => {
    vi.mocked(apiGet).mockResolvedValueOnce(ok({ ...off, available: false })).mockResolvedValueOnce({ ok: false, status: 503, message: "x", code: null, data: null } as never);
    render(createElement(WhatsappReminders)); render(createElement(WhatsappReminders));
    await waitFor(() => expect(apiGet).toHaveBeenCalledTimes(2)); expect(heading()).toBeNull();
    render(createElement(WhatsappReminders, { startsAt: new Date(Date.now() + 3_600_000).toISOString() }));
    expect(apiGet).toHaveBeenCalledTimes(2); expect(heading()).toBeNull();
});

it("explains a missing phone and a failed change", async () => {
    vi.mocked(apiGet).mockResolvedValueOnce(ok({ ...off, phone: null }));
    render(createElement(WhatsappReminders, { startsAt: new Date(Date.now() + 90 * 3_600_000).toISOString() }));
    expect((await screen.findByRole("link", { name: "Mi perfil" })).getAttribute("href")).toBe("/profile"); cleanup();
    vi.mocked(apiPut).mockResolvedValue({ ok: false, status: 503, message: "Sin servicio", code: null, data: null } as never);
    render(createElement(WhatsappReminders)); await userEvent.click(await screen.findByRole("button", { name: /Acepto/ }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("alert"))); expect(screen.getByRole("alert").textContent).toBe("Sin servicio");
});
