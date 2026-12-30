import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiGet } from "@/app/lib/api/client";
import { filterDirectory, loadDirectory } from "@/app/lib/directory";
import type { PublicBusiness } from "@/app/lib/public-business";

vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn() }));
const get = vi.mocked(apiGet);
const businesses: PublicBusiness[] = [
    { id: 1, name: "Salón Aurora", description: "Belleza y bienestar", acceptsBookings: true,
        location: { provinceCode: 1, province: "San José", cantonCode: 101, canton: "San José" },
        catalogs: [{ id: 10, name: "Estética", services: [{ id: 100, name: "Corte clásico", durationMinutes: 30, priceAmount: null, currency: null }, { id: 101, name: "Masaje", durationMinutes: 60, priceAmount: null, currency: null }] }] },
    { id: 2, name: "Taller Aurora", description: "Atención presencial", acceptsBookings: true,
        location: { provinceCode: 1, province: "San José", cantonCode: 102, canton: "Escazú" },
        catalogs: [{ id: 20, name: "Talleres", services: [{ id: 200, name: "Cerámica", durationMinutes: 90, priceAmount: null, currency: null }] }] },
    { id: 3, name: "Sin servicios", description: "Perfil público", acceptsBookings: false, location: null, catalogs: [] }
];
beforeEach(() => get.mockReset());

describe("public directory discovery", () => {
    it("finds accented service and catalog names without requiring accents or case", () => {
        expect(filterDirectory(businesses, "  CORTE clasico ").businesses.map(b => b.id)).toEqual([1]);
        expect(filterDirectory(businesses, "estetica").services.map(s => s.id)).toEqual([100, 101]);
    });
    it("combines province, canton and all search terms for both views", () => {
        const result = filterDirectory(businesses, "aurora ceramica", 1, 102);
        expect(result.businesses.map(b => b.id)).toEqual([2]);
        expect(result.services.map(s => [s.id, s.business.id, s.catalogName])).toEqual([[200, 2, "Talleres"]]);
        expect(filterDirectory(businesses, "aurora", 2).businesses).toEqual([]);
    });
    it("does not retain a result from another canton or an unmatched search", () => {
        expect(filterDirectory(businesses, "corte", 1, 102)).toEqual({ businesses: [], services: [] });
        expect(filterDirectory(businesses, "inexistente")).toEqual({ businesses: [], services: [] });
    });
    it("keeps public profiles without bookings out of the service view and preserves input", () => {
        const snapshot = JSON.stringify(businesses);
        const result = filterDirectory(businesses, "");
        expect(result.businesses).toHaveLength(3);
        expect(result.services).toHaveLength(3);
        expect(filterDirectory(businesses, "", 1).businesses).toHaveLength(2);
        expect(JSON.stringify(businesses)).toBe(snapshot);
    });
    it("loads all API pages before filtering, including results beyond the first page", async () => {
        get.mockResolvedValueOnce({ ok: true, message: "", data: { businesses: [businesses[0]], hasNextPage: true } });
        get.mockResolvedValueOnce({ ok: true, message: "", data: { businesses: [businesses[1]], hasNextPage: false } });
        const result = await loadDirectory();
        expect(result.ok && filterDirectory(result.data, "escazu").services[0].business.id).toBe(2);
        expect(get.mock.calls.map(([url]) => url)).toEqual(["/api/v1/directory?limit=100&page=1", "/api/v1/directory?limit=100&page=2"]);
    });
    it("does not publish a partial directory if a later API page fails", async () => {
        const error = { ok: false as const, data: null, message: "Servicio temporalmente no disponible", code: null, status: 503 };
        get.mockResolvedValueOnce({ ok: true, message: "", data: { businesses: [businesses[0]], hasNextPage: true } }).mockResolvedValueOnce(error);
        expect(await loadDirectory()).toBe(error);
    });
    it("keeps successful empty results distinct from network failures", async () => {
        get.mockResolvedValueOnce({ ok: true, message: "", data: { businesses: [], hasNextPage: false } });
        expect(await loadDirectory()).toEqual({ ok: true, data: [] });
        get.mockResolvedValueOnce({ ok: false, data: null, message: "Sin conexión", code: null, status: 0 });
        expect((await loadDirectory()).ok).toBe(false);
    });
});
