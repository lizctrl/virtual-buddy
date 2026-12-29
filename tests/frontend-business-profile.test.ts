// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BusinessDetailPage from "@/app/(app)/businesses/[id]/page";
import PublicShare from "@/app/components/directory/PublicShare";
import { apiGet } from "@/app/lib/api/client";
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "7" }) }));
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn() }));
const business = { id: 7, name: "Estudio Aurora", description: "Bienestar y cuidado personal", location: { canton: "Central", province: "San José" }, acceptsBookings: true,
    catalogs: [{ id: 1, name: "Cuidado", services: [{ id: 11, name: "Manicura", durationMinutes: 45 }, { id: 12, name: "Pedicura", durationMinutes: 60 }] },
        { id: 2, name: "Bienestar", services: [{ id: 13, name: "Masaje", durationMinutes: 90, priceAmount: "18000", currency: "CRC" }] }] };
beforeEach(() => { vi.mocked(apiGet).mockResolvedValue({ ok: true, data: { business }, message: "Correcto" }); });
afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe("public business selection", () => {
    it("opens the real booking page of each service in one step, grouped by category", async () => {
        render(createElement(BusinessDetailPage));
        const care = await screen.findByRole("region", { name: "Cuidado" });
        expect(within(care).getAllByRole("link").map(link => link.getAttribute("href"))).toEqual(["/services/11", "/services/12"]);
        const pedicure = within(care).getByRole("link", { name: /Pedicura.*60 min.*Reservar/ });
        expect(pedicure.getAttribute("href")).toBe("/services/12");
        expect(within(screen.getByRole("region", { name: "Bienestar" })).getByRole("link", { name: /Masaje/ }).getAttribute("href")).toBe("/services/13");
        expect(screen.queryByRole("radio")).toBeNull();
    });
    it("filters categories without another request", async () => {
        render(createElement(BusinessDetailPage));
        await screen.findByRole("heading", { name: "Estudio Aurora" });
        await userEvent.click(screen.getByRole("button", { name: /^Bienestar/ }));
        expect(screen.getByRole("button", { name: /^Bienestar/ }).getAttribute("aria-pressed")).toBe("true");
        expect(screen.queryByRole("link", { name: /Manicura/ })).toBeNull();
        expect(screen.getByRole("link", { name: /Masaje/ })).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: /^Todos/ }));
        expect(screen.getAllByRole("link", { name: /Reservar/ })).toHaveLength(3);
        expect(apiGet).toHaveBeenCalledTimes(1);
    });
    it("shows a price only when the service has one, and no search for a short list", async () => {
        render(createElement(BusinessDetailPage));
        expect((await screen.findByRole("link", { name: /Masaje/ })).textContent).toMatch(/₡18.000/);
        expect(screen.getByRole("link", { name: /Manicura/ }).textContent).toBe("Manicura45 minReservar");
        expect(screen.queryByRole("searchbox")).toBeNull();
        expect(screen.queryByRole("link", { name: /Explorar/ })).toBeNull();
    });
    it("searches a longer list without accents and recovers from no results", async () => {
        const more = ["Depilación", "Maquillaje", "Peinado"].map((name, index) => ({ id: 20 + index, name, durationMinutes: 30, priceAmount: null, currency: null }));
        vi.mocked(apiGet).mockResolvedValue({ ok: true, data: { business: { ...business, catalogs: [...business.catalogs, { id: 3, name: "Belleza", services: more }] } }, message: "Correcto" });
        render(createElement(BusinessDetailPage));
        const search = await screen.findByRole("searchbox", { name: "Buscar un servicio" });
        await userEvent.type(search, "depilacion");
        expect(screen.getAllByRole("link", { name: /Reservar/ }).map(link => link.getAttribute("href"))).toEqual(["/services/20"]);
        expect(screen.getByText("1 servicio encontrado")).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: /^Bienestar/ }));
        expect(screen.getByText("No encontramos ese servicio.")).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Ver todos los servicios" }));
        expect(screen.getAllByRole("link", { name: /Reservar/ })).toHaveLength(6);
        expect(document.activeElement).toBe(search);
        expect(apiGet).toHaveBeenCalledTimes(1);
    });
    it("shows services without a booking link when the business takes none", async () => {
        vi.mocked(apiGet).mockResolvedValue({ ok: true, data: { business: { ...business, acceptsBookings: false } }, message: "Correcto" });
        render(createElement(BusinessDetailPage));
        await screen.findByText("Este emprendimiento todavía no ofrece reservas en línea.");
        expect(screen.getByText("Manicura")).toBeTruthy();
        expect(screen.queryByRole("link", { name: /Reservar/ })).toBeNull();
    });
    it("keeps sharing actions secondary and closes the disclosure with Escape", async () => {
        render(createElement(PublicShare, { kind: "business", id: 7, name: "Estudio Aurora" }));
        const region = screen.getByRole("region", { name: "Compartir Estudio Aurora" });
        const details = region.querySelector("details")!;
        const summary = details.querySelector("summary")!;
        expect(details.open).toBe(false);
        await userEvent.click(summary);
        expect(details.open).toBe(true);
        expect(within(region).getByRole("button", { name: "Copiar enlace" })).toBeTruthy();
        expect(within(region).getByRole("button", { name: "Código QR" })).toBeTruthy();
        await userEvent.keyboard("{Escape}");
        expect(details.open).toBe(false);
        expect(document.activeElement).toBe(summary);
    });
});
