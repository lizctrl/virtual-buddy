import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect } from "vitest";
import { Swal } from "@/app/components/ui/swal";

// jsdom no calcula tamaños ni tiene innerText: SweetAlert2 los usa para elegir el foco y rotular el campo.
const rects = HTMLElement.prototype.getClientRects;
HTMLElement.prototype.getClientRects = function () {
    const hidden = [...this.closest(".swal2-popup")?.querySelectorAll<HTMLElement>("*") ?? []].some(node => node.style.display === "none" && node.contains(this));
    return this.closest(".swal2-popup") && !hidden ? [new DOMRect(0, 0, 100, 44)] as unknown as DOMRectList : rects.call(this);
};
Object.defineProperty(HTMLElement.prototype, "innerText", { configurable: true, get() { return this.textContent; }, set(value: string) { this.textContent = value; } });

/** Los avisos viven fuera de React: `cleanup` no los quita. */
afterEach(() => { Swal.close(); document.querySelectorAll(".swal2-container, .vb-swal-host").forEach(node => node.remove()); });

/** El aviso modal abierto, o null. Los compactos no cuentan. */
export const modal = () => document.querySelector<HTMLElement>(".swal2-popup:not(.swal2-toast)");
/** Espera el aviso con ese título. */
export async function ask(title: string | RegExp) {
    await waitFor(() => title instanceof RegExp ? expect(modal()?.querySelector(".swal2-title")?.textContent ?? "").toMatch(title) : expect(modal()?.querySelector(".swal2-title")?.textContent).toBe(title));
    return modal()!;
}
/** SweetAlert2 devuelve el foco 100 ms después de cerrar; recién ahí quien llamó actualiza la pantalla y devuelve el foco. */
const settle = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 130)); });
/** Pulsa un botón del aviso abierto y espera a que se cierre o empiece a guardar. */
export async function press(name: string) {
    await waitFor(() => expect(modal()).toBeTruthy());
    const popup = modal()!;
    await userEvent.click(within(popup).getByRole("button", { name }));
    await waitFor(() => expect(modal() !== popup || Swal.isLoading()).toBe(true));
    await settle();
}
/** Con un título, además comprueba que ese aviso haya salido. */
export async function accept(title: string | RegExp) {
    const popup = await ask(title);
    const text = popup.textContent ?? "";
    await press("Entendido");
    return text;
}
export async function escape() {
    await waitFor(() => expect(modal()).toBeTruthy());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(modal()).toBeNull());
    await settle();
}
/** Aviso compacto. */
export const toast = (title: string | RegExp) => screen.findByText(title, { selector: ".swal2-toast .swal2-title" });
