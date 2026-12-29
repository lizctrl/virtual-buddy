// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import Dashboard from "@/app/(app)/dashboard/page";
import { apiGet, apiPost } from "@/app/lib/api/client";

vi.mock("@/app/components/dashboard/OwnerHome", () => ({ default: () => null }));
vi.mock("@/app/components/dashboard/home/BusinessDashboard", () => ({ default: () => null }));

// Preserve the actual dashboard and child editors. Only transport is simulated.
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn(), apiPut: vi.fn(), apiDelete: vi.fn() }));
const pagination = { page: 1, limit: 100, totalPages: 1, totalItems: 0, itemsOnPage: 0, hasPreviousPage: false, hasNextPage: false };
beforeAll(() => {
    window.scrollTo = vi.fn();
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
});
beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    vi.mocked(apiGet).mockImplementation(async url => {
        if (url === "/api/v1/commerce") return { ok: true, data: { capabilities: { owner: true, superAdmin: false, authorizedBusinessIds: [7, 8] }, requests: [] }, message: "" };
        if (url === "/api/v1/auth/me") return { ok: true, data: { id: 1, name: "Owner QA", email: "owner@virtualbuddy.test" }, message: "" };
        if (url.startsWith("/api/v1/business?")) return { ok: true, data: { businesses: [{ id: 7, name: "Estudio QA", description: "Negocio QA", ownerId: 1 }], pagination }, message: "" };
        if (url.startsWith("/api/v1/appointment?")) return { ok: true, data: { appointments: [], pagination }, message: "" };
        if (url.startsWith("/api/v1/business-schedule?")) return { ok: true, data: { entries: [], venues: [], weekly: [], dated: [], blocks: [] }, message: "" };
        if (url.startsWith("/api/v1/catalog?")) return { ok: true, data: { catalogs: [{ id: 2, name: "Consultas", services: [{ id: 10, name: "Consulta QA", catalogId: 2, durationMinutes: 30, state: true }] }], pagination }, message: "" };
        throw Error(`Unexpected QA request: ${url}`);
    });
});
afterEach(cleanup);

it("VB-30 returns from a new business without remounting or reloading the selected panel", async () => {
    render(createElement(Dashboard));
    await screen.findByRole("heading", { name: /Estudio QA$/, level: 1 });
    expect(screen.queryByRole("button", { name: "Solicitar otro negocio" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Mi negocio" }));
    const input = await screen.findByRole("textbox", { name: /WhatsApp/ });
    fireEvent.change(input, { target: { value: "8888" } });
    const requests = vi.mocked(apiGet).mock.calls.filter(([url]) => url !== "/api/v1/commerce").length;
    await userEvent.click(screen.getByRole("button", { name: "Solicitar otro negocio" }));
    expect(screen.getByRole("heading", { name: "Solicita activar tu negocio" })).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: /WhatsApp/ })).toBeNull();
    await userEvent.type(screen.getByLabelText("Nombre del negocio"), "Otro negocio QA");
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    await userEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Descartar y salir" }));
    expect(screen.getByRole("textbox", { name: /WhatsApp/ })).toBe(input);
    expect((input as HTMLInputElement).value).toBe("8888");
    expect(screen.getByRole("button", { name: "Mi negocio" }).getAttribute("aria-pressed")).toBe("true");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Solicitar otro negocio" })));
    expect(vi.mocked(apiGet).mock.calls.filter(([url]) => url !== "/api/v1/commerce")).toHaveLength(requests);
    expect(apiPost).not.toHaveBeenCalled();
});
