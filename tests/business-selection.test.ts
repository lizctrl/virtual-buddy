import { afterEach, describe, expect, it, vi } from "vitest";
import { rememberBusinessSelection, restoreBusinessSelection } from "@/app/lib/business-selection";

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
