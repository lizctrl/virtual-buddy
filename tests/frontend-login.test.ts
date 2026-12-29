// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LoginForm from "@/app/components/auth/LoginForm";
import { apiGet, apiPost } from "@/app/lib/api/client";
import { authNavigation } from "@/app/lib/auth-navigation";

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn() }));
beforeEach(() => { vi.mocked(apiPost).mockResolvedValue({ ok: true, data: { user: { id: 7 } }, message: "" }); });
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const failed = { ok: false as const, status: 503, code: null, data: null, message: "QA" };
const owns = (count: number) => ({ ok: true as const, data: { businesses: Array(count).fill({}) }, message: "" });

async function enter(next?: string, intent?: string) {
    const navigation = authNavigation(next, intent);
    render(createElement(LoginForm, { navigation, open: !intent && !navigation.service }));
    await userEvent.type(screen.getByLabelText("Correo electrónico"), "ana@example.test");
    await userEvent.type(screen.getByLabelText("Contraseña"), "password123");
    await userEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledOnce());
    return router.push.mock.calls[0][0];
}

describe("where login leads", () => {
    it("takes an account with a business to its panel without asking", async () => {
        vi.mocked(apiGet).mockResolvedValue(owns(1));
        expect(await enter()).toBe("/dashboard");
        expect(apiGet).toHaveBeenCalledExactlyOnceWith("/api/v1/business?ownerId=7&state=true&limit=1");
        expect(screen.queryByText(/gestionar mi negocio/)).toBeNull();
    });
    it.each([["has no business", owns(0)], ["cannot be checked", failed]])("opens Explorar when the account %s", async (_, reply) => {
        vi.mocked(apiGet).mockResolvedValue(reply);
        expect(await enter()).toBe("/explore");
    });
    it.each([["/services/9301", undefined, "/services/9301"], [undefined, "business", "/dashboard"], [undefined, "booking", "/explore"]])("keeps the chosen destination (%s, %s)", async (next, intent, destination) => {
        expect(await enter(next, intent)).toBe(destination);
        expect(apiGet).not.toHaveBeenCalled();
    });
});
