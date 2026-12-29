// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import CalendarSubscription from "@/app/components/calendar/CalendarSubscription";
import { apiDelete, apiGet, apiPost } from "@/app/lib/api/client";
import { accept, ask, press } from "./helpers/alerts";

vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn(), apiDelete: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

function open() {
    const { container } = render(createElement(CalendarSubscription));
    // jsdom dispatches "toggle" by itself, like the browser.
    container.querySelector("details")!.open = true;
}

it("creates the link once, shows it and lets the person turn it off", async () => {
    vi.mocked(apiGet).mockResolvedValue({ ok: true, data: { active: false } } as never);
    vi.mocked(apiPost).mockResolvedValue({ ok: true, data: { path: "/api/v1/calendar-feed/secret" } } as never);
    vi.mocked(apiDelete).mockResolvedValue({ ok: true, data: { active: false } } as never);
    open();
    await userEvent.dblClick(await screen.findByRole("button", { name: "Crear mi enlace" }));
    const field = await screen.findByLabelText("Tu enlace privado") as HTMLInputElement;
    expect(field.value).toBe(`${window.location.origin}/api/v1/calendar-feed/secret`);
    expect(document.activeElement).toBe(field);
    expect(apiPost).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Abrir en Calendario" }).getAttribute("href")).toBe(field.value.replace("http:", "webcal:"));
    await userEvent.click(screen.getByRole("button", { name: "Desactivar enlace" }));
    await ask("¿Desactivar tu enlace?");
    expect(apiDelete).not.toHaveBeenCalled();
    await press("Sí, desactivar");
    await accept("¡Enlace desactivado correctamente!");
    expect(screen.queryByLabelText("Tu enlace privado")).toBeNull();
});

it("does not claim there is no link when the check fails", async () => {
    vi.mocked(apiGet).mockResolvedValueOnce({ ok: false, message: "Inicia sesión." } as never).mockResolvedValue({ ok: true, data: { active: true } } as never);
    open();
    expect((await screen.findByRole("alert")).textContent).toContain("Inicia sesión.");
    expect(screen.queryByRole("button", { name: "Crear mi enlace" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByRole("button", { name: "Crear otro enlace" })).toBeTruthy();
});
