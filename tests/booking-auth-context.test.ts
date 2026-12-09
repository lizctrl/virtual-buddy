import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import BookingReturnNotice from "@/app/components/auth/BookingReturnNotice";
import { authNavigation } from "@/app/lib/auth-navigation";

describe("booking context across authentication", () => {
    it("keeps the chosen service through repeated registration/login changes", () => {
        let navigation = authNavigation("/services/17", "business");
        for (let step = 0; step < 4; step++) {
            const query = new URLSearchParams(navigation.query);
            navigation = authNavigation(query.get("next"), query.get("intent"));
            expect(navigation.destination).toBe("/services/17");
            expect(navigation.intent).toBe("booking");
        }
    });
    it("offers a local return link on both screens without implying a held place", () => {
        for (const registration of [false, true]) {
            const navigation = authNavigation("/services/17", "business");
            const html = renderToStaticMarkup(createElement(BookingReturnNotice, { service: navigation.service, registration }));
            expect(html).toContain('href="/services/17"');
            expect(html).toContain("Los cupos se comprueban al reservar.");
            expect(html).toContain("Volver al servicio elegido");
            expect(html).not.toContain('href="/dashboard"');
        }
    });
    it("does not render a booking notice for unsafe or absent destinations", () => {
        for (const value of [null, "https://example.test/services/1", "//example.test", "/services/1?next=/dashboard", ["/services/1", "/services/2"]]) {
            const navigation = authNavigation(value, "business");
            expect(renderToStaticMarkup(createElement(BookingReturnNotice, { service: navigation.service }))).toBe("");
        }
        expect(authNavigation(null, "business").destination).toBe("/dashboard");
    });
});
