import { describe, expect, it } from "vitest";
import { catalogDurationError, catalogNameError, serviceFormFields } from "@/app/components/dashboard/catalog-form";

describe("catalog and service form contract", () => {
    it("accepts names at the current boundary and rejects blank or oversized drafts", () => {
        for (const kind of ["catálogo", "servicio"] as const) {
            expect(catalogNameError("   ", kind)).toContain(kind);
            expect(catalogNameError("a".repeat(100), kind)).toBe("");
            expect(catalogNameError("a".repeat(101), kind)).not.toBe("");
        }
    });
    it("rejects missing, fractional, nonfinite and out-of-range duration values", () => {
        for (const value of ["", " ", "0", "-1", "1.5", "481", "Infinity", "30oops"])
            expect(catalogDurationError(value)).not.toBe("");
        for (const value of ["1", "30", "480"]) expect(catalogDurationError(value)).toBe("");
    });
    it("normalizes the existing payload and drops unrelated form fields", () => {
        const form = new FormData();
        form.set("name", "  Corte QA  "); form.set("catalogId", "8"); form.set("durationMinutes", "45"); form.set("ownerId", "999");
        expect(serviceFormFields(form, [8])).toEqual({ errors: { name: "", catalogId: "", durationMinutes: "" }, data: { name: "Corte QA", catalogId: 8, durationMinutes: 45 } });
        expect(form.get("name")).toBe("  Corte QA  ");
    });
    it("rejects a missing or foreign catalog while reporting all invalid fields", () => {
        for (const value of ["", "0", "7", "8oops", "1.5"]) {
            const form = new FormData(); form.set("catalogId", value);
            const { errors } = serviceFormFields(form, [8]);
            expect(errors.catalogId).not.toBe("");
            expect(errors.name).not.toBe("");
            expect(errors.durationMinutes).not.toBe("");
        }
    });
});
