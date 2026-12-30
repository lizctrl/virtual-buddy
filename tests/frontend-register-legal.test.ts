// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import RegisterForm from "@/app/components/auth/RegisterForm";
import LegalPage from "@/app/(app)/legal/page";
import LegalDocument from "@/app/components/legal/LegalDocument";
import { apiPost } from "@/app/lib/api/client";
import { emailTaken } from "@/app/lib/api/error-messages";
import { authNavigation, takeLoginEmail } from "@/app/lib/auth-navigation";
import { legalTexts, legalVersions } from "@/app/lib/legal";

// Real form; navigation and transport are simulated. Persistence is covered in isolation.test.ts.
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }), headers: async () => ({ get: () => null }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/app/lib/api/client", () => ({ apiPost: vi.fn() }));
beforeEach(() => { vi.mocked(apiPost).mockResolvedValue({ ok: false, status: 400, data: null, code: null, message: "QA" }); });
afterEach(() => { cleanup(); window.history.replaceState(null, ""); vi.clearAllMocks(); });

/** The step just shown ignores the pointer for a moment. */
const settled = () => waitFor(() => expect(document.querySelector("form")!.className).not.toContain("pointer-events-none"));
async function start(intent?: string) {
    render(createElement(RegisterForm, { navigation: authNavigation(undefined, intent), open: !intent }));
    if (!intent) await userEvent.click(screen.getByLabelText("Crear mi negocio"));
    await userEvent.type(screen.getByLabelText("Correo electrónico"), "ana@example.test");
    await userEvent.type(screen.getByLabelText("Contraseña (mínimo 8)"), "password123");
}
async function fill(intent?: string) {
    await start(intent);
    await userEvent.click(screen.getByRole("button", { name: "Continuar" }));
    await settled();
    for (const [label, value] of [["Nombre", "Ana"], ["Apellidos", "QA"], ["Teléfono", "1"]]) await userEvent.type(screen.getByLabelText(label), value);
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

    it("moves on without sending, focuses the next field and keeps what was written when going back", async () => {
        await start("business");
        await userEvent.keyboard("{Enter}");
        expect(document.activeElement).toBe(screen.getByLabelText("Nombre"));
        expect(document.querySelector("form")!.className).toContain("pointer-events-none");
        await settled();
        await userEvent.type(screen.getByLabelText("Nombre"), "Ana");
        await userEvent.click(screen.getByRole("button", { name: "Volver" }));
        await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("Correo electrónico")));
        expect(screen.getByLabelText<HTMLInputElement>("Contraseña (mínimo 8)").value).toBe("password123");
        window.history.forward();
        expect((await screen.findByLabelText<HTMLInputElement>("Nombre")).value).toBe("Ana");
        expect(apiPost).not.toHaveBeenCalled();
    });

    it("returns to the email when it is already taken", async () => {
        vi.mocked(apiPost).mockResolvedValue({ ok: false, status: 400, data: null, code: null, message: emailTaken });
        const { accept, submit } = await fill("booking");
        await userEvent.click(accept);
        await userEvent.click(submit);
        const email = await screen.findByLabelText<HTMLInputElement>("Correo electrónico");
        expect(document.activeElement).toBe(screen.getByRole("alert"));
        expect(screen.getByRole("alert").textContent).toContain(emailTaken);
        expect([email.value, email.getAttribute("aria-invalid")]).toEqual(["ana@example.test", "true"]);
        const link = screen.getByRole("link", { name: "Iniciar sesión con este correo" });
        expect(link.getAttribute("href")).not.toContain("ana");
        link.addEventListener("click", event => event.preventDefault());
        await userEvent.click(link);
        expect(takeLoginEmail()).toBe("ana@example.test");
        expect(takeLoginEmail()).toBeNull();
    });

    it("stops a short password that skipped the browser check, and reads values React never saw", async () => {
        render(createElement(RegisterForm, { navigation: authNavigation(undefined, "business") }));
        screen.getByLabelText<HTMLInputElement>("Correo electrónico").value = "ana@example.test";
        const password = screen.getByLabelText<HTMLInputElement>("Contraseña (mínimo 8)");
        password.value = "abcd";
        fireEvent.submit(document.querySelector("form")!);
        expect(screen.getByRole("alert").textContent).toContain("entre 8 y 100");
        password.value = "password123";
        fireEvent.submit(document.querySelector("form")!);
        await settled();
        for (const [label, value] of [["Nombre", "Ana"], ["Apellidos", "QA"], ["Teléfono", "1"]]) await userEvent.type(screen.getByLabelText(label), value);
        await userEvent.click(screen.getByRole("checkbox"));
        await userEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));
        expect(apiPost).toHaveBeenCalledExactlyOnceWith("/api/v1/auth/register", expect.objectContaining({ email: "ana@example.test", password: "password123", name: "Ana" }));
    });

    it("asks what the account is for only when the link did not say, with nothing preselected", async () => {
        render(createElement(RegisterForm, { navigation: authNavigation(undefined, undefined), open: true }));
        expect(screen.getAllByRole<HTMLInputElement>("radio").map(radio => [radio.checked, radio.required])).toEqual([[false, true], [false, true]]);
        cleanup();
        await start("business");
        expect(screen.queryByRole("radio")).toBeNull();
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

    it("shows both texts in one page under a single main heading", async () => {
        const html = renderToStaticMarkup(await LegalPage());
        expect(html.match(/<h1/g)).toHaveLength(1);
        for (const key of ["privacy", "terms"] as const) for (const section of legalTexts[key].sections) expect(html).toContain(section.title);
    });
});
