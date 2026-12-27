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
        { id: 2, name: "Bienestar", services: [{ id: 13, name: "Masaje", durationMinutes: 90 }] }] };
beforeEach(() => { vi.mocked(apiGet).mockResolvedValue({ ok: true, data: { business }, message: "Correcto" }); });
afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe("public business selection", () => {
    it("routes one selected service through its real public booking URL and keeps duration coherent", async () => {
        render(createElement(BusinessDetailPage));
        const summary = await screen.findByRole("complementary", { name: "Tu reserva" });
        expect(within(summary).getByRole("link", { name: "Ver horarios de Manicura" }).getAttribute("href")).toBe("/services/11");
        await userEvent.click(screen.getByRole("radio", { name: /Pedicura/ }));
        expect(within(summary).getByText("60 minutos · Cuidado")).toBeTruthy();
        expect(within(summary).getByRole("link", { name: "Ver horarios de Pedicura" }).getAttribute("href")).toBe("/services/12");
        expect(screen.getAllByRole("link", { name: /Ver horarios de/ })).toHaveLength(1);
    });
    it("filters categories and updates an excluded selection without inventing slots or posting bookings", async () => {
        render(createElement(BusinessDetailPage));
        await screen.findByRole("heading", { name: "Estudio Aurora" });
        await userEvent.click(screen.getByRole("button", { name: "Bienestar" }));
        expect(screen.queryByRole("radio", { name: /Manicura/ })).toBeNull();
        expect((screen.getByRole("radio", { name: /Masaje/ }) as HTMLInputElement).checked).toBe(true);
        expect(screen.getByRole("link", { name: "Ver horarios de Masaje" }).getAttribute("href")).toBe("/services/13");
        await userEvent.click(screen.getByRole("button", { name: "Todos" }));
        expect(screen.getAllByRole("radio")).toHaveLength(3);
        expect((screen.getByRole("radio", { name: /Masaje/ }) as HTMLInputElement).checked).toBe(true);
        expect(apiGet).toHaveBeenCalledTimes(1);
    });
    it("does not offer a booking for unpublished booking capability", async () => {
        vi.mocked(apiGet).mockResolvedValue({ ok: true, data: { business: { ...business, acceptsBookings: false } }, message: "Correcto" });
        render(createElement(BusinessDetailPage));
        await screen.findByText("Este emprendimiento todavía no ofrece reservas en línea.");
        expect(screen.queryByRole("complementary", { name: "Tu reserva" })).toBeNull();
        for (const radio of screen.getAllByRole("radio")) expect((radio as HTMLInputElement).disabled).toBe(true);
        expect(screen.queryByRole("link", { name: /Ver horarios de/ })).toBeNull();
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
