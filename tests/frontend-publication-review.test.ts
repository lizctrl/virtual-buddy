// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DatedEditor } from "@/app/components/dashboard/schedule-editors";
import { apiPost, apiPut, type ApiResult } from "@/app/lib/api/client";

// Component interaction evidence only: no real API, database or authorization.
vi.mock("@/app/lib/api/client", () => ({ apiPost: vi.fn(), apiPut: vi.fn() }));
const dates = ["2099-01-06", "2099-01-04"];
const service = { id: 2, name: "Consulta QA", catalogId: 3, state: true, durationMinutes: 30 };
const venue = { id: 4, name: "Sala QA", address: null, information: null, state: true };
const onSave = vi.fn(), onClose = vi.fn();
const ok = { ok: true as const, data: null, message: "Correcto" };

function setup(selected = dates, group = false) {
    return render(createElement(DatedEditor, {
        endpoint: "/api/v1/business-schedule?businessId=7",
        venueEndpoint: "/api/v1/business-schedule/venues?businessId=7",
        services: [service], venues: [venue], onAddVenue: vi.fn(), onSave, onClose,
        edit: false, initialMode: group ? "GROUP" : "INTERVALS", hasWeekly: true,
        calendar: (value, change) => createElement("button", {
            type: "button", onClick: () => change(selected)
        }, value.length ? `${value.length} fechas elegidas` : "Elegir fechas QA")
    }));
}
async function review() {
    await userEvent.click(screen.getByRole("button", { name: "Elegir fechas QA" }));
    await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
    return screen.getByRole("region", { name: "Revisa antes de publicar" });
}
beforeEach(() => { vi.clearAllMocks(); });
afterEach(cleanup);

describe("VB-40 dated publication review", () => {
    it("reviews exact dates, service, venue, hours and estimated turns without writing", async () => {
        setup();
        const panel = await review();
        expect(apiPost).not.toHaveBeenCalled();
        expect(apiPut).not.toHaveBeenCalled();
        expect(panel.textContent).toContain("Consulta QA · Sala QA");
        expect(panel.textContent).toContain("2 fechas · 32 turnos previstos");
        expect(panel.textContent).toContain("09:00 – 17:00");
        expect(panel.textContent).toContain("sin reemplazar");
        await waitFor(() => expect(document.activeElement).toBe(within(panel).getByRole("heading")));
        await userEvent.click(within(panel).getByText("Ver todas las fechas que se publicarán"));
        expect(within(panel).getAllByRole("listitem").map(e => e.textContent)).toEqual(["4 ene 2099", "6 ene 2099"]);
        fireEvent.submit(screen.getByRole("form", { name: "Configurar horario personalizado" }));
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("returns to the unchanged draft on Escape, without closing or publishing", async () => {
        setup();
        const panel = await review();
        fireEvent.keyDown(panel, { key: "Escape" });
        expect(screen.queryByRole("region", { name: "Revisa antes de publicar" })).toBeNull();
        expect(screen.getByRole("button", { name: "2 fechas elegidas" })).toBeTruthy();
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Guardar disponibilidad" })));
        expect(apiPost).not.toHaveBeenCalled();
        expect(onClose).not.toHaveBeenCalled();
    });
    it("sends the reviewed snapshot once on double click and blocks return while pending", async () => {
        setup();
        const panel = await review();
        let finish!: (result: ApiResult<unknown>) => void;
        vi.mocked(apiPost).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        await userEvent.dblClick(within(panel).getByRole("button", { name: "Confirmar publicación" }));
        expect(apiPost).toHaveBeenCalledTimes(1);
        expect(apiPost).toHaveBeenCalledWith("/api/v1/business-schedule?businessId=7", expect.objectContaining({
            serviceId: 2, venueId: 4, dates: [...dates].sort(), mode: "INTERVALS",
            hours: [{ start: "09:00", end: "17:00" }], replacesWeekly: false
        }));
        expect((within(panel).getByRole("button", { name: "Volver a editar" }) as HTMLButtonElement).disabled).toBe(true);
        fireEvent.keyDown(panel, { key: "Escape" });
        expect(panel.isConnected).toBe(true);
        await act(async () => finish(ok));
        expect(onSave).toHaveBeenCalledTimes(1);
    });
    it.each([409, 503])("keeps a %s error and reviewed dates, permits editing and a deliberate retry", async status => {
        setup();
        vi.mocked(apiPost).mockResolvedValueOnce({ ok: false, data: null, code: null, status, message: "No se pudo publicar." });
        const panel = await review();
        await userEvent.click(within(panel).getByRole("button", { name: "Confirmar publicación" }));
        const alert = await screen.findByRole("alert");
        expect(alert.textContent).toBe("No se pudo publicar.");
        await waitFor(() => expect(document.activeElement).toBe(alert));
        expect(onSave).not.toHaveBeenCalled();
        await userEvent.click(within(panel).getByRole("button", { name: "Volver a editar" }));
        expect(screen.queryByRole("alert")).toBeNull();
        await userEvent.selectOptions(screen.getByRole("combobox", { name: /Horario habitual de esas fechas/ }), "replace");
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        const revised = screen.getByRole("region", { name: "Revisa antes de publicar" });
        expect(revised.textContent).toContain("Reemplazará el horario habitual de todo el negocio");
        vi.mocked(apiPost).mockResolvedValueOnce(ok);
        await userEvent.click(within(revised).getByRole("button", { name: "Confirmar publicación" }));
        expect(apiPost).toHaveBeenLastCalledWith(expect.any(String), expect.objectContaining({ replacesWeekly: true, dates: [...dates].sort() }));
        expect(onSave).toHaveBeenCalledTimes(1);
    });
    it("requires review for replacement on one day, but keeps simple additive publication unchanged", async () => {
        setup([dates[0]]);
        await userEvent.click(screen.getByRole("button", { name: "Elegir fechas QA" }));
        await userEvent.selectOptions(screen.getByRole("combobox", { name: /Horario habitual de esas fechas/ }), "replace");
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        expect(screen.getByRole("region", { name: "Revisa antes de publicar" }).textContent).toContain("1 fecha · 16 turnos previstos");
        expect(apiPost).not.toHaveBeenCalled();
        await userEvent.click(screen.getByRole("button", { name: "Volver a editar" }));
        await userEvent.selectOptions(screen.getByRole("combobox", { name: /Horario habitual de esas fechas/ }), "add");
        vi.mocked(apiPost).mockResolvedValueOnce(ok);
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        expect(onSave).toHaveBeenCalledTimes(1);
    });
    it("keeps group creation on its existing contract", async () => {
        setup([dates[0]], true);
        await userEvent.click(screen.getByRole("button", { name: "Elegir fechas QA" }));
        vi.mocked(apiPost).mockResolvedValueOnce(ok);
        await userEvent.click(screen.getByRole("button", { name: "Guardar evento" }));
        expect(screen.queryByRole("region", { name: "Revisa antes de publicar" })).toBeNull();
        expect(apiPost).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ mode: "GROUP", capacity: 15, durationMinutes: 30 }));
        expect(onSave).toHaveBeenCalledTimes(1);
    });
    it("reviews and publishes only included range dates, keeping exclusions on return", async () => {
        setup();
        await userEvent.click(screen.getByRole("button", { name: "Rango de fechas" }));
        fireEvent.change(document.querySelector('input[name="availabilityStart"]')!, { target: { value: "2099-01-04" } });
        fireEvent.change(document.querySelector('input[name="availabilityEnd"]')!, { target: { value: "2099-01-06" } });
        const exceptions = screen.getByRole("group", { name: "Ajustar fechas del rango" });
        await userEvent.click(within(exceptions).getByRole("checkbox", { name: "5 ene 2099" }));
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        let panel = screen.getByRole("region", { name: "Revisa antes de publicar" });
        expect(panel.textContent).toContain("2 fechas · 32 turnos previstos");
        expect(panel.textContent).not.toContain("5 ene 2099");
        await userEvent.click(within(panel).getByRole("button", { name: "Volver a editar" }));
        expect((within(exceptions).getByRole("checkbox", { name: "5 ene 2099" }) as HTMLInputElement).checked).toBe(false);
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        panel = screen.getByRole("region", { name: "Revisa antes de publicar" });
        vi.mocked(apiPost).mockResolvedValueOnce(ok);
        await userEvent.click(within(panel).getByRole("button", { name: "Confirmar publicación" }));
        expect(apiPost).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ dates: ["2099-01-04", "2099-01-06"] }));
    });
    it("rejects invalid ranges before review or publication", async () => {
        setup();
        await userEvent.click(screen.getByRole("button", { name: "Rango de fechas" }));
        fireEvent.change(document.querySelector('input[name="availabilityStart"]')!, { target: { value: "2099-01-04" } });
        fireEvent.change(document.querySelector('input[name="availabilityEnd"]')!, { target: { value: "2099-04-06" } });
        fireEvent.submit(screen.getByRole("form", { name: "Configurar horario personalizado" }));
        expect((await screen.findByRole("alert")).textContent).toContain("hasta 62 días");
        expect(screen.queryByRole("region", { name: "Revisa antes de publicar" })).toBeNull();
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("associates an empty date selection error with its group and clears it on restore", async () => {
        setup();
        await userEvent.click(screen.getByRole("button", { name: "Rango de fechas" }));
        fireEvent.change(document.querySelector('input[name="availabilityStart"]')!, { target: { value: "2099-01-04" } });
        fireEvent.change(document.querySelector('input[name="availabilityEnd"]')!, { target: { value: "2099-01-04" } });
        const group = screen.getByRole("group", { name: "Ajustar fechas del rango" });
        await userEvent.click(within(group).getByRole("checkbox", { name: "4 ene 2099" }));
        const error = screen.getByRole("alert");
        expect(error.textContent).toContain("Conserva al menos una fecha");
        expect(group.getAttribute("aria-invalid")).toBe("true");
        expect(group.getAttribute("aria-describedby")).toBe(error.id);
        expect((screen.getByRole("button", { name: "Guardar disponibilidad" }) as HTMLButtonElement).disabled).toBe(true);
        fireEvent.submit(screen.getByRole("form", { name: "Configurar horario personalizado" }));
        await waitFor(() => expect(document.activeElement).toBe(group));
        expect(screen.getAllByRole("alert")).toHaveLength(1);
        await userEvent.click(within(group).getByRole("button", { name: "Restaurar todas las fechas del rango" }));
        expect(group.hasAttribute("aria-invalid")).toBe(false);
        expect(group.hasAttribute("aria-describedby")).toBe(false);
        expect(screen.queryByRole("alert")).toBeNull();
        expect(apiPost).not.toHaveBeenCalled();
    });
});
