// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type * as Theme from "@/app/lib/theme";

const api = vi.hoisted(() => ({ put: vi.fn() }));
vi.mock("@/app/lib/api/client", async load => ({ ...await load<object>(), apiPut: api.put }));

const key = "virtual-buddy:theme";
let system: { dark: boolean; change: () => void };
let theme: typeof Theme, Switcher: typeof import("@/app/components/theme/ThemeSwitcher").default, Settings: typeof import("@/app/components/theme/AppearanceSettings").default;
let sync: typeof import("@/app/components/theme/use-theme").syncAccountTheme;
const shown = () => document.documentElement.dataset.theme;
const load = async () => {
    vi.resetModules();
    theme = await import("@/app/lib/theme");
    ({ default: Switcher } = await import("@/app/components/theme/ThemeSwitcher"));
    ({ default: Settings } = await import("@/app/components/theme/AppearanceSettings"));
    ({ syncAccountTheme: sync } = await import("@/app/components/theme/use-theme"));
};
beforeEach(async () => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    const listeners = new Set<() => void>();
    system = { dark: false, change() { listeners.forEach(listener => listener()); } };
    vi.stubGlobal("matchMedia", () => ({ get matches() { return system.dark; }, addEventListener: (_: string, run: () => void) => listeners.add(run), removeEventListener: (_: string, run: () => void) => listeners.delete(run) }));
    api.put.mockReset().mockResolvedValue({ ok: true, data: {}, message: "" });
    await load();
});
afterEach(async () => { cleanup(); vi.unstubAllGlobals(); });

const pick = async (name: string) => {
    await userEvent.click(screen.getByRole("button", { name: /Cambiar apariencia/ }));
    await userEvent.click(screen.getByRole("button", { name }));
};

it("Sistema follows the device without saving or announcing", async () => {
    act(() => sync("system"));
    render(createElement(Settings));
    expect(screen.getByRole("radio", { name: /Sistema/ })).toHaveProperty("checked", true);
    expect(screen.getByRole("status").textContent).toBe("Actualmente estás utilizando el modo claro.");
    system.dark = true;
    act(() => system.change());
    expect(shown()).toBe("dark");
    expect(screen.getByRole("status").textContent).toBe("Actualmente estás utilizando el modo oscuro.");
    expect(api.put).not.toHaveBeenCalled();
    expect(document.querySelector(".swal2-toast")).toBeNull();
});

it("the header and settings share one state, close with focus back and announce after saving", async () => {
    act(() => sync("light"));
    let answer!: (value: unknown) => void;
    api.put.mockReturnValueOnce(new Promise(resolve => { answer = resolve; }));
    render(createElement("div", null, createElement(Switcher), createElement(Settings)));
    await pick("Oscuro");
    expect(shown()).toBe("dark");
    expect(screen.getByRole("radio", { name: /Oscuro/ })).toHaveProperty("checked", true);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cambiar apariencia. Ahora: Oscuro" }));
    expect(screen.queryByText("Apariencia", { selector: "p" })).toBeNull();
    await vi.waitFor(() => expect(api.put).toHaveBeenCalledWith("/api/v1/appearance", { theme: "dark" }));
    expect(document.querySelector(".swal2-toast")).toBeNull();
    // Una respuesta anterior de la sesión no deshace lo que se acaba de elegir.
    act(() => sync("light"));
    expect(shown()).toBe("dark");
    await act(async () => answer({ ok: true, data: {}, message: "" }));
    await vi.waitFor(() => expect(document.querySelector(".swal2-toast")?.textContent).toContain("Apariencia actualizada"));
});

it("explains a failed save and lets the person retry", async () => {
    act(() => sync(null));
    api.put.mockResolvedValueOnce({ ok: false, data: null, message: "Sin conexión.", code: null, status: 0 });
    render(createElement(Switcher));
    await pick("Oscuro");
    await vi.waitFor(() => expect(document.querySelector(".swal2-title")?.textContent).toBe("No pudimos guardar tu apariencia"));
    await userEvent.click(screen.getByText("Reintentar"));
    await vi.waitFor(() => expect(api.put).toHaveBeenCalledTimes(2));
    expect(shown()).toBe("dark");
});

it("keeps the last look after signing out, with nothing about the account, and the next account gets its own", () => {
    theme.adoptAccountTheme("dark");
    expect({ ...localStorage }).toEqual({ [key]: "dark" });
    theme.adoptAccountTheme(null);
    expect(theme.currentPreference()).toBe("light");
    theme.adoptAccountTheme("morado");
    expect(theme.currentPreference()).toBe("light");
});

it("screens without a session have no appearance selector", async () => {
    const { default: AuthShell } = await import("@/app/components/auth/AuthShell");
    const { default: LoginShell } = await import("@/app/components/auth/LoginShell");
    render(AuthShell({ title: "Entrar", headline: "Hola", children: null }));
    render(LoginShell({ title: "Entrar", intro: "Hola", children: null }));
    expect(screen.queryByRole("button", { name: /apariencia|claro|oscuro|sistema/i })).toBeNull();
});

it.each([
    [null, false, "light"], [null, true, "light"], ["dark", false, "dark"], ["light", true, "light"],
    ["system", false, "light"], ["system", true, "dark"], ["roto", true, "light"]
])("the script before the first paint agrees with the store: %s, dark device %s", async (saved, dark, expected) => {
    if (saved) localStorage.setItem(key, saved);
    system.dark = dark;
    await load();
    new Function(theme.themeScript)();
    expect(shown()).toBe(expected);
    expect(theme.currentTheme()).toBe(expected);
});
