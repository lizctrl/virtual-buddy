// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ExplorePage from "@/app/(app)/explore/page";
import { apiGet } from "@/app/lib/api/client";
import { businessLocation, provinces } from "@/app/lib/costa-rica-locations";

vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn() }));
const business = (id: number, name: string, extra = {}) => ({ id, name, description: "Descripción larga", coverColor: "violeta", coverArt: null, tagline: null, location: null, acceptsBookings: true,
    catalogs: [{ id, name: "General", services: [{ id: id * 10, name: `Servicio ${id}`, durationMinutes: 30 }] }], ...extra });
const answer = (businesses: unknown[]) => ({ ok: true, data: { businesses, hasNextPage: false }, message: "" }) as never;
const canton = provinces[0].cantons[0];
beforeEach(() => {
    // The page keeps its place in the address; each case starts clean.
    window.history.replaceState(null, "", "/");
 vi.mocked(apiGet).mockResolvedValue(answer([business(1, "Aurora", { tagline: "Tu estilo", location: businessLocation(canton[0]) }), business(2, "Boreal")])); });
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("explore page", () => {
    it("counts both tabs, prefers the tagline and links to the real pages", async () => {
        render(createElement(ExplorePage));
        const aurora = await screen.findByRole("link", { name: /Aurora/ });
        expect(aurora.getAttribute("href")).toBe("/businesses/1");
        expect(aurora.textContent).toContain("Tu estilo");
        expect(aurora.textContent).not.toContain("Descripción larga");
        expect(screen.getByRole("link", { name: /Boreal/ }).textContent).toContain("Descripción larga");
        expect(screen.getByRole("button", { name: "Emprendimientos 2" }).getAttribute("aria-pressed")).toBe("true");
        await userEvent.click(screen.getByRole("button", { name: "Servicios 2" }));
        expect(screen.getByRole("link", { name: /Servicio 2.*Boreal.*30 min/ }).getAttribute("href")).toBe("/services/20");
    });
    it("offers cantons only after a province and clears every filter back to the search", async () => {
        render(createElement(ExplorePage));
        await screen.findByRole("link", { name: /Aurora/ });
        expect(screen.queryByLabelText("Cantón")).toBeNull();
        await userEvent.selectOptions(screen.getByLabelText("Provincia"), String(provinces[0].code));
        await userEvent.selectOptions(screen.getByLabelText("Cantón"), String(canton[0]));
        expect(screen.queryByRole("link", { name: /Boreal/ })).toBeNull();
        const search = screen.getByRole("searchbox");
        await userEvent.type(search, "zzz");
        expect(screen.getByText("No encontramos coincidencias.")).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
        expect(document.activeElement).toBe(search);
        expect(screen.queryByLabelText("Cantón")).toBeNull();
        expect(screen.getAllByRole("link")).toHaveLength(2);
    });
    it("shows more results in steps and moves focus to the first new one", async () => {
        vi.mocked(apiGet).mockResolvedValue(answer(Array.from({ length: 14 }, (_, i) => business(i + 1, `Negocio ${i + 1}`))));
        render(createElement(ExplorePage));
        await screen.findByText("Mostrando 12 de 14");
        await userEvent.click(screen.getByRole("button", { name: "Mostrar más" }));
        expect(screen.getAllByRole("link")).toHaveLength(14);
        expect(document.activeElement?.getAttribute("href")).toBe("/businesses/13");
    });
    it("reports a failed load and recovers with a retry", async () => {
        vi.mocked(apiGet).mockResolvedValueOnce({ ok: false, status: 503, message: "Sin conexión" } as never);
        render(createElement(ExplorePage));
        expect((await screen.findByRole("alert")).textContent).toContain("Sin conexión");
        await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
        await screen.findByRole("link", { name: /Aurora/ });
        expect(screen.queryByRole("alert")).toBeNull();
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("searchbox")));
    });
});
