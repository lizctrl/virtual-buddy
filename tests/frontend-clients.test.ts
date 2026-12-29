// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import BusinessModeration from "@/app/components/dashboard/BusinessModeration";
import { apiGet, apiPost } from "@/app/lib/api/client";
import { accept, ask, modal, press } from "./helpers/alerts";

vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn() }));
const ok = <T,>(data: T) => ({ ok: true as const, data, message: "" });
const clients = [
    { id: 1, name: "Ana", last_name: "Pérez", email: "ana@qa.test", block: null },
    { id: 2, name: "Beto", last_name: "Mora", email: "beto@qa.test", block: { reason: "Faltó tres veces" } }
];
const onNew = vi.fn(), onOpen = vi.fn();
beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
});
beforeEach(async () => {
    vi.clearAllMocks();
    vi.mocked(apiGet).mockResolvedValue(ok({ clients, external: [{ id: 1, name: "Ana Externa", phone: "8888-1234", email: null }] }));
    render(createElement(BusinessModeration, { businessId: 7, businessName: "QA", ownerId: 3, onNew, onOpen }));
    await screen.findByText("Ana Pérez");
});
afterEach(cleanup);

describe("clients panel", () => {
    it("tells accounts and external people apart, and books from either one", async () => {
        const card = (name: string) => screen.getByText(name).closest("li")!;
        expect(within(card("Ana Pérez")).getByText("Usuario de Virtual Buddy")).toBeTruthy();
        const external = card("Ana Externa");
        expect(within(external).getByText("Cliente externo")).toBeTruthy();
        // Same id in both lists: they are different people.
        expect(within(external).queryByRole("button", { name: /Bloquear/ })).toBeNull();
        await userEvent.click(within(external).getByRole("button", { name: "Nueva cita para Ana Externa" }));
        expect(onNew).toHaveBeenLastCalledWith({ type: "external", id: 1, name: "Ana Externa", phone: "8888-1234", email: null });
        expect(screen.queryByRole("button", { name: "Nueva cita para Beto Mora" })).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: /^Externos/ }));
        expect(screen.queryByText("Ana Pérez")).toBeNull();
    });
    it("shows the history of one person and opens the chosen appointment", async () => {
        vi.mocked(apiGet).mockResolvedValue(ok({ appointments: [{ id: 40, userId: null, externalClientId: 1, serviceId: 2, status: "confirmed", dueDate: "2027-01-05T15:00:00Z", service: { name: "Corte", durationMinutes: 30 } }], pagination: { hasNextPage: false } }));
        await userEvent.click(screen.getByRole("button", { name: "Ver citas de Ana Externa" }));
        const dialog = screen.getByRole("dialog", { name: "Citas de Ana Externa" });
        await userEvent.click(await within(dialog).findByRole("button", { name: /Corte/ }));
        const url = new URL(String(vi.mocked(apiGet).mock.lastCall![0]), "http://test");
        expect(Object.fromEntries(url.searchParams)).toMatchObject({ ownerId: "3", businessId: "7", externalClientId: "1" });
        expect(url.searchParams.has("userId")).toBe(false);
        expect(onOpen).toHaveBeenCalledWith("2027-01-05", 40);
    });
    it("filters the blocked ones and searches without accents", async () => {
        expect(screen.getByText("Faltó tres veces")).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: /^Bloqueados/ }));
        expect(screen.queryByText("Ana Pérez")).toBeNull();
        expect(screen.getByText("Beto Mora")).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: /^Todos/ }));
        await userEvent.type(screen.getByRole("searchbox", { name: "Buscar cliente" }), "perez");
        expect(screen.getByText("Ana Pérez")).toBeTruthy();
        expect(screen.queryByText("Beto Mora")).toBeNull();
    });
    it("requires a reason, keeps it after an error and then blocks", async () => {
        await userEvent.click(screen.getByRole("button", { name: "Bloquear cliente: Ana Pérez" }));
        const dialog = await ask("¿Bloquear a este cliente?");
        await userEvent.click(within(dialog).getByRole("button", { name: "Bloquear cliente" }));
        await waitFor(() => expect(dialog.querySelector(".swal2-validation-message")?.textContent).toContain("Escribe un motivo"));
        expect(apiPost).not.toHaveBeenCalled();
        const reason = () => screen.getByRole("textbox", { name: "Motivo del bloqueo" }) as HTMLTextAreaElement;
        await userEvent.type(reason(), " Inasistencias ");
        vi.mocked(apiPost).mockResolvedValueOnce({ ok: false, data: null, code: null, status: 503, message: "Sin conexión" });
        await press("Bloquear cliente");
        expect((await ask("No pudimos bloquear al cliente")).textContent).toContain("Sin conexión");
        await press("Reintentar");
        await ask("¿Bloquear a este cliente?");
        expect(reason().value).toBe("Inasistencias");
        vi.mocked(apiPost).mockResolvedValueOnce(ok({ moderation: { reason: "Inasistencias" } }));
        await press("Bloquear cliente");
        await accept("¡Cliente bloqueado correctamente!");
        await screen.findByRole("button", { name: "Desbloquear cliente: Ana Pérez" });
        expect(apiPost).toHaveBeenLastCalledWith("/api/v1/moderation", { businessId: 7, userId: 1, status: "banned", reason: "Inasistencias" });
        expect(modal()).toBeNull();
        expect(screen.getByText("Inasistencias")).toBeTruthy();
    });
    it("unblocks from the blocked filter and moves focus to the panel title", async () => {
        await userEvent.click(screen.getByRole("button", { name: /^Bloqueados/ }));
        vi.mocked(apiPost).mockResolvedValueOnce(ok({ moderation: { reason: null } }));
        await userEvent.click(screen.getByRole("button", { name: "Desbloquear cliente: Beto Mora" }));
        expect(await accept("¡Cliente desbloqueado correctamente!")).toContain("Beto Mora puede volver a reservar.");
        expect(screen.getByText("No tienes clientes bloqueados.")).toBeTruthy();
        expect(apiPost).toHaveBeenCalledExactlyOnceWith("/api/v1/moderation", { businessId: 7, userId: 2, status: "active" });
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Clientes de QA" })));
    });
});
