import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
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
        expect(anchors).toContain("como-funciona");
        for (const anchor of anchors) expect(ids).toContain(anchor);
    });
    it("labels every sample and the demo as an example", () => {
        const html = renderToStaticMarkup(createElement(Home));
        expect(html.match(/role="img" aria-label="Ejemplo: /g)).toHaveLength(7);
        expect(html).toContain("que se muestran en esta página son de ejemplo");
        expect(html).toContain("no crea citas");
    });
    it("only animates when motion is welcome and never loops", () => {
        const css = readFileSync("app/components/landing/landing.module.css", "utf8");
        const before = css.slice(0, css.indexOf("prefers-reduced-motion: no-preference"));
        expect(before).not.toMatch(/animation-name|animation:/);
        expect(css).not.toContain("infinite");
        // El estado de partida solo vive en los fotogramas: sin animación, todo queda visible.
        expect(css.slice(0, css.indexOf("@keyframes"))).not.toMatch(/opacity: 0[;\s}]/);
    });
});
