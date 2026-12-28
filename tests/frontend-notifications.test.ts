// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NotificationsPage from "@/app/(app)/notifications/page";
import { apiGet } from "@/app/lib/api/client";

vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn() }));
const notice = (id: number, createTime: string, title: string, content: string, extra = {}) => ({ id, createTime, title, content, ...extra });
const answer = (notifications: unknown[], pagination = {}) => ({ ok: true, message: "", data: { notifications,
    pagination: { totalItems: notifications.length, totalPages: 1, hasPreviousPage: false, hasNextPage: false, ...pagination } } }) as never;

beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-02T05:30:00Z") }); });
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.useRealTimers(); });

describe("notifications page", () => {
    it("groups notices by Costa Rica day and names recent days plainly", async () => {
        vi.mocked(apiGet).mockResolvedValue(answer([
            notice(3, "2027-01-02T05:00:00Z", "Cita cancelada", "Ana · Corte · Aurora\n5 ene 2027, 9:00 a. m. (hora de Costa Rica) · 30 min\nMotivo: viaje"),
            notice(2, "2026-12-31T18:00:00Z", "Cita confirmada", "Luis · Corte · Aurora"),
            notice(1, "2026-12-29T18:00:00Z", "New appointment booked", "A client booked 1", { appointment: { dueDate: "2027-01-05T15:00:00Z", user: { name: "Eva", last_name: "QA" }, service: { name: "Corte", catalog: { business: { name: "Aurora" } } } } })
        ]));
        render(createElement(NotificationsPage));
        const today = await screen.findByRole("region", { name: "Hoy" });
        expect(today.textContent).toContain("Viernes, 1 de enero");
        expect(within(today).getByRole("heading", { name: "Cita cancelada" })).toBeTruthy();
        expect(today.textContent).toContain("Motivo: viaje");
        expect(today.textContent).not.toContain("(hora de Costa Rica)");
        expect(screen.getByRole("region", { name: "Ayer" }).textContent).toContain("Jueves, 31 de diciembre");
        const older = screen.getByRole("region", { name: "Martes, 29 de diciembre" });
        expect(older.textContent).toContain("Hace 3 días");
        expect(older.textContent).toContain("Eva QA · Corte · Aurora");
        expect(older.textContent).not.toContain("A client booked");
        expect(screen.getByRole("status").textContent).toBe("3 avisos");
    });
    it("moves between pages and announces the new one", async () => {
        const row = notice(1, "2027-01-02T05:00:00Z", "Cita confirmada", "Ana");
        vi.mocked(apiGet).mockResolvedValueOnce(answer([row], { totalItems: 21, totalPages: 2, hasNextPage: true }))
            .mockResolvedValueOnce(answer([row], { totalItems: 21, totalPages: 2, hasPreviousPage: true }));
        render(createElement(NotificationsPage));
        await userEvent.click(await screen.findByRole("button", { name: "Siguiente" }));
        const status = await screen.findByText("21 avisos · Página 2 de 2");
        await waitFor(() => expect(document.activeElement).toBe(status));
        expect(vi.mocked(apiGet).mock.lastCall?.[0]).toContain("page=2");
    });
    it("explains an empty inbox", async () => {
        vi.mocked(apiGet).mockResolvedValue(answer([]));
        render(createElement(NotificationsPage));
        expect(await screen.findByText("Todavía no tienes avisos")).toBeTruthy();
    });
});
