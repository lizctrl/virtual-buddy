import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import AppointmentCalendar from "@/app/components/dashboard/AppointmentCalendar";
import NotificationsPage from "@/app/(app)/notifications/page";
import NotificationCenter from "@/app/components/notifications/NotificationCenter";
import BusinessModeration from "@/app/components/dashboard/BusinessModeration";
import BusinessLocation from "@/app/components/dashboard/BusinessLocation";
import { profileFields } from "@/app/lib/profile-form";
import { apiGet } from "@/app/lib/api/client";
import { VenueEditor } from "@/app/components/dashboard/schedule-controls";
import { venueDraftError } from "@/app/components/dashboard/venue-form";

afterEach(() => vi.unstubAllGlobals());

describe("VB-23 client recovery states", () => {
    it("does not expose moderation actions or a false empty result before an authorized read", () => {
        const html = renderToStaticMarkup(createElement(BusinessModeration, { businessId: 1, businessName: "QA", ownerId: 1, onNew() {}, onOpen() {} }));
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
        const html = renderToStaticMarkup(createElement(NotificationCenter, { userId: 1, path: "/notifications" }, createElement(NotificationsPage)));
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

describe("VB-23 venue editing", () => {
    it("validates required names and the API text limits before submission", () => {
        const draft = { name: "Sede", address: "", information: "" };
        for (const name of ["", "   ", "x".repeat(101)]) expect(venueDraftError({ ...draft, name })?.field).toBe("name");
        expect(venueDraftError({ ...draft, address: "x".repeat(501) })?.field).toBe("address");
        expect(venueDraftError({ ...draft, information: "x".repeat(501) })?.field).toBe("information");
        expect(venueDraftError({ name: "x".repeat(100), address: "x".repeat(500), information: "x".repeat(500) })).toBeNull();
        expect(venueDraftError({ name: "  Sede  ", address: "  ", information: "" })).toBeNull();
    });
    it("renders an editor window without a nested form or accidental submit buttons", () => {
        const html = renderToStaticMarkup(createElement("form", null, createElement(VenueEditor, {
            endpoint: "/api/v1/business-schedule/venues?businessId=1", onSave() {}, onClose() {}
        })));
        expect((html.match(/<form/g) ?? [])).toHaveLength(1);
        expect((html.match(/<button type="button"/g) ?? [])).toHaveLength(2);
        expect(html).toContain('aria-busy="false"');
        expect(html).toContain("No pongas contraseñas ni enlaces privados.");
        expect(html).not.toContain('role="alert"');
        expect(html).not.toContain('aria-invalid="true"');
    });
    it("preserves an existing venue's draft and state when opening its editor", () => {
        const html = renderToStaticMarkup(createElement(VenueEditor, {
            endpoint: "/api/v1/business-schedule/venues?businessId=1",
            initial: { id: 5, name: "Sede QA", address: "Dirección QA", information: "Referencia QA", state: false },
            onSave() {}, onClose() {}
        }));
        expect(html).toContain('value="Sede QA"');
        expect(html).toContain('value="Dirección QA"');
        expect(html).toContain("Referencia QA");
        expect(html).toContain("Lugar activo");
        expect(html).not.toContain('checked=""');
    });
});


describe("VB-63 accessible profile validation", () => {
    const fields = (name: string, surname = "", phone = "") => {
        const form = new FormData();
        form.set("name", name); form.set("last_name", surname); form.set("phone", phone);
        form.set("email", "private@example.test"); form.set("ownerId", "999");
        return profileFields(form);
    };
    it("rejects whitespace-only names and identifies the invalid field", () => {
        expect(fields(" ").errors).toEqual({ name: "Escribe tu nombre." });
    });
    it("normalizes editable identity fields without copying credentials or owner ids", () => {
        expect(fields("  Ana  ", "  QA  ", "  +506 88293745  ")).toEqual({
            errors: {}, data: { name: "Ana", last_name: "QA", phone: "+506 88293745" }
        });
    });
    it("keeps surname/phone optional and enforces existing editor limits", () => {
        expect(fields("a".repeat(100), "b".repeat(100), "1".repeat(50)).errors).toEqual({});
        expect(fields("a".repeat(101), "b".repeat(101), "1".repeat(51)).errors).toEqual({
            name: "El nombre admite hasta 100 caracteres.", last_name: "Los apellidos admiten hasta 100 caracteres.", phone: "El teléfono admite hasta 50 caracteres."
        });
        expect(fields("Ana").data).toEqual({ name: "Ana", last_name: "", phone: "" });
    });
});
