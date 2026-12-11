import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import BusinessDetailPage from "@/app/(app)/businesses/[id]/page";
import ServiceDetailPage from "@/app/(app)/services/[id]/page";

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "22" }) }));

describe("VB-23 public discovery and booking recovery", () => {
    it("announces business loading instead of a false empty or booking action", () => {
        const html = renderToStaticMarkup(createElement(BusinessDetailPage));
        expect(html).toContain('aria-busy="true"');
        expect(html).toContain('role="status"');
        expect(html).toContain("Cargando emprendimiento…");
        expect(html).not.toContain("todavía no tiene servicios");
        expect(html).not.toContain("Reintentar");
        expect(html).not.toContain("Ver horarios");
        expect(html).toContain('href="/explore"');
    });

    it("keeps slot loading separate from the no-availability result", () => {
        const html = renderToStaticMarkup(createElement(ServiceDetailPage));
        expect(html).toContain('role="status"');
        expect(html).toContain('tabindex="-1"');
        expect(html).toContain("Cargando horarios…");
        expect(html).not.toContain("No hay horarios disponibles");
        expect(html).not.toContain("Actualizar horarios");
        expect(html).not.toContain("Confirmar cita");
    });
});
