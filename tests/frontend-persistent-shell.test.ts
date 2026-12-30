// @vitest-environment jsdom
import { createElement, useState, type ReactNode } from "react";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SectionNavigation from "@/app/components/ui/SectionNavigation";
import { SidebarBusinessIdentity } from "@/app/components/layout/SidebarSlots";
import PageLayout, { PageActions, PageCrumb, PageHeader, PageToolbar } from "@/app/components/layout/PageLayout";
import AppLayout from "@/app/components/layout/AppLayout";
import { apiGet, apiPost } from "@/app/lib/api/client";
import { announceUnauthenticated } from "@/app/lib/session-ended";
import { sessionLoginHref } from "@/app/lib/auth-navigation";
import { acceptedLegal } from "./helpers/legal";
import { accept } from "./helpers/alerts";

const navigation = vi.hoisted(() => ({ path: "/dashboard", push: vi.fn(), refresh: vi.fn(), back: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => navigation.path, useRouter: () => navigation }));
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn() }));
// The inbox has its own requests and its own tests (frontend-notifications).
vi.mock("@/app/components/notifications/NotificationCenter", () => ({
    default: ({ children }: { children: ReactNode }) => children,
    useNotificationCenter: () => ({ viewerId: 1, rows: {}, inbox: { latest: [], unread: { total: 3, personal: 1, business: 2 } }, error: null, refresh: vi.fn(), change: vi.fn(), open: vi.fn() })
}));
const owner = { id: 1, name: "Lizbeth", last_name: "Montero", email: "qa@virtualbuddy.test", phone: "", state: true };
function shell(children: ReactNode) {
    const props = { children };
    return createElement(AppLayout, props);
}
beforeEach(() => {
    vi.clearAllMocks(); navigation.path = "/dashboard";
    HTMLElement.prototype.scrollTo = vi.fn();
    vi.mocked(apiGet).mockResolvedValue({ ok: true, data: owner, message: "Correcto" });
});
afterEach(cleanup);

describe("VB-62 persistent desktop sidebar and top bar", () => {
    it("provides one main menu and separate named quick actions without another session request", async () => {
        render(shell(createElement("h1", null, "Contenido QA")));
        const header = screen.getByRole("banner", { name: "Barra superior" });
        const sidebar = screen.getByRole("complementary");
        await within(header).findByRole("button", { name: "Menú de tu cuenta" });
        const bell = within(header).getByRole("button", { name: "Notificaciones, 3 sin leer" });
        await userEvent.click(bell);
        expect(within(header).getByRole("link", { name: "Ver todas las notificaciones" }).getAttribute("href")).toBe("/notifications");
        await userEvent.keyboard("{Escape}");
        expect(document.activeElement).toBe(bell);
        const account = within(header).getByRole("button", { name: "Menú de tu cuenta" });
        await userEvent.click(account);
        expect(within(header).getByRole("link", { name: "Mi perfil" }).getAttribute("href")).toBe("/profile");
        await userEvent.keyboard("{Escape}");
        expect(within(header).queryByRole("link", { name: "Mi perfil" })).toBeNull();
        expect(document.activeElement).toBe(account);
        expect(within(sidebar).getByRole("navigation", { name: "Menú principal" })).toBeTruthy();
        expect(within(header).getByRole("navigation", { name: "Accesos rápidos" })).toBeTruthy();
        expect(screen.getAllByRole("navigation", { name: "Menú principal" })).toHaveLength(1);
        expect(apiGet).toHaveBeenCalledExactlyOnceWith("/api/v1/auth/me");
    });
    it("preserves the shell DOM and account when the content and active route change", async () => {
        const { rerender } = render(shell(createElement("h1", null, "Agenda QA")));
        const header = screen.getByRole("banner", { name: "Barra superior" });
        const sidebar = screen.getByRole("complementary"), main = screen.getByRole("main");
        await within(header).findByRole("button", { name: "Menú de tu cuenta" });
        for (const [path, title] of [["/profile", "Mi perfil"], ["/my-appointments", "Mis citas"], ["/services/9301", "Explorar"]]) {
            navigation.path = path;
            rerender(shell(createElement("h1", null, `Contenido ${title}`)));
            expect(screen.getByRole("banner", { name: "Barra superior" })).toBe(header);
            expect(screen.getByRole("complementary")).toBe(sidebar);
            expect(screen.getByRole("main")).toBe(main);
            expect(within(header).getByText(title)).toBeTruthy();
            expect(within(sidebar).getByRole("link", { name: title }).getAttribute("aria-current")).toBe("page");
            await waitFor(() => expect(document.activeElement).toBe(main));
        }
        expect(apiGet).toHaveBeenCalledTimes(1);
        expect(main.scrollTo).toHaveBeenCalledWith({ top: 0 });
    });
    it("keeps the service return on guest login links and omits private quick actions", async () => {
        navigation.path = "/services/9301";
        vi.mocked(apiGet).mockResolvedValue({ ok: false, status: 401, code: null, data: null, message: "Inicia sesión" });
        render(shell("Servicio público QA"));
        const header = screen.getByRole("banner", { name: "Barra superior" });
        const login = await within(header).findByRole("link", { name: "Iniciar sesión" });
        expect(login.getAttribute("href")).toBe("/login?intent=booking&next=%2Fservices%2F9301");
        expect(within(header).queryByRole("button", { name: "Menú de tu cuenta" })).toBeNull();
        expect(within(header).queryByRole("button", { name: /^Notificaciones/ })).toBeNull();
        expect(screen.queryByRole("link", { name: "Panel" })).toBeNull();
    });
    it("retains the mobile menu control, Escape and the skip link to the content", async () => {
        render(shell(createElement("h1", null, "Contenido QA")));
        await screen.findByRole("button", { name: "Menú de tu cuenta" });
        expect(screen.getByRole("link", { name: "Saltar al contenido" }).getAttribute("href")).toBe("#main-content");
        const menu = screen.getByRole("button", { name: "Menú" });
        await userEvent.click(menu);
        expect(menu.getAttribute("aria-expanded")).toBe("true");
        await userEvent.keyboard("{Escape}");
        expect(menu.getAttribute("aria-expanded")).toBe("false");
        expect(document.activeElement).toBe(menu);
    });
});


describe("breadcrumbs", () => {
    const route = () => screen.getByRole("navigation", { name: "Ruta" });
    it.each([["/profile", "Tu cuentaMi perfil"], ["/help", "Tu cuentaAyuda"], ["/legal", "Tu cuentaPrivacidad y condiciones"]])("names %s", async (path, text) => {
        navigation.path = path;
        render(shell("Contenido"));
        await screen.findByRole("button", { name: "Menú de tu cuenta" });
        expect(route().textContent).toBe(text);
    });
    it("lets the page name its own section and link back to the directory", async () => {
        const { rerender } = render(shell(createElement(PageCrumb, null, "Agenda")));
        await waitFor(() => expect(route().textContent).toBe("GestiónAgenda"));
        expect(within(route()).getByText("Agenda").getAttribute("aria-current")).toBe("page");
        rerender(shell(createElement(PageCrumb, null, "Servicios")));
        expect(route().textContent).toBe("GestiónServicios");
        navigation.path = "/services/9301";
        rerender(shell(createElement(PageCrumb, null, "Corte")));
        expect(route().textContent).toBe("ExplorarCorte");
        expect(within(route()).getByRole("link", { name: "Explorar" }).getAttribute("href")).toBe("/explore");
    });
});

describe("page structure", () => {
    it("puts a module's actions in the page header, and keeps them in place outside a page", () => {
        const actions = createElement(PageActions, null, createElement("button", null, "Nuevo servicio"));
        const { unmount } = render(createElement(PageLayout, null, createElement(PageHeader, { title: "Servicios" }), createElement("main", null, actions)));
        expect(screen.getByRole("button", { name: "Nuevo servicio" }).closest("header")).toBeTruthy();
        unmount();
        render(actions);
        expect(screen.getByRole("button", { name: "Nuevo servicio" })).toBeTruthy();
    });
    it("does not render an empty toolbar", () => {
        const { container } = render(createElement(PageToolbar, { label: "Vacía", start: false }));
        expect(container.childElementCount).toBe(0);
    });
});

describe("global back navigation", () => {
    beforeEach(() => { navigation.path = "/my-appointments"; });
    it("leaves the back button out of the panel, whose sections live in the menu", async () => {
        navigation.path = "/dashboard";
        render(shell("Contenido"));
        await screen.findByRole("button", { name: "Menú de tu cuenta" });
        expect(screen.queryByRole("button", { name: "Volver a la página anterior" })).toBeNull();
    });
    it("uses actual browser history instead of a fixed parent route", async () => {
        const length = vi.spyOn(window.history, "length", "get").mockReturnValue(3);
        try {
            render(shell("Contenido"));
            await userEvent.click(within(screen.getByRole("banner", { name: "Barra superior" })).getByRole("button", { name: "Volver a la página anterior" }));
            expect(navigation.back).toHaveBeenCalledExactlyOnceWith();
            expect(navigation.replace).not.toHaveBeenCalled();
        } finally { length.mockRestore(); }
    });
    it("offers the directory when a directly opened tab has no previous entry", async () => {
        const length = vi.spyOn(window.history, "length", "get").mockReturnValue(1);
        try {
            render(shell("Contenido"));
            await userEvent.click(screen.getByRole("button", { name: "Volver a la página anterior" }));
            expect(navigation.replace).toHaveBeenCalledExactlyOnceWith("/explore");
            expect(navigation.back).not.toHaveBeenCalled();
        } finally { length.mockRestore(); }
    });
});


describe("business navigation in the persistent shell", () => {
    it("keeps one set of management actions and its state when moved to the sidebar", async () => {
        function Management() {
            const [section, setSection] = useState("agenda");
            const managementProps = { label: "Gestión QA", activeKey: section,
                children: createElement("button", { onClick: () => setSection("services"), "aria-pressed": section === "services" }, "Servicios QA") };
            return createElement("div", null,
                createElement(SidebarBusinessIdentity, { name: "Negocio QA" }),
                createElement(SectionNavigation, managementProps),
                createElement("h1", null, section === "agenda" ? "Agenda QA" : "Servicios abiertos"));
        }
        render(shell(createElement(Management)));
        const sidebar = screen.getByRole("complementary");
        const management = await within(sidebar).findByRole("navigation", { name: "Gestión QA" });
        expect(screen.getAllByRole("button", { name: "Servicios QA" })).toHaveLength(1);
        expect(within(sidebar).getByText("Negocio QA")).toBeTruthy();
        const menu = screen.getByRole("button", { name: "Menú" });
        await userEvent.click(menu);
        await userEvent.click(within(management).getByRole("button", { name: "Servicios QA" }));
        expect(menu.getAttribute("aria-expanded")).toBe("false");
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("main")));
        expect(within(screen.getByRole("main")).getByRole("heading", { name: "Servicios abiertos" })).toBeTruthy();
        expect(within(management).getByRole("button", { name: "Servicios QA" }).getAttribute("aria-pressed")).toBe("true");
        expect(apiGet).toHaveBeenCalledTimes(1);
    });
    it("removes portalled actions when their screen is hidden for activation", async () => {
        const content = (creating: boolean) => {
            const navigationProps = { label: "Gestión QA", activeKey: "agenda", sidebar: !creating, children: createElement("button", null, "Agenda QA") };
            return createElement("div", { hidden: creating }, createElement(SectionNavigation, navigationProps));
        };
        const { rerender } = render(shell(content(false)));
        const sidebar = screen.getByRole("complementary");
        await within(sidebar).findByRole("button", { name: "Agenda QA" });
        rerender(shell(content(true)));
        expect(within(sidebar).queryByRole("button", { name: "Agenda QA" })).toBeNull();
        expect(screen.queryByRole("navigation", { name: "Gestión QA" })).toBeNull();
    });
});

describe("VB-67 legal acceptance for earlier accounts", () => {
    beforeEach(() => vi.mocked(apiGet).mockResolvedValue({ ok: true, data: { ...owner, legalPending: ["privacy", "terms"] }, message: "" }));

    it("asks before showing the page, keeps the choice after a failure and then opens it", async () => {
        vi.mocked(apiPost).mockResolvedValueOnce({ ok: false, status: 503, data: null, code: null, message: "Fallo QA" })
            .mockResolvedValueOnce({ ok: true, data: { legalPending: [] }, message: "" });
        render(shell(createElement("h1", null, "Agenda QA")));
        const heading = await screen.findByRole("heading", { name: "Antes de continuar" });
        expect(document.activeElement).toBe(heading);
        expect(screen.queryByText("Agenda QA")).toBeNull();
        expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeTruthy();
        const send = screen.getByRole("button", { name: "Aceptar y continuar" });
        await userEvent.click(send);
        expect(apiPost).not.toHaveBeenCalled();
        const boxes = screen.getAllByRole<HTMLInputElement>("checkbox");
        for (const box of boxes) { expect(box.checked).toBe(false); await userEvent.click(box); }
        await userEvent.click(send);
        expect(await accept("No pudimos guardar tu aceptación")).toContain("Fallo QA");
        expect(boxes.every(box => box.checked)).toBe(true);
        await userEvent.click(send);
        expect(await screen.findByRole("heading", { name: "Agenda QA" })).toBeTruthy();
        expect(document.activeElement).toBe(screen.getByRole("main"));
        expect(vi.mocked(apiPost).mock.calls).toEqual([["/api/v1/auth/legal", acceptedLegal], ["/api/v1/auth/legal", acceptedLegal]]);
    });

    it.each(["/legal", "/privacy", "/terms", "/help"])("keeps %s readable before accepting", async path => {
        navigation.path = path;
        render(shell(createElement("h1", null, "Texto QA")));
        await screen.findByRole("button", { name: "Menú de tu cuenta" });
        expect(screen.getByRole("heading", { name: "Texto QA" })).toBeTruthy();
        expect(screen.queryByText("Antes de continuar")).toBeNull();
    });
});

describe("leaving when the session ends", () => {
    const none = { ok: false as const, status: 401, code: null, data: null, message: "Inicia sesión para continuar." };
    const content = () => shell(createElement("h1", null, "Agenda QA"));

    it("goes to login at the exact time the session expires, hiding private content", async () => {
        vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
        try {
            vi.mocked(apiGet).mockResolvedValueOnce({ ok: true, data: { ...owner, sessionSeconds: 60 }, message: "" }).mockResolvedValue(none);
            render(content());
            await act(async () => { await vi.advanceTimersByTimeAsync(59_000); });
            expect(navigation.replace).not.toHaveBeenCalled();
            expect(screen.getByRole("heading", { name: "Agenda QA" })).toBeTruthy();
            await act(async () => { await vi.advanceTimersByTimeAsync(2_500); });
            expect(navigation.replace).toHaveBeenCalledExactlyOnceWith("/login?intent=business&session=ended");
            expect(screen.queryByText("Agenda QA")).toBeNull();
            expect(screen.queryByText(owner.email)).toBeNull();
        } finally { vi.useRealTimers(); }
    });
    it("leaves as soon as any request finds no session", async () => {
        render(content());
        await screen.findByRole("button", { name: "Menú de tu cuenta" });
        vi.mocked(apiGet).mockResolvedValue(none);
        await act(async () => { announceUnauthenticated(); announceUnauthenticated(); });
        await waitFor(() => expect(navigation.replace).toHaveBeenCalledExactlyOnceWith("/login?intent=business&session=ended"));
        expect(apiGet).toHaveBeenCalledTimes(2);
    });
    it("stays when the session was renewed in another tab or the server cannot answer", async () => {
        render(content());
        await screen.findByRole("button", { name: "Menú de tu cuenta" });
        await act(async () => { announceUnauthenticated(); });
        vi.mocked(apiGet).mockResolvedValue({ ...none, status: 503 });
        await act(async () => { announceUnauthenticated(); });
        expect(apiGet).toHaveBeenCalledTimes(3);
        expect(navigation.replace).not.toHaveBeenCalled();
        expect(screen.getByRole("heading", { name: "Agenda QA" })).toBeTruthy();
    });
    it("sends a private page without a session straight to login, never a public one", async () => {
        vi.mocked(apiGet).mockResolvedValue(none);
        navigation.path = "/explore";
        const { unmount } = render(content());
        await screen.findAllByRole("link", { name: "Iniciar sesión" });
        expect(navigation.replace).not.toHaveBeenCalled();
        unmount();
        navigation.path = "/profile";
        render(content());
        await waitFor(() => expect(navigation.replace).toHaveBeenCalledExactlyOnceWith("/login"));
        expect(sessionLoginHref("/services/9301", true)).toBe("/login?intent=booking&next=%2Fservices%2F9301&session=ended");
        expect(sessionLoginHref("/my-appointments", true)).toBe("/login?session=ended");
    });
});
