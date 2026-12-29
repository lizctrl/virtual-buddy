// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import AvailabilityPlanner from "@/app/components/dashboard/AvailabilityPlanner";
import { apiDelete, apiGet, apiPost, type ApiResult } from "@/app/lib/api/client";

// La Agenda tiene sus propias pruebas; aquí solo importa que la pestaña Calendario la use.
vi.mock("@/app/components/dashboard/AppointmentCalendar", async () => {
    const { createElement } = await import("react");
    return { default: ({ initialDay }: { initialDay: string }) => createElement("section", { "aria-label": "Agenda" }, initialDay) };
});
// The real calendar and dialog run against a simulated transport.
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPut: vi.fn(), apiPost: vi.fn(), apiDelete: vi.fn() }));
const endpoint = "/api/v1/schedule-block?businessId=7";
const ok = <T,>(data: T) => ({ ok: true as const, data, message: "" });
const failure = (message: string) => ({ ok: false as const, status: 503, data: null, code: null, message });
let blocks: { id: number; startsAt: string; endsAt: string }[] = [];
let scheduleFails = false;

beforeAll(() => {
    HTMLElement.prototype.scrollIntoView = vi.fn();
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
});
beforeEach(() => {
    vi.clearAllMocks();
    // Lunes 4 de enero de 2027, 10:30 a. m. en Costa Rica.
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-04T16:30:00Z") });
    blocks = [];
    scheduleFails = false;
    vi.mocked(apiPost).mockResolvedValue(ok({}));
    vi.mocked(apiDelete).mockResolvedValue(ok(null));
    vi.mocked(apiGet).mockImplementation(async url => url.startsWith("/api/v1/catalog?")
        ? ok({ catalogs: [], pagination: { hasNextPage: false } })
        : scheduleFails ? failure("Sin conexión QA") : ok({ entries: [], venues: [], dated: [], weekly: [], blocks }));
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

async function open(start = true) {
    render(createElement(AvailabilityPlanner, { businessId: 7, ownerId: 1 }));
    const button = screen.getByRole("button", { name: "Bloquear tiempo" });
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
    if (start) await userEvent.click(button);
}
const cell = (name: RegExp) => screen.getByRole("button", { name });
const words = (element: Element) => element.textContent!.replaceAll("\u00a0", " ");
const confirm = (name: string) => userEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name }));

const panel = () => screen.getByRole("region", { name: "Nuevo bloqueo" });
const summary = () => words(within(panel()).getByRole("status"));
const send = () => screen.getAllByRole("button", { name: "Bloquear tiempo" }).at(-1) as HTMLButtonElement;
const list = (name: string) => screen.getByRole("combobox", { name }) as HTMLSelectElement;

describe("blocking time on the calendar", () => {
    it("shows dragged hours in the panel, and saves them once with their reason", async () => {
        await open();
        expect(send().disabled).toBe(true);
        expect(summary()).toContain("Para bloquear, elige las horas");
        fireEvent.pointerDown(cell(/^martes, 5 de enero, 12:00/), { button: 0, pointerType: "mouse" });
        // Pasar por otro día no extiende el bloqueo a ese día.
        fireEvent.pointerEnter(cell(/^miércoles, 6 de enero, 14:30/));
        fireEvent.pointerUp(window);
        expect(summary()).toContain("el martes 5 de enero, de 12:00 pm a 3:00 pm");
        expect(summary()).toContain("Duración: 3 horas");
        expect([list("Desde").value, list("Hasta").value]).toEqual(["720", "900"]);
        await userEvent.type(screen.getByRole("textbox", { name: /^Motivo/ }), " Capacitación ");
        expect(apiPost).not.toHaveBeenCalled();
        fireEvent.click(send()); fireEvent.click(send());
        expect(apiPost).toHaveBeenCalledExactlyOnceWith(endpoint, { startsAt: "2027-01-05T12:00", endsAt: "2027-01-05T15:00", reason: "Capacitación" });
        expect(await screen.findByText(/^Tiempo bloqueado: el martes 5 de enero, de 12:00\spm a 3:00\spm\.$/)).toBeTruthy();
        expect(screen.queryByRole("region", { name: "Nuevo bloqueo" })).toBeNull();
    });
    it("changes the hours from the panel and by dragging an edge", async () => {
        await open();
        await userEvent.selectOptions(list("Desde"), "660");
        expect(summary()).toContain("el lunes 4 de enero, de 11:00 am a 12:00 pm");
        expect(cell(/^lunes, 4 de enero, 11:30/).getAttribute("aria-pressed")).toBe("true");
        await userEvent.selectOptions(list("Hasta"), "780");
        expect(summary()).toContain("Duración: 2 horas");
        fireEvent.pointerDown(cell(/^lunes, 4 de enero, 12:30/), { button: 0, pointerType: "mouse" });
        fireEvent.pointerEnter(cell(/^lunes, 4 de enero, 14:00/));
        fireEvent.pointerUp(window);
        expect(summary()).toContain("de 11:00 am a 2:30 pm");
        // Un clic en el borde no borra lo elegido.
        fireEvent.pointerDown(cell(/^lunes, 4 de enero, 14:00/), { button: 0, pointerType: "mouse" });
        fireEvent.pointerUp(window);
        fireEvent.click(cell(/^lunes, 4 de enero, 14:00/), { detail: 1 });
        expect(summary()).toContain("de 11:00 am a 2:30 pm");
    });
    it("blocks with taps, up to midnight", async () => {
        await open();
        await userEvent.click(cell(/^martes, 5 de enero, 22:00/));
        expect(summary()).toContain("de 10:00 pm a 10:30 pm");
        await userEvent.click(cell(/^martes, 5 de enero, 23:30/));
        expect(summary()).toContain("de 10:00 pm a medianoche");
        await userEvent.click(send());
        expect(apiPost).toHaveBeenCalledWith(endpoint, { startsAt: "2027-01-05T22:00", endsAt: "2027-01-06T00:00" });
    });
    it("blocks a whole day from its name, and refuses time already past", async () => {
        await open();
        await userEvent.click(cell(/^lunes, 4 de enero, 09:00/));
        expect(screen.getAllByRole("status").some(item => item.textContent?.includes("ya pasó"))).toBe(true);
        await userEvent.selectOptions(list("Desde"), "480");
        await userEvent.click(send());
        const alert = screen.getByRole("alert");
        expect(alert.textContent).toContain("después de la hora actual");
        expect(document.activeElement).toBe(alert);
        await userEvent.click(cell(/^Bloquear todo el día, viernes, 8 de enero/));
        expect(cell(/^Día completo$/).getAttribute("aria-pressed")).toBe("true");
        expect(summary()).toContain("el viernes 8 de enero, todo el día");
        await userEvent.click(send());
        expect(apiPost).toHaveBeenCalledExactlyOnceWith(endpoint, { startsAt: "2027-01-08T00:00", endsAt: "2027-01-09T00:00" });
    });
    it("picks the date in the panel and takes the calendar there", async () => {
        await open();
        await userEvent.click(cell(/^Día completo$/));
        const date = screen.getByRole("button", { name: /^Fecha lun/ });
        await userEvent.click(date);
        expect((cell(/^domingo, 3 de enero de 2027/) as HTMLButtonElement).disabled).toBe(true);
        await userEvent.click(cell(/^miércoles, 20 de enero de 2027/));
        expect(document.activeElement).toBe(date);
        expect(summary()).toContain("el miércoles 20 de enero, todo el día");
        expect(await screen.findByRole("button", { name: /^miércoles, 20 de enero, 12:00/ })).toBeTruthy();
        await userEvent.click(cell(/^Día$/));
        expect(screen.queryByRole("button", { name: /^jueves, 21 de enero, 12:00/ })).toBeNull();
    });
    it("blocks a holiday period with the first and last day, across months, through a failed refresh", async () => {
        await open();
        await userEvent.click(cell(/^Vacaciones$/));
        expect(send().disabled).toBe(true);
        expect((screen.getByRole("button", { name: "domingo, 3 de enero" }) as HTMLButtonElement).disabled).toBe(true);
        await userEvent.click(cell(/^jueves, 28 de enero/));
        scheduleFails = true;
        await userEvent.click(cell(/^mes siguiente$/));
        const alert = await screen.findByRole("alert");
        scheduleFails = false;
        await userEvent.click(within(alert).getByRole("button", { name: "Reintentar" }));
        await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
        await userEvent.click(await screen.findByRole("button", { name: "martes, 2 de febrero" }));
        expect(summary()).toContain("del jueves 28 de enero al martes 2 de febrero");
        expect(summary()).toContain("Duración: 6 días");
        await userEvent.click(send());
        expect(apiPost).toHaveBeenCalledWith(endpoint, { startsAt: "2027-01-28T00:00", endsAt: "2027-02-03T00:00" });
    });
    it("keeps the draft when the server fails, and asks before leaving it", async () => {
        await open();
        await userEvent.click(cell(/^Bloquear todo el día, viernes/));
        vi.mocked(apiPost).mockResolvedValueOnce(failure("Fallo QA"));
        await userEvent.click(send());
        expect((await screen.findByRole("alert")).textContent).toBe("Fallo QA");
        expect(summary()).toContain("el viernes 8 de enero");
        await userEvent.click(cell(/^Cancelar$/));
        await userEvent.click(await screen.findByRole("button", { name: /^Descartar/ }));
        expect(screen.getByRole("region", { name: "Agenda" })).toBeTruthy();
    });
    it("leaves with Escape when nothing was chosen", async () => {
        await open();
        fireEvent.keyDown(cell(/^martes, 5 de enero, 12:00/), { key: "Escape" });
        expect(screen.getByRole("region", { name: "Agenda" })).toBeTruthy();
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("removes a block from its hours, once, and keeps it when the server fails", async () => {
        blocks = [{ id: 12, startsAt: "2027-01-06T18:00:00Z", endsAt: "2027-01-06T21:00:00Z" }];
        await open();
        expect(screen.getByText(/Toca un bloque rojo para quitarlo/)).toBeTruthy();
        const striped = await screen.findAllByRole("button", { name: /^miércoles, 6 de enero.*Bloqueo configurado/ });
        expect(striped).toHaveLength(6);
        expect(striped[0].closest("td")!.querySelector(".bg-blocked-100")).toBeTruthy();
        expect(striped[0].closest("td")!.querySelector("svg.lucide-ban")).toBeTruthy();
        vi.mocked(apiDelete).mockResolvedValueOnce(failure("Fallo QA"));
        await userEvent.click(striped[1]);
        expect(words(screen.getByRole("alertdialog"))).toContain("el miércoles 6 de enero, de 12:00 pm a 3:00 pm");
        await confirm("Quitar bloqueo");
        const alert = await screen.findByRole("alert");
        expect(alert.textContent).toBe("Fallo QA");
        expect(document.activeElement).toBe(alert);
        let finish!: (result: ApiResult<unknown>) => void;
        vi.mocked(apiDelete).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        const button = within(screen.getByRole("alertdialog")).getByRole("button", { name: "Quitar bloqueo" });
        fireEvent.click(button); fireEvent.click(button);
        expect(apiDelete).toHaveBeenCalledTimes(2);
        expect(apiDelete).toHaveBeenLastCalledWith(`${endpoint}&id=12`);
        fireEvent(screen.getByRole("alertdialog"), new Event("cancel", { cancelable: true }));
        expect(screen.getByRole("alertdialog")).toBeTruthy();
        blocks = [];
        finish(ok(null));
        expect(await screen.findByText(/^Bloqueo quitado: el miércoles 6 de enero/)).toBeTruthy();
        expect(panel()).toBeTruthy();
    });
    it("removes a block from the day chosen in the calendar", async () => {
        blocks = [{ id: 13, startsAt: "2027-01-04T06:00:00Z", endsAt: "2027-01-09T06:00:00Z" }];
        await open(false);
        await userEvent.click(await screen.findByRole("button", { name: /^Quitar bloqueo, / }));
        expect(screen.getByRole("alertdialog").textContent).toContain("del lunes 4 al viernes 8 de enero");
        await confirm("Quitar bloqueo");
        expect(apiDelete).toHaveBeenCalledExactlyOnceWith(`${endpoint}&id=13`);
    });
});
