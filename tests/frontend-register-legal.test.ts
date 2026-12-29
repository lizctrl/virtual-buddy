// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import RegisterForm from "@/app/components/auth/RegisterForm";
import LegalPage from "@/app/(app)/legal/page";
import LegalDocument from "@/app/components/legal/LegalDocument";
import { apiPost } from "@/app/lib/api/client";
import { authNavigation } from "@/app/lib/auth-navigation";
import { legalTexts, legalVersions } from "@/app/lib/legal";

// Real form; navigation and transport are simulated. Persistence is covered in isolation.test.ts.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/app/lib/api/client", () => ({ apiPost: vi.fn() }));
beforeEach(() => { vi.mocked(apiPost).mockResolvedValue({ ok: false, status: 400, data: null, code: null, message: "QA" }); });
afterEach(() => { cleanup(); vi.clearAllMocks(); });

async function fill() {
    render(createElement(RegisterForm, { navigation: authNavigation(undefined, undefined) }));
    for (const [label, value] of [["Nombre", "Ana"], ["Apellidos", "QA"], ["Correo electrónico", "ana@example.test"], ["Teléfono", "1"],
        ["Contraseña (mínimo 8)", "password123"], ["Confirmar contraseña", "password123"]]) await userEvent.type(screen.getByLabelText(label), value);
    return {
        accept: screen.getByRole<HTMLInputElement>("checkbox", { name: "Acepto la política de privacidad y las condiciones de uso." }),
        submit: screen.getByRole("button", { name: "Crear cuenta" })
    };
}

describe("VB-67 legal acceptance at registration", () => {
    it("starts unchecked and does not submit until the texts are accepted", async () => {
        const { accept, submit } = await fill();
        expect(accept.checked).toBe(false);
        await userEvent.click(submit);
        expect(apiPost).not.toHaveBeenCalled();
        await userEvent.click(accept);
        await userEvent.click(submit);
        expect(apiPost).toHaveBeenCalledExactlyOnceWith("/api/v1/auth/register", expect.objectContaining({
            privacyVersion: legalVersions.privacy, termsVersion: legalVersions.terms
        }));
        expect(accept.checked).toBe(true);
    });

    it("opens both texts from one link in another tab so the form is not lost", async () => {
        await fill();
        const links = screen.getAllByRole("link", { name: /se abre en otra pestaña/ });
        expect(links.map(link => [link.getAttribute("href"), link.getAttribute("target")])).toEqual([["/legal", "_blank"]]);
    });

    it("shows the accepted version, the draft notice and every section", () => {
        for (const key of ["privacy", "terms"] as const) {
            const html = renderToStaticMarkup(createElement(LegalDocument, { document: key }));
            expect(html).toContain(legalVersions[key]);
            expect(html).toContain("borrador en revisión legal");
            for (const section of legalTexts[key].sections) expect(html).toContain(section.title);
        }
    });

    it("shows both texts in one page under a single main heading", () => {
        const html = renderToStaticMarkup(createElement(LegalPage));
        expect(html.match(/<h1/g)).toHaveLength(1);
        for (const key of ["privacy", "terms"] as const) for (const section of legalTexts[key].sections) expect(html).toContain(section.title);
    });
});
