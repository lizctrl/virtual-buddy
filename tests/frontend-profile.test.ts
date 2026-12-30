// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ProfilePage from "@/app/(app)/profile/page";
import { apiGet, apiPost, apiPut } from "@/app/lib/api/client";
import { toast } from "./helpers/alerts";

const updateAccount = vi.hoisted(() => vi.fn());
vi.mock("@/app/components/layout/AppLayout", () => ({ useAppAccount: () => ({ updateAccount }) }));
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn(), apiPut: vi.fn() }));
const ok = <T,>(data: T) => ({ ok: true as const, data, message: "" });
const user = { id: 5, name: "Ana", last_name: "QA", email: "ana@qa.test", phone: "", state: true };

beforeEach(async () => {
    vi.clearAllMocks();
    vi.mocked(apiGet).mockImplementation(async url => ok(url.includes("/auth/me") ? user : { profiles: [] }) as never);
    render(createElement(ProfilePage));
    await screen.findByRole("region", { name: "Tus datos" });
});
afterEach(cleanup);

describe("profile page", () => {
    it("saves the account details and returns focus to the edit button", async () => {
        expect(screen.getByText("Sin registrar")).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Editar datos" }));
        const name = screen.getByLabelText("Nombre");
        await userEvent.clear(name);
        await userEvent.type(name, "Anita");
        vi.mocked(apiPut).mockResolvedValueOnce(ok({ user: { ...user, name: "Anita" } }));
        await userEvent.click(screen.getByRole("button", { name: "Guardar datos" }));
        await toast("¡Perfil actualizado correctamente!");
        expect(vi.mocked(apiPut).mock.lastCall?.[0]).toBe("/api/v1/user/5");
        expect(updateAccount).toHaveBeenCalledExactlyOnceWith({ ...user, name: "Anita" });
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Editar datos" })));
    });
    it("warns about an unsaved photo, rejects a bad link and undoes the draft", async () => {
        const field = screen.getByLabelText("Enlace de la imagen") as HTMLInputElement;
        expect(screen.getByText("Así se ve en tu perfil.")).toBeTruthy();
        await userEvent.type(field, "ftp://qa.test/a.png");
        expect(screen.getByText("Vista previa: todavía no está guardada.")).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Guardar foto" }));
        expect((await screen.findByRole("alert")).textContent).toContain("Usa una dirección de imagen");
        expect(apiPost).not.toHaveBeenCalled();
        await userEvent.click(screen.getByRole("button", { name: "Deshacer" }));
        expect(field.value).toBe("");
        expect(screen.queryByRole("alert")).toBeNull();
    });
});
