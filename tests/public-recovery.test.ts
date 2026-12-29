import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import BusinessDetailPage from "@/app/(app)/businesses/[id]/page";
import ServiceDetailPage from "@/app/(app)/services/[id]/page";
import BookingAvailabilityFeedback from "@/app/components/calendar/BookingAvailabilityFeedback";

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "22" }), useRouter: () => ({ push: vi.fn() }) }));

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

describe("VB-94 availability recovery", () => {
    it.each([400, 401, 403, 404, 422])("does not offer a retry or booking for a non-transient HTTP %i", status => {
        const html = renderToStaticMarkup(createElement(BookingAvailabilityFeedback, {
            error: { status, message: "No disponible." }, onRetry() {}
        }));
        expect(html).toContain('role="alert"');
        expect(html).toContain("Puedes volver a Explorar");
        expect(html).not.toContain("Reintentar");
        expect(html).not.toContain("Confirmar cita");
        expect(html).not.toContain("No hay horarios disponibles");
        if (status === 404) expect(html).toContain("Este servicio no está disponible");
    });
    it.each([0, 408, 429, 500, 503])("offers a manual read retry for temporary failure %i", status => {
        const html = renderToStaticMarkup(createElement(BookingAvailabilityFeedback, {
            error: { status, message: "Inténtalo más tarde." }, onRetry() {}
        }));
        expect(html).toContain("Reintentar");
        expect(html).toContain('type="button"');
        expect(html).not.toContain("Este servicio no está disponible");
        expect(html).not.toContain("Confirmar cita");
    });
});
