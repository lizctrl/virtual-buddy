import { afterEach, describe, expect, it, vi } from "vitest";
import { rememberBusinessSelection, restoreBusinessSelection } from "@/app/lib/business-selection";
import { businessCreateFields } from "@/app/components/dashboard/business-create-form";
import { filterOwnedBusinesses, loadOwnedBusinesses, type OwnedBusiness } from "@/app/lib/owned-businesses";

afterEach(() => vi.unstubAllGlobals());

function storageFixture() {
    const values = new Map<string, string>();
    vi.stubGlobal("window", { sessionStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value)
    } });
    return values;
}

describe("VB-30 business selection", () => {
    it("restores the chosen business after returning to the panel, scoped to the account", () => {
        storageFixture();
        rememberBusinessSelection(1, 20);
        expect(restoreBusinessSelection(1, [10, 20])).toBe(20);
        expect(restoreBusinessSelection(2, [30, 40])).toBe(30);
        rememberBusinessSelection(2, 40);
        expect(restoreBusinessSelection(2, [30, 40])).toBe(40);
        expect(restoreBusinessSelection(1, [10, 20])).toBe(20);
    });
    it("never accepts a stored id outside the active server list", () => {
        const values = storageFixture();
        for (const value of ["999", "-1", "20oops", "https://example.test", "0", "9007199254740993"]) {
            values.set("virtual-buddy:business:1", value);
            expect(restoreBusinessSelection(1, [10, 20])).toBe(10);
        }
        expect(restoreBusinessSelection(1, [])).toBeNull();
    });
    it("keeps a valid current selection and recovers when it is removed", () => {
        storageFixture();
        rememberBusinessSelection(1, 20);
        expect(restoreBusinessSelection(1, [10, 20], 10)).toBe(10);
        expect(restoreBusinessSelection(1, [20], 10)).toBe(20);
    });
    it("works when browser storage is blocked or unavailable", () => {
        vi.stubGlobal("window", { get sessionStorage() { throw new Error("Blocked"); } });
        expect(() => rememberBusinessSelection(1, 20)).not.toThrow();
        expect(restoreBusinessSelection(1, [10, 20])).toBe(10);
        expect(restoreBusinessSelection(1, [10, 20], 20)).toBe(20);
        vi.stubGlobal("window", undefined);
        expect(restoreBusinessSelection(1, [])).toBeNull();
    });
});

describe("VB-30 complete business directory for the owner", () => {
    const business = (id: number): OwnedBusiness => ({ id, name: `Negocio ${id}`, description: "QA", cantonCode: null, ownerId: 7, state: true });
    it("matches combined words across name and description, ignoring accents and case", () => {
        const rows = [{ ...business(1), name: "Estética San José", description: "Cortes y barba" }, { ...business(2), name: "San José", description: "Masajes" }];
        expect(filterOwnedBusinesses(rows, " JOSE   ESTETICA barba ").map(row => row.id)).toEqual([1]);
        expect(filterOwnedBusinesses(rows, "san jose").map(row => row.id)).toEqual([1, 2]);
        expect(filterOwnedBusinesses(rows, "no existe")).toEqual([]);
        expect(filterOwnedBusinesses(rows, "   ")).toEqual(rows);
    });
    it("does not mutate, reorder, drop duplicate names or search private ids/owners", () => {
        const rows = [business(2), { ...business(1), name: "Negocio 2" }];
        const before = structuredClone(rows);
        expect(filterOwnedBusinesses(rows, "Negocio 2").map(row => row.id)).toEqual([2, 1]);
        expect(filterOwnedBusinesses(rows, "7")).toEqual([]);
        expect(rows).toEqual(before);
    });
    const response = (businesses: OwnedBusiness[], hasNextPage: boolean) => new Response(JSON.stringify({
        code: "SUCCESS", message: "Correcto", data: { businesses, pagination: { hasNextPage } }
    }), { status: 200 });
    it("loads all pages with a stable order and restores a business after the first hundred", async () => {
        storageFixture();
        rememberBusinessSelection(7, 101);
        const fetch = vi.fn().mockResolvedValueOnce(response(Array.from({ length: 100 }, (_, i) => business(i + 1)), true))
            .mockResolvedValueOnce(response([business(101)], false));
        vi.stubGlobal("fetch", fetch);
        const result = await loadOwnedBusinesses(7);
        expect(result?.ok).toBe(true);
        if (!result?.ok) throw Error("Expected a complete list");
        expect(result.data).toHaveLength(101);
        expect(restoreBusinessSelection(7, result.data.map(row => row.id))).toBe(101);
        expect(fetch).toHaveBeenCalledTimes(2);
        for (const [index, [url]] of fetch.mock.calls.entries()) {
            const query = new URL(String(url), "http://localhost").searchParams;
            expect(query.get("ownerId")).toBe("7");
            expect(query.get("state")).toBe("true");
            expect(query.get("limit")).toBe("100");
            expect(query.get("page")).toBe(String(index + 1));
            expect(query.get("sortBy")).toBe("id");
            expect(query.get("sortOrder")).toBe("asc");
            expect(query.has("owner")).toBe(false);
        }
    });
    it("propagates a failed later page instead of publishing a partial list or changing storage", async () => {
        const values = storageFixture();
        rememberBusinessSelection(7, 101);
        vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(response([business(1)], true))
            .mockResolvedValueOnce(new Response(JSON.stringify({ code: "ERROR", message: "Servicio temporalmente no disponible", data: null }), { status: 503 })));
        const result = await loadOwnedBusinesses(7);
        expect(result).toMatchObject({ ok: false, status: 503, data: null });
        expect(values.get("virtual-buddy:business:7")).toBe("101");
    });
    it("returns an authorized empty list and does not request another page", async () => {
        const fetch = vi.fn().mockResolvedValue(response([], false));
        vi.stubGlobal("fetch", fetch);
        expect(await loadOwnedBusinesses(7)).toMatchObject({ ok: true, data: [] });
        expect(fetch).toHaveBeenCalledTimes(1);
    });
    it("stops pagination when the calling panel is no longer current", async () => {
        let active = true;
        const fetch = vi.fn().mockImplementation(async () => {
            active = false;
            return response([business(1)], true);
        });
        vi.stubGlobal("fetch", fetch);
        expect(await loadOwnedBusinesses(7, () => active)).toBeNull();
        expect(fetch).toHaveBeenCalledTimes(1);
        fetch.mockClear();
        expect(await loadOwnedBusinesses(7, () => false)).toBeNull();
        expect(fetch).not.toHaveBeenCalled();
    });
    it("deduplicates repeated rows without issuing any writes", async () => {
        const fetch = vi.fn().mockResolvedValueOnce(response([business(1)], true))
            .mockResolvedValueOnce(response([business(1), business(2)], false));
        vi.stubGlobal("fetch", fetch);
        const result = await loadOwnedBusinesses(7);
        expect(result?.ok && result.data.map(row => row.id)).toEqual([1, 2]);
        for (const [, options] of fetch.mock.calls) expect(options?.method ?? "GET").toBe("GET");
    });
});


describe("VB-30 new business form", () => {
    it("rejects whitespace-only public fields before sending a request", () => {
        expect(businessCreateFields(" ", "\t\n", null).errors).toEqual({
            name: "Escribe el nombre del negocio.", description: "Escribe una descripción del negocio."
        });
    });
    it("matches the public field limits and trims the submitted values", () => {
        expect(businessCreateFields("a".repeat(101), "b".repeat(1001), null).errors).toHaveProperty("name");
        expect(businessCreateFields("a", "b".repeat(1001), null).errors).toHaveProperty("description");
        expect(businessCreateFields("a".repeat(100), "b".repeat(1000), "").errors).toEqual({});
        expect(businessCreateFields("  Estudio  ", "  Descripción pública  ", "101")).toEqual({
            errors: {}, data: { name: "Estudio", description: "Descripción pública", cantonCode: 101 }
        });
    });
    it("accepts no location but rejects unknown and malformed cantons", () => {
        expect(businessCreateFields("A", "B", null).data.cantonCode).toBeNull();
        for (const canton of ["0", "99999", "101.5", "101oops", "NaN"])
            expect(businessCreateFields("A", "B", canton).errors.cantonCode).toBeTruthy();
    });
});
