// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import ForgotPasswordForm from "@/app/components/auth/ForgotPasswordForm";
import ResetPasswordForm from "@/app/components/auth/ResetPasswordForm";
import { apiPost } from "@/app/lib/api/client";
import { accept } from "./helpers/alerts";

vi.mock("@/app/lib/api/client", () => ({ apiPost: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); window.location.hash = ""; });

it.each([["requested", /Si hay una cuenta con ese correo/], ["unconfigured", /Todavía no podemos enviar correos/]])("explains the %s outcome without confirming the account", async (email, text) => {
    // Answer after the double click: a late second click would take the focus away from the result.
    let answer!: (value: never) => void;
    vi.mocked(apiPost).mockImplementation(() => new Promise<never>(resolve => { answer = resolve; }));
    render(createElement(ForgotPasswordForm, { loginHref: "/login?intent=booking" }));
    await userEvent.type(screen.getByLabelText("Correo electrónico"), "ana@example.test");
    await userEvent.dblClick(screen.getByRole("button", { name: "Enviar enlace" }));
    answer({ ok: true, data: { email } } as never);
    const status = await screen.findByRole("status");
    expect(status.textContent).toMatch(text);
    await waitFor(() => expect(document.activeElement).toBe(status));
    expect(apiPost).toHaveBeenCalledTimes(1);
});

it("changes the password with the key from the link and keeps the form after a rejected one", async () => {
    window.location.hash = "secret-key";
    vi.mocked(apiPost).mockResolvedValueOnce({ ok: false, message: "El enlace no es válido o ya venció. Pide uno nuevo." } as never).mockResolvedValue({ ok: true, data: null } as never);
    render(createElement(ResetPasswordForm));
    const first = screen.getByLabelText("Contraseña nueva (mínimo 8)"), second = screen.getByLabelText("Repite la contraseña");
    const send = () => userEvent.click(screen.getByRole("button", { name: "Cambiar contraseña" }));
    await userEvent.type(first, "new-password");
    await userEvent.type(second, "different-one");
    await send();
    expect((await screen.findByRole("alert")).textContent).toBe("Las contraseñas no coinciden.");
    expect(apiPost).not.toHaveBeenCalled();
    await userEvent.clear(second);
    await userEvent.type(second, "new-password");
    await send();
    expect((await screen.findByText(/ya venció/)).getAttribute("role")).toBe("alert");
    expect(screen.getByRole("link", { name: "Pedir otro enlace" }).getAttribute("href")).toBe("/forgot-password");
    await send();
    await accept("¡Contraseña actualizada correctamente!");
    expect(screen.getByText(/Usa tu contraseña nueva para entrar/)).toBeTruthy();
    expect(apiPost).toHaveBeenLastCalledWith("/api/v1/auth/reset-password", { token: "secret-key", password: "new-password" });
});

it("offers a new link when the address has no key", () => {
    render(createElement(ResetPasswordForm));
    expect(screen.getByRole("alert").textContent).toContain("incompleto");
    expect(screen.queryByRole("button", { name: "Cambiar contraseña" })).toBeNull();
});
