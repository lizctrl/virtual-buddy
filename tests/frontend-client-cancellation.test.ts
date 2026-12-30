// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import AppointmentCalendar from "@/app/components/dashboard/AppointmentCalendar";
import { apiDelete, apiGet, apiPut } from "@/app/lib/api/client";
import { calendarDate, calendarInstant } from "@/app/lib/calendar";
import { accept, ask, press } from "./helpers/alerts";

vi.mock("next/navigation", () => ({ useRouter: () => ({}), usePathname: () => "/my-appointments" }));
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPut: vi.fn(), apiDelete: vi.fn(), apiPost: vi.fn(), apiPatch: vi.fn() }));
// Fixed clock: "today" stays in the visible month and the appointment stays in the future.
const now = new Date("2027-03-10T15:00:00Z");
const day = calendarDate(now);
let status: string;
beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
    HTMLElement.prototype.scrollIntoView = vi.fn();
});
beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now });
    status = "confirmed";
    vi.mocked(apiGet).mockImplementation(async () => ({ ok: true, message: "", data: {
        appointments: [{ id: 31, userId: 1, serviceId: 2, status, dueDate: calendarInstant(day, "15:00").toISOString(), endsAt: calendarInstant(day, "15:30").toISOString(),
            service: { name: "Corte", catalog: { business: { id: 7, name: "Estudio Aurora" } } } }],
        pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 1, itemsOnPage: 1, hasPreviousPage: false, hasNextPage: false }
    } }) as never);
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.clearAllMocks(); });

async function openCancellation() {
    render(createElement(AppointmentCalendar, { mode: "personal", initialView: "list" } as never));
    await userEvent.selectOptions(await screen.findByLabelText("Estado de la cita"), "confirmed");
    await userEvent.click(await screen.findByRole("button", { name: /Corte/ }));
    await userEvent.click(screen.getByRole("button", { name: "Cancelar cita" }));
    await ask("¿Cancelar tu cita?");
}

describe("client cancellation from Mis citas", () => {
    it("uses the client route, reloads and keeps the result visible under a status filter", async () => {
        vi.mocked(apiDelete).mockImplementation(async () => { status = "cancelled"; return { ok: true, message: "", data: { appointment: { status } } } as never; });
        await openCancellation();
        const reads = vi.mocked(apiGet).mock.calls.length;
        await press("Sí, cancelar mi cita");
        expect(await accept("¡Cita cancelada correctamente!")).toContain("Cancelaste tu cita de Corte.");
        expect(apiDelete).toHaveBeenCalledTimes(1);
        expect(apiDelete).toHaveBeenCalledWith("/api/v1/appointment/31");
        expect(apiPut).not.toHaveBeenCalled();
        await waitFor(() => expect(vi.mocked(apiGet).mock.calls.length).toBe(reads + 1));
        expect(screen.queryByRole("button", { name: "Cancelar cita" })).toBeNull();
    });
    it("keeps the appointment and explains the reason when the server refuses", async () => {
        const message = "La cita ya empezó y no se puede cancelar. Comunícate con el negocio.";
        vi.mocked(apiDelete).mockResolvedValue({ ok: false, data: null, code: null, status: 409, message });
        await openCancellation();
        await press("Sí, cancelar mi cita");
        expect(await accept("No pudimos cancelar la cita")).toContain(message);
        expect(screen.getByRole("button", { name: "Cancelar cita" })).toBeTruthy();
    });
});
