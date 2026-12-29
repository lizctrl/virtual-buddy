// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NotificationsPage from "@/app/(app)/notifications/page";
import NotificationBell from "@/app/components/notifications/NotificationBell";
import NotificationCenter from "@/app/components/notifications/NotificationCenter";
import { apiGet, apiPatch } from "@/app/lib/api/client";
import type { Notice } from "@/app/lib/notifications";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPatch: vi.fn() }));

const me = 1;
const shop = { id: 7, name: "Aurora", ownerId: me, coverColor: null, logoVersion: null }, other = { id: 8, name: "Barbería Sur", ownerId: 2, coverColor: null, logoVersion: null };
const row = (id: number, createTime: string, title: string, extra: Partial<Notice> = {}, appointment: Partial<Notice["appointment"]> = {}): Notice => ({
    id, createTime, title, content: "Ana · Corte · Aurora\n5 ene 2027, 9:00 a. m. (hora de Costa Rica) · 30 min", read: false, archived: false, ...extra,
    appointment: { id: id * 10, userId: 5, status: "confirmed", dueDate: "2027-01-05T15:00:00Z", endsAt: "2027-01-05T15:30:00Z", description: null, venue: null, user: { name: "Ana", last_name: "Mora" }, service: { name: "Corte", catalog: { business: shop } }, ...appointment }
});
let notices: Notice[], manages: boolean, hasMore: boolean;
const unread = () => { const rows = notices.filter(item => !item.read && !item.archived), personal = rows.filter(item => item.appointment.userId === me).length; return { total: rows.length, personal, business: rows.length - personal }; };
const ok = (data: unknown) => ({ ok: true, message: "", data }) as never;
const gets = () => vi.mocked(apiGet).mock.calls.map(([url]) => new URLSearchParams(url.split("?")[1]));

beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-02T05:30:00Z") });
    window.history.replaceState(null, "", "/notifications"); sessionStorage.clear();
    manages = true; hasMore = false;
    notices = [
        row(4, "2027-01-02T05:00:00Z", "Cita cancelada", { content: "El cliente canceló la reserva #1.\nMotivo: viaje\nAna · Corte · Aurora" }, { status: "cancelled" }),
        row(3, "2026-12-31T18:00:00Z", "Cita confirmada", {}, { userId: me, service: { name: "Afeitado", catalog: { business: other } } }),
        row(2, "2026-12-29T18:00:00Z", "New appointment booked", { content: "A client booked 1" }, { status: "pending", description: "Alergia al látex" }),
        row(1, "2025-12-29T18:00:00Z", "Cita confirmada", { read: true })
    ];
    vi.mocked(apiGet).mockImplementation(async url => {
        const query = new URLSearchParams(url.split("?")[1]);
        const rows = notices.filter(item => item.archived === (query.get("archived") === "true") && (query.get("unread") !== "true" || !item.read) && !query.has("search")
            && (query.get("scope") !== "personal" || item.appointment.userId === me) && (!query.has("createTimeTo") || item.createTime < query.get("createTimeTo")!));
        return ok({ notifications: structuredClone(rows), pagination: { hasNextPage: hasMore && !query.has("createTimeTo"), totalItems: rows.length },
            ...(query.has("summary") && { unread: unread(), manages, newestId: 4, businesses: [{ id: 7, name: "Aurora", business: true, personal: false }, { id: 8, name: "Barbería Sur", business: false, personal: true }] }) });
    });
    vi.mocked(apiPatch).mockImplementation(async (_url, body) => {
        const { ids, read, archived } = body as { ids?: number[]; read?: boolean; archived?: boolean };
        notices = notices.map(item => !ids || ids.includes(item.id) ? { ...item, read: read ?? item.read, archived: archived ?? item.archived } : item);
        return ok({ unread: unread() });
    });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.useRealTimers(); });
const open = () => render(createElement(NotificationCenter, { userId: me, path: "/notifications" }, createElement(NotificationBell), createElement(NotificationsPage)));
const bell = () => screen.findByRole("button", { name: /^Notificaciones(,|$)/ });
const item = async (name: string) => (await screen.findByRole("button", { name })).closest("li")!;

describe("notification center page", () => {
    it("groups by Costa Rica day and says what happened, where and to whom, with one request", async () => {
        open();
        const today = await screen.findByRole("region", { name: "Hoy" });
        expect(within(today).getByRole("button", { name: "Cita cancelada" })).toBeTruthy();
        const mine = screen.getByRole("region", { name: "Ayer" });
        expect(mine.textContent).toContain("Tu cita está confirmada"); expect(mine.textContent).toContain("Barbería Sur"); expect(mine.textContent).toContain("Personal"); expect(mine.textContent).not.toContain("Ana Mora");
        const pending = screen.getByRole("region", { name: "Martes, 29 de diciembre de 2026" });
        expect(pending.textContent).toContain("Nueva reserva por confirmar"); expect(pending.textContent).toContain("Ana Mora · Corte"); expect(pending.textContent).toContain("Mi negocio"); expect(pending.textContent).not.toContain("A client booked");
        expect(screen.getByRole("region", { name: "Lunes, 29 de diciembre de 2025" })).toBeTruthy();
        expect(screen.getByText("3 sin leer", { selector: "p" })).toBeTruthy();
        expect((await bell()).getAttribute("aria-label")).toBe("Notificaciones, 3 sin leer");
        expect(apiGet).toHaveBeenCalledTimes(1);
    });
    it("opens the details, marks it as read here and in the bell, and changes no appointment", async () => {
        open();
        const card = await item("Nueva reserva por confirmar");
        expect(screen.queryByRole("dialog")).toBeNull();
        await userEvent.click(within(card).getByRole("button", { name: "Nueva reserva por confirmar" }));
        const detail = screen.getByRole("dialog", { name: "Nueva reserva por confirmar" });
        expect(detail.textContent).toContain("Alergia al látex"); expect(detail.textContent).toContain("30 min"); expect(detail.textContent).toContain("Pendiente");
        await waitFor(async () => expect((await bell()).getAttribute("aria-label")).toBe("Notificaciones, 2 sin leer"));
        expect(vi.mocked(apiPatch).mock.calls).toEqual([["/api/v1/notification", { ids: [2], read: true }]]);
        const link = within(detail).getByRole("link", { name: "Ver solicitud" });
        expect(link.getAttribute("href")).toBe("/dashboard?seccion=agenda&vista=dia&dia=2027-01-05");
        link.addEventListener("click", event => event.preventDefault());
        await userEvent.click(link);
        expect(sessionStorage.getItem("virtual-buddy:business:1")).toBe("7");
        await userEvent.keyboard("{Escape}");
        expect(screen.queryByRole("dialog")).toBeNull();
        await waitFor(() => expect(document.activeElement?.id).toBe("notice-2"));
    });
    it("shows the reason of a cancellation and sends personal notices to Mis citas", async () => {
        open();
        const cancelled = await item("Cita cancelada");
        await userEvent.click(within(cancelled).getByRole("button", { name: "Ver detalles" }));
        expect(screen.getByRole("dialog").textContent).toContain("Motivo: viaje");
        const mine = (await screen.findByRole("button", { name: /Tu cita está confirmada$/ })).closest("li")!;
        expect(within(mine).getByRole("link", { name: "Ver cita" }).getAttribute("href")).toBe("/my-appointments?vista=dia&dia=2027-01-05");
    });
    it("archives with a way back and restores the row if saving fails", async () => {
        open();
        const menu = async () => { await userEvent.click(await screen.findByRole("button", { name: "Opciones de Cita cancelada, Aurora" })); await userEvent.click(screen.getByRole("button", { name: "Archivar" })); };
        vi.mocked(apiPatch).mockResolvedValueOnce({ ok: false, data: null, code: null, status: 503, message: "Sin servicio." } as never);
        await menu();
        expect((await screen.findByRole("alert")).textContent).toContain("Sin servicio.");
        expect(screen.getByRole("region", { name: "Hoy" })).toBeTruthy();
        // Focus moves to the next notice before the menu is used again.
        await waitFor(() => expect(document.activeElement?.id).toBe("notice-3"));
        await menu();
        expect(await screen.findByText("Notificación archivada.")).toBeTruthy();
        expect(screen.queryByRole("region", { name: "Hoy" })).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: "Deshacer" }));
        expect(await screen.findByRole("region", { name: "Hoy" })).toBeTruthy();
    });
    it("brings an archived notice back to the inbox", async () => {
        notices[0].archived = true;
        window.history.replaceState(null, "", "/notifications?estado=archivadas");
        open();
        await userEvent.click(await screen.findByRole("button", { name: "Opciones de Cita cancelada, Aurora" }));
        await userEvent.click(screen.getByRole("button", { name: "Devolver a la bandeja" }));
        expect(await screen.findByText("De vuelta en la bandeja.")).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Volver a la bandeja" }));
        expect(await screen.findByRole("button", { name: /Cita cancelada$/ })).toBeTruthy();
    });
    it("shows bulk actions only with a selection and acts only on what is in view", async () => {
        open();
        await userEvent.click(await screen.findByRole("button", { name: "Seleccionar" }));
        expect(screen.queryByRole("button", { name: "Marcar leídas" })).toBeNull();
        await userEvent.click(screen.getByRole("checkbox", { name: "Seleccionar las 4 que ves" }));
        expect(screen.getByText("4 seleccionadas")).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Marcar leídas" }));
        expect(vi.mocked(apiPatch).mock.calls[0][1]).toEqual({ ids: [4, 3, 2, 1], read: true });
        await waitFor(() => expect(screen.queryByText("4 seleccionadas")).toBeNull());
        expect((await bell()).getAttribute("aria-label")).toBe("Notificaciones");
    });
    it("asks the server for each filter, keeps it in the address and explains an empty result", async () => {
        open();
        await userEvent.click(await screen.findByRole("button", { name: /^Personales/ }));
        await waitFor(() => expect(gets().at(-1)!.get("scope")).toBe("personal"));
        expect(await screen.findByRole("region", { name: "Ayer" })).toBeTruthy(); expect(screen.queryByRole("region", { name: "Hoy" })).toBeNull();
        expect(window.location.search).toBe("?ver=personales");
        // Only one business in this tab: nothing to choose.
        await userEvent.click(screen.getByRole("button", { name: "Filtros" }));
        expect(screen.getByRole("combobox", { name: "Tipo de notificación" })).toBeTruthy();
        expect(screen.queryByRole("combobox", { name: "Negocio" })).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: /^Todas/ }));
        await userEvent.click(screen.getByRole("button", { name: /^Filtros/ }));
        await userEvent.selectOptions(screen.getByRole("combobox", { name: "Negocio" }), "Barbería Sur");
        await waitFor(() => expect(gets().at(-1)!.get("businessId")).toBe("8"));
        await userEvent.type(screen.getByRole("searchbox", { name: "Buscar notificaciones" }), "nada");
        expect(await screen.findByRole("heading", { name: "No encontramos notificaciones" })).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Limpiar filtros" }));
        expect(await screen.findByRole("region", { name: "Hoy" })).toBeTruthy(); expect(window.location.search).toBe("");
        await userEvent.click(screen.getByRole("button", { name: "Marcar todas como leídas" }));
        expect(vi.mocked(apiPatch).mock.lastCall?.[1]).toEqual({ all: true, upToId: 4, read: true });
        await userEvent.click(screen.getByRole("button", { name: "Sin leer" }));
        expect(await screen.findByRole("heading", { name: "Todo leído" })).toBeTruthy();
    });
    it("continues from the oldest notice received", async () => {
        hasMore = true;
        const oldest = notices.pop()!;
        open();
        await screen.findByRole("region", { name: "Hoy" });
        notices.push(oldest);
        await userEvent.click(screen.getByRole("button", { name: "Mostrar más" }));
        expect(await screen.findByRole("region", { name: "Lunes, 29 de diciembre de 2025" })).toBeTruthy();
        expect(gets().at(-1)!.get("createTimeTo")).toBe("2026-12-29T18:00:00Z"); expect(gets().at(-1)!.getAll("excludedId")).toEqual(["2"]);
        expect(screen.queryByRole("button", { name: "Mostrar más" })).toBeNull();
    });
    it("hides business controls from a client and explains an empty inbox", async () => {
        notices = []; manages = false;
        vi.mocked(apiGet).mockResolvedValue(ok({ notifications: [], pagination: { hasNextPage: false, totalItems: 0 }, unread: unread(), manages, newestId: null, businesses: [] }));
        open();
        expect(await screen.findByRole("heading", { name: "Estás al día" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: /^Mis negocios/ })).toBeNull();
    });
    it("recovers from a failed first load", async () => {
        vi.mocked(apiGet).mockResolvedValueOnce({ ok: false, data: null, code: null, status: 503, message: "Sin servicio." } as never);
        open();
        await userEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
        expect(await screen.findByRole("region", { name: "Hoy" })).toBeTruthy();
        await waitFor(() => expect(document.activeElement?.id).toBe("notifications-title"));
    });
    it("shows the same notices in the bell and opens one on the page", async () => {
        open();
        await screen.findByRole("region", { name: "Hoy" });
        await userEvent.click(await bell());
        const popover = screen.getByRole("region", { name: "Notificaciones recientes" });
        await userEvent.click(within(popover).getByRole("button", { name: /Tu cita está confirmada/ }));
        expect(router.push).toHaveBeenCalledWith("/notifications");
        expect(screen.getByRole("dialog", { name: "Tu cita está confirmada" })).toBeTruthy();
        expect(screen.queryByRole("region", { name: "Notificaciones recientes" })).toBeNull();
        expect(apiGet).toHaveBeenCalledTimes(1);
    });
});
