import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import AppointmentCalendar from "@/app/components/dashboard/AppointmentCalendar";
import NotificationsPage from "@/app/(app)/notifications/page";
import BusinessModeration from "@/app/components/dashboard/BusinessModeration";
import BusinessLocation from "@/app/components/dashboard/BusinessLocation";
import { apiGet } from "@/app/lib/api/client";

afterEach(() => vi.unstubAllGlobals());

describe("VB-23 client recovery states", () => {
    it("does not expose moderation actions or a false empty result before an authorized read", () => {
        const html = renderToStaticMarkup(createElement(BusinessModeration, { businessId: 1, businessName: "QA" }));
        expect(html).toContain('aria-busy="true"');
        expect(html).toContain("Cargando clientes…");
        expect(html).toContain('role="status"');
        expect(html).not.toContain("Los clientes aparecerán");
        expect(html).not.toContain("Confirmar bloqueo");
        expect(html).not.toContain("Desbloquear");
        expect(html).not.toContain("Motivo interno");
    });
    it("renders a ready location form without a premature save confirmation", () => {
        const html = renderToStaticMarkup(createElement(BusinessLocation, { businessId: 1, cantonCode: null, onSave() {} }));
        expect(html).toContain('aria-busy="false"');
        expect(html).toContain('type="submit"');
        expect(html).toContain("Guardar ubicación");
        expect(html).not.toContain("Ubicación guardada.");
        expect(html).not.toContain('role="alert"');
    });
    it("does not render an empty interactive agenda before its authorized read succeeds", () => {
        const html = renderToStaticMarkup(createElement(AppointmentCalendar, { mode: "personal" }));
        expect(html).toContain("Cargando agenda…");
        expect(html).toContain('role="status"');
        expect(html).not.toContain("No hay citas");
        expect(html).not.toContain("Calendario mensual");
        expect(html).not.toContain("Horario del día");
    });
    it("does not present a zero-notification result while loading", () => {
        const html = renderToStaticMarkup(createElement(NotificationsPage));
        expect(html).toContain("Cargando notificaciones…");
        expect(html).not.toContain("Todavía no tienes avisos");
        expect(html).not.toContain("0 avisos");
    });
    it.each([401, 429, 503])("preserves HTTP %i as a failure instead of an empty success", async status => {
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
            code: "ERROR", message: "Error sintético de recuperación", data: null
        }), { status })));
        const result = await apiGet("/api/v1/notification");
        expect(result.ok).toBe(false);
        if (!result.ok) {
            expect(result.status).toBe(status);
            expect(result.message).toBe(status === 401 ? "Inicia sesión para continuar." : status === 429
                ? "Has realizado demasiadas solicitudes. Espera un momento antes de volver a intentarlo."
                : "El servicio no está disponible temporalmente. Inténtalo de nuevo más tarde.");
            expect(result.data).toBeNull();
        }
    });
    it("recovers on a new request after a network failure", async () => {
        vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new TypeError("offline"))
            .mockResolvedValueOnce(new Response(JSON.stringify({ code: "SUCCESS", data: { notifications: [] } }))));
        expect((await apiGet("/api/v1/notification")).ok).toBe(false);
        const recovered = await apiGet<{ notifications: unknown[] }>("/api/v1/notification");
        expect(recovered.ok).toBe(true);
        if (recovered.ok) expect(recovered.data.notifications).toEqual([]);
    });
});
