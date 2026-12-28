import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import AvailabilityPlanner from "@/app/components/dashboard/AvailabilityPlanner";
import CatalogsServices from "@/app/components/dashboard/CatalogsServices";

describe("VB-23 owner read states", () => {
    it("announces loading without a misleading retry or empty result", () => {
        const html = renderToStaticMarkup(createElement(RequestFeedback, { loading: "Cargando resumen…", onRetry() {} }));
        expect(html).toContain('role="status"');
        expect(html).toContain("Cargando resumen…");
        expect(html).not.toContain("Reintentar");
        expect(html).not.toContain("role=\"alert\"");
    });
    it("exposes an error with a focus target and a non-submit retry", () => {
        const html = renderToStaticMarkup(createElement(RequestFeedback, {
            loading: "Cargando…", error: "No se pudo cargar la disponibilidad.", onRetry() {}
        }));
        expect(html).toContain('role="alert"');
        expect(html).toContain('tabindex="-1"');
        expect(html).toContain('type="button"');
        expect(html).toContain("Reintentar");
        expect(html).not.toContain('role="status"');
    });
    it("does not offer an ineffective retry for a configuration error", () => {
        const html = renderToStaticMarkup(createElement(RequestFeedback, {
            loading: "Cargando…", error: "Selecciona otro negocio o contacta con soporte."
        }));
        expect(html).toContain('role="alert"');
        expect(html).toContain("Selecciona otro negocio");
        expect(html).not.toContain("Reintentar");
        expect(html).not.toContain("<button");
    });
    it("does not report an empty schedule while the first month is loading", () => {
        const html = renderToStaticMarkup(createElement(AvailabilityPlanner, { businessId: 22 }));
        expect(html).toContain("Cargando disponibilidad…");
        expect(html).not.toContain("Sin horarios configurados para este día.");
        expect(html).toContain('aria-busy="true"');
        expect(html).toMatch(/<button[^>]*disabled=""[^>]*>(?:<svg.*?<\/svg>)?Agregar fechas/);
    });
    it("does not offer a false first-catalog onboarding during loading", () => {
        const html = renderToStaticMarkup(createElement(CatalogsServices, { businessId: 22 }));
        expect(html).toContain("Cargando catálogos…");
        expect(html).not.toContain("Crea tu primer catálogo");
        expect(html).not.toContain("0 servicios");
    });
});
