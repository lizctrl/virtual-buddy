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
        calendar: (value, onDay) => createElement("div", null,
            createElement("button", { type: "button", onClick: () => selected.forEach(onDay) }, value.length ? `${value.length} fechas elegidas` : "Elegir fechas QA"),
            ["2099-01-03", "2099-01-04", "2099-01-05", "2099-01-06", "2099-04-06"].map(day => createElement("button", { key: day, type: "button", "aria-pressed": value.includes(day), onClick: () => onDay(day) }, day)))
    }));
}
async function review() {
    await userEvent.click(screen.getByRole("button", { name: "Días sueltos" }));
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
        await userEvent.click(screen.getByRole("checkbox", { name: /Usar solo estas horas/ }));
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
        await userEvent.click(screen.getByRole("checkbox", { name: /Usar solo estas horas/ }));
        await userEvent.click(screen.getByRole("button", { name: "Guardar disponibilidad" }));
        expect(screen.getByRole("region", { name: "Revisa antes de publicar" }).textContent).toContain("1 fecha · 16 turnos previstos");
        expect(apiPost).not.toHaveBeenCalled();
        await userEvent.click(screen.getByRole("button", { name: "Volver a editar" }));
        await userEvent.click(screen.getByRole("checkbox", { name: /Usar solo estas horas/ }));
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
    it("picks a period with two taps in any order, drops one day and publishes the rest", async () => {
        setup();
        const day = (name: string) => screen.getByRole("button", { name });
        expect(day("Inicio y fin").getAttribute("aria-pressed")).toBe("true");
        await userEvent.click(day("2099-01-06"));
        expect(screen.getByRole("group", { name: "Inicio y fin elegidos" }).textContent).toBe("Desdemar 6 eneHastaSolo ese día");
        expect(screen.getByText("Toca el último día, o sigue si es solo ese.")).toBeTruthy();
        await userEvent.click(day("2099-01-04"));
        expect(screen.getByRole("status").textContent).toContain("3 días: del domingo 4 al martes 6 de enero");
        await userEvent.click(day("2099-01-05"));
        await userEvent.click(day("Guardar disponibilidad"));
        const panel = screen.getByRole("region", { name: "Revisa antes de publicar" });
        expect(panel.textContent).toContain("2 fechas · 32 turnos previstos");
        expect(panel.textContent).not.toContain("5 ene 2099");
        await userEvent.click(within(panel).getByRole("button", { name: "Volver a editar" }));
        expect(day("2099-01-05").getAttribute("aria-pressed")).toBe("false");
        await userEvent.click(day("Guardar disponibilidad"));
        vi.mocked(apiPost).mockResolvedValueOnce(ok);
        await userEvent.click(day("Confirmar publicación"));
        expect(apiPost).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ dates: ["2099-01-04", "2099-01-06"] }));
    });
    it("changes only the end, starts over from the beginning and picks loose days", async () => {
        setup();
        const day = (name: string | RegExp) => screen.getByRole("button", { name });
        const ends = () => screen.getByRole("group", { name: "Inicio y fin elegidos" }).textContent;
        await userEvent.click(day("2099-01-03")); await userEvent.click(day("2099-01-05"));
        expect(ends()).toBe("Desdesáb 3 eneHastalun 5 ene");
        await userEvent.click(day(/^Hasta/)); expect(screen.getByRole("status").textContent).toContain("1 día");
        await userEvent.click(day("2099-01-06")); expect(screen.getByRole("status").textContent).toContain("4 días");
        await userEvent.click(day(/^Desde/)); expect(ends()).toBe("DesdePrimer díaHastaÚltimo día");
        // El mismo día dos veces lo quita.
        await userEvent.click(day("2099-01-04")); await userEvent.click(day("2099-01-04")); expect(ends()).toContain("Primer día");
        await userEvent.click(day("2099-01-03")); await userEvent.click(day("Días sueltos"));
        await userEvent.click(day("2099-01-06"));
        expect(screen.getByRole("status").textContent).toContain("2 días");
        expect(day("2099-01-04").getAttribute("aria-pressed")).toBe("false");
        expect(screen.queryByRole("group", { name: "Inicio y fin elegidos" })).toBeNull();
        await userEvent.click(day("Inicio y fin")); expect(ends()).toContain("Primer día");
    });
    it("rejects a period over 62 days, keeping the first day to correct it", async () => {
        setup();
        await userEvent.click(screen.getByRole("button", { name: "2099-01-04" }));
        await userEvent.click(screen.getByRole("button", { name: "2099-04-06" }));
        expect(screen.getByRole("alert").textContent).toContain("hasta 62 días");
        expect(screen.getByRole("status").textContent).toContain("1 día: el domingo 4 de enero");
        expect(apiPost).not.toHaveBeenCalled();
        await userEvent.click(screen.getByRole("button", { name: "2099-01-05" }));
        expect(screen.queryByRole("alert")).toBeNull();
        expect(screen.getByRole("status").textContent).toContain("2 días");
    });
    it("publishes a whole month in one tap and removes a weekday, keeping other edits", async () => {
        vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-28T04:00:00Z") });
        try {
            setup();
            await userEvent.click(screen.getByRole("button", { name: "Mes siguiente" }));
            expect(screen.getByRole("status").textContent).toContain("31 días: del viernes 1 al domingo 31 de enero");
            const sunday = screen.getByRole("button", { name: "Domingo" });
            await userEvent.click(sunday);
            expect(screen.getByRole("status").textContent).toContain("26 días");
            // Otro período conserva los días de la semana que no atiende.
            await userEvent.click(screen.getByRole("button", { name: "Próximos 15 días" }));
            expect(screen.getByRole("status").textContent).toContain("13 días: del lunes 28 de diciembre al lunes 11 de enero");
            await userEvent.click(sunday);
            expect(screen.getByRole("status").textContent).toContain("15 días");
            await userEvent.click(sunday);
            // Domingo a las 10 p. m.: ya no caben hoy ni esta semana.
            expect(within(screen.getByRole("group", { name: "O usa un atajo" })).getAllByRole("button").map(button => button.firstElementChild?.textContent))
                .toEqual(["Mañana", "Próximos 15 días", "Resto del mes", "Mes siguiente"]);
            // Un solo día no necesita elegir días de la semana.
            await userEvent.click(screen.getByRole("button", { name: "Mañana" }));
            expect(screen.getByRole("status").textContent).toContain("1 día: el lunes 28 de diciembre");
            expect(screen.queryByRole("button", { name: "Domingo" })).toBeNull();
            await userEvent.click(screen.getByRole("button", { name: "Mes siguiente" }));
            await userEvent.click(screen.getByRole("button", { name: "Empezar de nuevo" }));
            expect(screen.queryByRole("button", { name: "Domingo" })).toBeNull();
            expect((screen.getByRole("button", { name: "Guardar disponibilidad" }) as HTMLButtonElement).disabled).toBe(true);
        } finally { vi.useRealTimers(); }
    });
    it("splits days and hours into two steps on narrow screens without losing the draft", async () => {
        setup();
        const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
        expect(button("Seguir con las horas").disabled).toBe(true);
        await userEvent.click(button("2099-01-04"));
        await userEvent.click(button("Seguir con las horas"));
        await waitFor(() => expect(document.activeElement?.textContent).toBe("3. Marca las horas"));
        expect(screen.queryByRole("button", { name: "Seguir con las horas" })).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: /17:00–18:00/ }));
        await userEvent.click(button("Cambiar días"));
        await waitFor(() => expect(document.activeElement?.textContent).toBe("2. Elige los días"));
        expect(button("2099-01-04").getAttribute("aria-pressed")).toBe("true");
        expect(screen.getByRole("status").textContent!.replaceAll("\u00a0", " ")).toContain("1 día: el domingo 4 de enero · 9 a. m. a 6 p. m.");
        expect(screen.getByRole("status").textContent).toContain("18 turnos previstos de 30 min");
    });
});
