// @vitest-environment jsdom
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HelpCenter from "@/app/components/help/HelpCenter";
import { forAudience, helpArticles, helpCategories, helpSupport, searchHelp } from "@/app/lib/help";

const account = vi.hoisted(() => ({ user: null as { name: string } | null }));
vi.mock("@/app/components/layout/AppLayout", () => ({ useAppAccount: () => account }));

const found = (query: string) => searchHelp(query).map(article => article.id);
beforeEach(() => { account.user = null; window.history.replaceState(null, "", "/help"); });
afterEach(cleanup);

describe("help content", () => {
    it("keeps ids unique, related questions real and every category with answers", () => {
        const ids = helpArticles.map(article => article.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const article of helpArticles) for (const id of article.related ?? []) { expect(ids, article.id).toContain(id); expect(id).not.toBe(article.id); }
        for (const category of Object.keys(helpCategories)) expect(helpArticles.some(article => article.category === category), category).toBe(true);
    });
    it("links only to pages and Panel sections that exist", async () => {
        const { readFileSync } = await import("node:fs");
        const panel = readFileSync("app/(app)/dashboard/page.tsx", "utf8");
        for (const { id, route } of helpArticles) {
            if (!route) continue;
            const url = new URL(route.href, "http://test");
            expect(existsSync(`app/(app)${url.pathname}/page.tsx`), id).toBe(true);
            const section = url.searchParams.get("seccion");
            if (section) expect(panel, id).toMatch(new RegExp(`\\w+: "${section}"`));
        }
    });
    it("answers the everyday searches first", () => {
        for (const [query, id] of [["Cancelar una cita", "cancelaciones"], ["Cambiar mi horario", "disponibilidad"], ["Crear un servicio", "crear-servicio"], ["Bloquear vacaciones", "bloqueos"],
            ["Compartir mi negocio", "compartir"], ["cambiar mi CONTRASENA", "contrasena"], ["  zona horaria ", "horas"], ["cupos", "cupos"], ["reservar", "reservar"], ["crear evento", "evento-grupal"], ["personalizar dashboard", "personalizar-dashboard"], ["mis clientes", "ver-clientes"], ["agendar una cita para un cliente", "agendar-cita"], ["citas por whatsapp", "citas-whatsapp"], ["cliente externo", "cliente-externo"]]) expect(found(query)[0], query).toBe(id);
        expect(found("cupos contraseña")).toEqual([]);
        for (const query of ["", "\t \n", "¿?", ".*"]) expect(found(query)).toEqual([]);
    });
    it("opens the only real contact with a fixed message and no private data", () => {
        const url = new URL(helpSupport.whatsappUrl);
        expect(url.origin + url.pathname).toBe("https://wa.me/50688293745");
        expect([...url.searchParams]).toEqual([["text", "Hola, necesito ayuda con Virtual Buddy"]]);
        expect(url.hash + url.username + url.password).toBe("");
    });
});

describe("help center", () => {
    it("is readable without a session or JavaScript", () => {
        const html = renderToStaticMarkup(createElement(HelpCenter));
        expect(html).toContain("¿Cómo podemos ayudarte?");
        expect(html.match(/<details /g)).toHaveLength(helpArticles.filter(article => article.frequent).length);
        expect(html).toContain('rel="noopener noreferrer"');
        expect(html).not.toContain("mailto:");
    });
    it("greets by name and filters topics and questions by audience", async () => {
        account.user = { name: "María" };
        render(createElement(HelpCenter));
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("¿Cómo podemos ayudarte, María?");
        const topics = screen.getByRole("region", { name: "Explora por tema" });
        expect(within(topics).getByRole("button", { name: /^Clientes/ })).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Como cliente" }));
        expect(within(topics).queryByRole("button", { name: /^Clientes/ })).toBeNull();
        expect(document.querySelectorAll("details")).toHaveLength(forAudience("client").length);
        expect(window.location.search).toBe("?para=cliente");
    });
    it("shows a topic, moves the focus there and follows a related question", async () => {
        render(createElement(HelpCenter));
        await userEvent.click(screen.getByRole("button", { name: /^Servicios/ }));
        const questions = screen.getByRole("region", { name: "Servicios" });
        expect(document.activeElement).toBe(within(questions).getByRole("heading", { name: "Servicios" }));
        expect(window.location.search).toBe("?tema=servicios");
        const create = document.querySelector<HTMLDetailsElement>("#help-crear-servicio")!;
        create.open = true;
        await userEvent.click(within(create).getByRole("button", { name: "¿Cómo pongo mi horario de cada semana?" }));
        expect(document.querySelector<HTMLDetailsElement>("#help-disponibilidad")!.open).toBe(true);
        expect(document.activeElement?.textContent).toBe("¿Cómo pongo mi horario de cada semana?");
        await userEvent.click(screen.getByRole("button", { name: "Volver a las frecuentes" }));
        await userEvent.click(screen.getByRole("button", { name: "Ver todas las preguntas" }));
        expect(document.querySelectorAll("details")).toHaveLength(helpArticles.length);
    });
    it("puts results before topics, marks matches and recovers from an empty search", async () => {
        render(createElement(HelpCenter));
        await userEvent.keyboard("{Control>}k{/Control}");
        const search = screen.getByRole("searchbox", { name: "Buscar en la ayuda" });
        expect(document.activeElement).toBe(search);
        await userEvent.type(search, "vacacion");
        expect(screen.getByRole("heading", { name: "1 resultado" })).toBeTruthy();
        expect(document.querySelector("mark")?.textContent).toBe("vacaciones");
        expect(screen.queryByRole("heading", { name: "Explora por tema" })).toBeNull();
        await userEvent.type(search, " xyz");
        expect(screen.getByRole("heading", { name: "No encontramos una respuesta para tu búsqueda" })).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Limpiar búsqueda" }));
        expect(document.activeElement).toBe(search);
        expect(screen.getByRole("heading", { name: "Explora por tema" })).toBeTruthy();
    });
});
