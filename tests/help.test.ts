import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { filterHelp, helpArticles, helpSupport } from "@/app/lib/help";
import HelpCenter from "@/app/components/help/HelpCenter";

describe("VB-64 public self-service help", () => {
    it("finds Spanish questions regardless of accents, case or extra spaces", () => {
        expect(filterHelp("  CONFIRMACION  ", "all").map(article => article.id)).toContain("confirmacion");
        expect(filterHelp("zona HORARIA", "all").map(article => article.id)).toEqual(["horas"]);
    });
    it("requires every search term and applies the selected topic", () => {
        expect(filterHelp("horario bloqueos", "business").map(article => article.id)).toEqual(["disponibilidad"]);
        expect(filterHelp("horario bloqueos", "booking")).toEqual([]);
        expect(filterHelp("cupos contraseña", "all")).toEqual([]);
    });
    it("restores all real answers with an empty query and all topics", () => {
        expect(filterHelp("\t \n", "all")).toEqual(helpArticles);
        expect(filterHelp("", "booking").every(article => article.topic === "booking")).toBe(true);
    });
    it("renders public answers with native keyboard disclosures and a labeled search", () => {
        const html = renderToStaticMarkup(createElement(HelpCenter));
        expect(html).toContain('for="help-search"');
        expect(html).toContain('aria-describedby="help-search-hint"');
        expect(html).toContain('aria-label="Temas de ayuda"');
        expect(html.match(/<details /g)).toHaveLength(helpArticles.length);
        expect(html).toContain(`href="${helpSupport.whatsappUrl}"`);
        expect(html).toContain('rel="noopener noreferrer"');
    });
    it("opens only the confirmed public contact without prefilled private context", () => {
        const url = new URL(helpSupport.whatsappUrl);
        expect(url.origin).toBe("https://wa.me");
        expect(url.pathname).toBe("/50688293745");
        expect(url.search).toBe("");
        expect(url.hash).toBe("");
        expect(url.username).toBe("");
        expect(url.password).toBe("");
    });
});
