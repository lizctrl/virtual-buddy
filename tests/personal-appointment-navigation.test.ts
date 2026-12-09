import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiGet } from "@/app/lib/api/client";
import { findPersonalAppointment } from "@/app/components/dashboard/personal-appointment-navigation";
import PersonalAppointmentNavigation from "@/app/components/dashboard/PersonalAppointmentNavigation";
import type { Appointment } from "@/app/components/dashboard/agenda-events";

vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn() }));
const get = vi.mocked(apiGet);
const now = new Date("2026-12-02T18:00:00.000Z");
const row = (id: number, dueDate: string): Appointment => ({ id, dueDate, status: "confirmed", endsAt: null, userId: 36, serviceId: 12 });
const ok = (appointments: Appointment[]) => ({ ok: true as const, message: "", data: { appointments } });
const failure = { ok: false as const, data: null, message: "Sesión expirada", status: 401, code: null };

beforeEach(() => get.mockReset());

describe("personal appointment navigation", () => {
    it("finds the nearest pending or confirmed appointment across months", async () => {
        const later = row(2, "2027-02-01T15:00:00Z"), earlier = { ...row(3, "2026-12-15T15:00:00Z"), status: "pending" };
        get.mockResolvedValueOnce(ok([later])).mockResolvedValueOnce(ok([earlier]));
        const result = await findPersonalAppointment("next", now);
        expect(result.ok && result.data).toBe(earlier);
        const queries = get.mock.calls.map(([url]) => new URL(url, "https://local.test").searchParams);
        expect(queries.map(p => p.get("status"))).toEqual(["confirmed", "pending"]);
        for (const params of queries) {
            expect(params.get("mine")).toBe("true");
            expect(params.get("business")).toBe("true");
            expect(params.get("dueDateFrom")).toBe(now.toISOString());
            expect(params.get("dueDateTo")).toBeNull();
            expect(params.get("limit")).toBe("1");
            expect(params.get("sortOrder")).toBe("asc");
            expect(params.has("ownerId") || params.has("userId") || params.has("businessId")).toBe(false);
        }
    });
    it("orders ties consistently without changing reservation records", async () => {
        const first = row(9, "2026-12-15T15:00:00Z"), second = row(4, first.dueDate);
        get.mockResolvedValueOnce(ok([first])).mockResolvedValueOnce(ok([second]));
        const result = await findPersonalAppointment("next", now);
        expect(result.ok && result.data?.id).toBe(4);
        expect(first.id).toBe(9);
    });
    it("queries the latest earlier appointment including cancelled history", async () => {
        const cancelled = { ...row(1, "2026-11-15T16:00:00Z"), status: "cancelled" };
        get.mockResolvedValueOnce(ok([cancelled]));
        const result = await findPersonalAppointment("previous", now);
        expect(result.ok && result.data).toBe(cancelled);
        const params = new URL(get.mock.calls[0][0], "https://local.test").searchParams;
        expect(params.get("mine")).toBe("true");
        expect(params.get("business")).toBe("true");
        expect(params.get("sortOrder")).toBe("desc");
        expect(params.get("dueDateTo")).toBe(now.toISOString());
        expect(params.has("dueDateFrom") || params.has("status") || params.has("ownerId")).toBe(false);
        expect(get).toHaveBeenCalledTimes(1);
    });
    it("distinguishes an empty calendar from a failed request", async () => {
        get.mockResolvedValue(ok([]));
        expect(await findPersonalAppointment("next", now)).toEqual({ ok: true, data: null, message: "" });
        expect(await findPersonalAppointment("previous", now)).toEqual({ ok: true, data: null, message: "" });
    });
    it("surfaces errors even when the other upcoming-status query succeeds", async () => {
        get.mockResolvedValueOnce(ok([row(1, "2026-12-15T15:00:00Z")])).mockResolvedValueOnce(failure);
        expect(await findPersonalAppointment("next", now)).toBe(failure);
    });
    it("preserves authentication errors without turning them into an empty history", async () => {
        get.mockResolvedValueOnce(failure);
        expect(await findPersonalAppointment("previous", now)).toBe(failure);
    });
    it("offers calendar navigation without participant or owner controls", () => {
        const html = renderToStaticMarkup(createElement(PersonalAppointmentNavigation, { onSelect() {} }));
        expect(html).toContain("Próxima cita");
        expect(html).toContain("Cita anterior");
        expect(html).toContain('role="status"');
        expect(html).not.toMatch(/Gestionar horarios|Cancelar reserva|Participantes/);
    });
});
