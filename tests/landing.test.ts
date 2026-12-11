import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";
import { authNavigation } from "@/app/lib/auth-navigation";

describe("VB-68 landing journeys", () => {
    it("keeps the booking journey public and the business auth journey intentional", () => {
        const html = renderToStaticMarkup(createElement(Home));
        const links = [...html.matchAll(/href="([^"]+)"/g)].map(match => match[1].replaceAll("&amp;", "&"));
        expect(links).toContain("/explore");
        expect(links).toContain("/help");
        for (const path of ["/register", "/login"]) {
            const link = links.find(href => href.startsWith(`${path}?`));
            expect(link).toBeDefined();
            const query = new URL(link!, "https://example.test").searchParams;
            expect(authNavigation(query.get("next"), query.get("intent")).destination).toBe("/dashboard");
        }
    });
    it("provides real destinations for every on-page journey and the skip link", () => {
        const html = renderToStaticMarkup(createElement(Home));
        const ids = [...html.matchAll(/id="([^"]+)"/g)].map(match => match[1]);
        const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map(match => match[1]);
        expect(anchors).toContain("home-content");
        expect(anchors).toContain("para-reservar");
        expect(anchors).toContain("para-negocios");
        for (const anchor of anchors) expect(ids).toContain(anchor);
    });
});
