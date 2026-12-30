// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import BusinessDetailPage from "@/app/(app)/businesses/[id]/page";
import BusinessAppearance from "@/app/components/dashboard/BusinessAppearance";
import { apiGet, apiPatch } from "@/app/lib/api/client";
import { coverColors, coverError, coverHex, parseCover } from "@/app/lib/business-cover";
import { apiErrorMessage } from "@/app/lib/api/error-messages";
import { accept, toast } from "./helpers/alerts";

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "7" }) }));
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPatch: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const mount = (cover = {}, onSave = vi.fn()) => { render(createElement(BusinessAppearance, { businessId: 7, name: "Estudio Aurora", cover, onSave })); return onSave; };
const saveButton = () => screen.getByRole("button", { name: "Guardar portada" });

describe("cover options", () => {
    it("keeps white text readable on every color", () => {
        for (const { hex, label } of Object.values(coverColors)) {
            const [r, g, b] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
            expect(1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05), label).toBeGreaterThanOrEqual(4.5);
        }
    });
    it("uses the default for missing or unknown colors and keeps only sent fields", () => {
        for (const value of [undefined, null, "url(x)", "constructor"]) expect(coverHex(value)).toBe(coverColors.petroleo.hex);
        expect(parseCover({ name: "x" })).toEqual({});
        expect(parseCover({ tagline: "x".repeat(80) })).toEqual({ tagline: "x".repeat(80) });
        expect(parseCover({ tagline: "x".repeat(81) })).toBeNull();
    });
});

describe("cover editor", () => {
    it("previews the choice and saves it once", async () => {
        let finish!: (value: unknown) => void;
        vi.mocked(apiPatch).mockReturnValue(new Promise(resolve => { finish = resolve; }) as never);
        const onSave = mount();
        await userEvent.click(screen.getByRole("radio", { name: "Ciruela" }));
        await userEvent.click(screen.getByRole("radio", { name: "Spa y masajes" }));
        await userEvent.type(screen.getByLabelText("Frase (opcional)"), "Tu pausa");
        expect(screen.getByRole("group", { name: "Vista previa" }).textContent).toContain("Tu pausa");
        await userEvent.dblClick(saveButton());
        const saved = { coverColor: "ciruela", coverArt: "spa", tagline: "Tu pausa" };
        expect(apiPatch).toHaveBeenCalledTimes(1);
        expect(apiPatch).toHaveBeenCalledWith("/api/v1/business/7", saved);
        finish({ ok: true, data: saved, message: "" });
        await toast("¡Portada actualizada correctamente!");
        expect(onSave).toHaveBeenCalledWith(saved);
    });
    it("keeps the draft and explains it each time saving fails", async () => {
        vi.mocked(apiPatch).mockResolvedValue({ ok: false, data: null, code: null, status: 503, message: "Intenta de nuevo." });
        const onSave = mount({ coverColor: "azul", coverArt: "salud", tagline: "Hola" });
        await userEvent.click(screen.getByRole("radio", { name: "Sin dibujo" }));
        for (let attempt = 0; attempt < 2; attempt++) {
            await userEvent.click(saveButton());
            expect(await accept("No pudimos guardar la portada")).toContain("Intenta de nuevo.");
        }
        expect(apiPatch).toHaveBeenLastCalledWith("/api/v1/business/7", { coverColor: "azul", coverArt: null, tagline: "Hola" });
        expect((screen.getByRole("radio", { name: "Sin dibujo" }) as HTMLInputElement).checked).toBe(true);
        expect(onSave).not.toHaveBeenCalled();
    });
    it("lets the server explanation reach the owner", () => { expect(apiErrorMessage(400, null, coverError)).toBe(coverError); });
});

it("shows the phrase to clients on the public page", async () => {
    vi.mocked(apiGet).mockResolvedValue({ ok: true, message: "", data: { business: { id: 7, name: "Estudio Aurora", description: "Bienestar", location: null, acceptsBookings: false, catalogs: [], coverColor: "ciruela", coverArt: "spa", tagline: "Tu pausa" } } });
    render(createElement(BusinessDetailPage));
    await screen.findByRole("heading", { level: 1, name: "Estudio Aurora" });
    expect(screen.getByText("Tu pausa")).toBeTruthy();
});
