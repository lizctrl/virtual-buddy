// @vitest-environment jsdom
import { userEvent } from "@testing-library/user-event";
import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { confirmAction, runRequest, showServiceFailure, showSuccess, showToast } from "@/app/components/ui/alerts";
import { Swal } from "@/app/components/ui/swal";
import { accept, ask, escape, modal, press, toast } from "./helpers/alerts";

const ok = { ok: true as const, data: null, message: "" };
const fail = (status: number, message = "Motivo QA") => ({ ok: false as const, data: null, code: null, status, message });
const labels = { busy: "Guardando…", failed: "No pudimos guardar" };
function starter() {
    const button = document.createElement("button");
    button.textContent = "Origen";
    document.body.append(button);
    button.focus();
    return button;
}
beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
});
afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ""; });

describe("confirmations", () => {
    it.each(["Cancelar", "Escape"])("runs nothing with %s and returns the focus", async way => {
        const button = starter(), request = vi.fn();
        const answer = confirmAction({ ...labels, title: "¿Eliminar?", action: "Sí, eliminar", danger: true, request });
        const popup = await ask("¿Eliminar?");
        // Lo destructivo nunca queda a un Enter de distancia.
        expect(document.activeElement).toBe(within(popup).getByRole("button", { name: "Cancelar" }));
        if (way === "Escape") await escape(); else await press(way);
        expect(await answer).toBeNull();
        expect(request).not.toHaveBeenCalled();
        await waitFor(() => expect(document.activeElement).toBe(button));
    });
    it("waits for a button that is still disabled before giving the focus back", async () => {
        const button = starter();
        const answer = confirmAction({ ...labels, title: "¿Seguir?", action: "Sí", request: vi.fn() }).then(result => { window.setTimeout(() => { button.disabled = false; }); return result; });
        button.disabled = true; button.blur();
        await ask("¿Seguir?");
        await press("Cancelar");
        await answer;
        await waitFor(() => expect(document.activeElement).toBe(button));
    });
    it("sends one request and stays open until the server answers", async () => {
        let finish!: (value: typeof ok) => void;
        const request = vi.fn(() => new Promise<typeof ok>(resolve => { finish = resolve; }));
        const answer = confirmAction({ ...labels, title: "¿Eliminar?", action: "Sí, eliminar", request });
        await ask("¿Eliminar?");
        await userEvent.dblClick(screen.getByRole("button", { name: "Sí, eliminar" }));
        await userEvent.keyboard("{Escape}");
        expect(modal()?.textContent).toContain("Guardando…");
        expect(request).toHaveBeenCalledTimes(1);
        finish(ok);
        expect(await answer).toBe(ok);
    });
    it("shows what people typed as text, never as HTML", async () => {
        void showSuccess({ title: "¡Listo!", text: "<img src=x onerror=alert(1)>", details: [["Cliente", "<b>Ana</b>"], ["Lugar", undefined]] });
        const popup = await ask("¡Listo!");
        expect(popup.querySelector("img[src=x], dd b")).toBeNull();
        expect(popup.textContent).toContain("<b>Ana</b>");
        expect(popup.textContent).not.toContain("Lugar");
    });
    it("opens above a native dialog and leaves it as it was", async () => {
        const dialog = document.createElement("dialog");
        document.body.append(dialog);
        dialog.showModal();
        void showSuccess({ title: "¡Listo!" });
        expect((await ask("¡Listo!")).closest("dialog")).not.toBe(dialog);
        expect(modal()!.closest("dialog")).toBeTruthy();
        await press("Entendido");
        expect(document.querySelectorAll("dialog")).toHaveLength(1);
        expect(dialog.open).toBe(true);
    });
});

describe("requests", () => {
    it("offers to retry only what can work again", async () => {
        const request = vi.fn().mockResolvedValueOnce(fail(503)).mockResolvedValueOnce(ok);
        const answer = runRequest({ ...labels, request });
        expect((await ask("No pudimos guardar")).textContent).toContain("Motivo QA");
        await press("Reintentar");
        expect(await answer).toBe(ok);
        expect(request).toHaveBeenCalledTimes(2);
        const refused = runRequest({ ...labels, request: async () => fail(409) });
        expect(within(await ask("No pudimos guardar")).queryByRole("button", { name: "Reintentar" })).toBeNull();
        await press("Entendido");
        expect(await refused).toMatchObject({ status: 409 });
    });
    it("leaves an expired session to the application", async () => {
        expect(await runRequest({ ...labels, request: async () => fail(401) })).toMatchObject({ status: 401 });
        expect(modal()).toBeNull();
    });
    it("shows the loader only when it takes long, and replaces it with the result", async () => {
        expect(await runRequest({ ...labels, request: async () => ok })).toBe(ok);
        expect(modal()).toBeNull();
        let finish!: (value: ReturnType<typeof fail>) => void;
        const answer = runRequest({ ...labels, request: () => new Promise(resolve => { finish = resolve; }) });
        await ask("Guardando…");
        await userEvent.keyboard("{Escape}");
        expect(modal()).toBeTruthy();
        finish(fail(400));
        await accept("No pudimos guardar");
        await answer;
    });
    it("keeps a rejected password next to its form", async () => {
        expect(await showServiceFailure("No pudimos entrar", fail(401))).toBe(false);
        expect(modal()).toBeNull();
        const shown = showServiceFailure("No pudimos entrar", fail(429));
        await accept("No pudimos entrar");
        expect(await shown).toBe(true);
    });
});

it("shows a compact notice without taking the focus, after the modal closes", async () => {
    const button = starter();
    const done = showSuccess({ title: "¡Listo!" });
    await ask("¡Listo!");
    const undone = showToast("¡Archivada!", { action: "Deshacer" });
    expect(screen.queryByText("¡Archivada!")).toBeNull();
    await press("Entendido");
    await done;
    await toast("¡Archivada!");
    expect(document.activeElement).toBe(button);
    await userEvent.click(Swal.getConfirmButton()!);
    expect(await undone).toBe(true);
});
