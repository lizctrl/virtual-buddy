// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import BusinessModeration from "@/app/components/dashboard/BusinessModeration";
import { apiGet, apiPost } from "@/app/lib/api/client";

vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn() }));
const ok = <T,>(data: T) => ({ ok: true as const, data, message: "" });
const clients = [
    { id: 1, name: "Ana", last_name: "Pérez", email: "ana@qa.test", block: null },
    { id: 2, name: "Beto", last_name: "Mora", email: "beto@qa.test", block: { reason: "Faltó tres veces" } }
];
beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
});
beforeEach(async () => {
    vi.clearAllMocks();
    vi.mocked(apiGet).mockResolvedValue(ok({ clients }));
    render(createElement(BusinessModeration, { businessId: 7, businessName: "QA" }));
    await screen.findByText("Ana Pérez");
});
afterEach(cleanup);

describe("clients panel", () => {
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
        const dialog = screen.getByRole("alertdialog", { name: "¿Bloquear a este cliente?" });
        const confirm = within(dialog).getByRole("button", { name: "Bloquear" });
        await userEvent.click(confirm);
        expect((await within(dialog).findByRole("alert")).textContent).toContain("Escribe un motivo");
        expect(apiPost).not.toHaveBeenCalled();
        const reason = within(dialog).getByLabelText("Motivo del bloqueo") as HTMLTextAreaElement;
        await userEvent.type(reason, " Inasistencias ");
        vi.mocked(apiPost).mockResolvedValueOnce({ ok: false, data: null, code: null, status: 503, message: "Sin conexión" });
        await userEvent.click(confirm);
        expect((await within(dialog).findByRole("alert")).textContent).toBe("Sin conexión");
        expect(reason.value).toBe(" Inasistencias ");
        vi.mocked(apiPost).mockResolvedValueOnce(ok({ moderation: { reason: "Inasistencias" } }));
        await userEvent.click(confirm);
        await screen.findByRole("button", { name: "Desbloquear cliente: Ana Pérez" });
        expect(apiPost).toHaveBeenLastCalledWith("/api/v1/moderation", { businessId: 7, userId: 1, status: "banned", reason: "Inasistencias" });
        expect(screen.queryByRole("alertdialog")).toBeNull();
        expect(screen.getByText("Inasistencias")).toBeTruthy();
    });
    it("unblocks from the blocked filter and moves focus to the panel title", async () => {
        await userEvent.click(screen.getByRole("button", { name: /^Bloqueados/ }));
        vi.mocked(apiPost).mockResolvedValueOnce(ok({ moderation: { reason: null } }));
        await userEvent.click(screen.getByRole("button", { name: "Desbloquear cliente: Beto Mora" }));
        expect(await screen.findByText("Beto Mora puede volver a reservar.")).toBeTruthy();
        expect(screen.getByText("No tienes clientes bloqueados.")).toBeTruthy();
        expect(apiPost).toHaveBeenCalledExactlyOnceWith("/api/v1/moderation", { businessId: 7, userId: 2, status: "active" });
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Clientes de QA" })));
    });
});
