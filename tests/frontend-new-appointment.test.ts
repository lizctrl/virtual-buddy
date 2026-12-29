// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import CreateLayer from "@/app/components/calendar/CreateLayer";
import NewAppointmentDrawer from "@/app/components/dashboard/new-appointment/NewAppointmentDrawer";
import { slotFor, type AppointmentStart } from "@/app/components/dashboard/new-appointment/new-appointment";
import { filterBusinessEvents, noOriginFilters } from "@/app/components/dashboard/personal-appointment-filter";
import type { Appointment } from "@/app/components/dashboard/agenda-events";
import { Swal } from "@/app/components/ui/swal";
import { apiGet, apiPost } from "@/app/lib/api/client";
import { calendarInstant } from "@/app/lib/calendar";
import type { BookingSlot } from "@/app/lib/flexible-schedule";
import type { OwnedBusiness } from "@/app/lib/owned-businesses";
import { accept, ask, press } from "./helpers/alerts";

vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn() }));
const ok = (data: unknown) => ({ ok: true as const, data, message: "" }) as never;
const failed = (status: number, message: string) => ({ ok: false, status, message, code: null, data: null }) as never;
const day = "2027-01-12";
const slotAt = (hour: string, minutes = 30, id: number | null = null) => {
    const startsAt = calendarInstant(day, hour);
    return { id, startsAt: startsAt.toISOString(), endsAt: new Date(+startsAt + minutes * 60_000).toISOString(), durationMinutes: minutes, venue: { id: 4, name: "Local" }, mode: "INTERVALS", remaining: 1, capacity: 1 } as unknown as BookingSlot;
};
const services = [{ id: 1, state: true, name: "Corte", durationMinutes: 30, priceAmount: "12000", currency: "CRC" }, { id: 2, state: true, name: "Tinte", durationMinutes: 60, priceAmount: null, currency: null }];
let slots: Record<number, BookingSlot[]>, recent: (number | null)[];
const onClose = vi.fn(), onCreated = vi.fn(), onView = vi.fn();
const saved = (notified: boolean) => ok({ appointment: { id: 77, dueDate: slotAt("10:00").startsAt, endsAt: null, status: "confirmed" }, notified, email: null });
const open = (start: AppointmentStart = {}) => render(createElement(NewAppointmentDrawer, { business: { id: 7, name: "Barbería QA" } as OwnedBusiness, ownerId: 3, start, onClose, onCreated, onView }));
const drawer = () => screen.getByRole("dialog", { name: "Nueva cita" });
const submit = () => userEvent.click(within(drawer()).getByRole("button", { name: "Agendar cita" }));
const popup = async (title: string) => { await waitFor(() => expect(Swal.getTitle()?.textContent).toBe(title)); return Swal.getPopup()!; };
const slotCalls = () => vi.mocked(apiGet).mock.calls.filter(([url]) => String(url).includes("/slots")).length;

beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
});
beforeEach(() => {
    vi.clearAllMocks();
    recent = [];
    slots = { 1: [slotAt("10:00"), slotAt("10:30"), slotAt("15:00")], 2: [slotAt("15:00", 60)] };
    vi.mocked(apiPost).mockReset();
    vi.mocked(apiGet).mockReset().mockImplementation(async url => {
        const slot = /service\/(\d+)\/slots/.exec(url);
        if (slot) return ok({ slots: slots[Number(slot[1])] });
        if (url.includes("/appointment?")) return ok({ appointments: recent.map(userId => ({ userId })) });
        if (url.includes("/clients")) return ok({ clients: [{ id: 5, name: "Ana", last_name: "Pérez", email: "ana@qa.test", block: null }, { id: 6, name: "Beto", last_name: "Mora", email: "beto@qa.test", block: { reason: null } }], external: [{ id: 8, name: "Carla Soto", phone: "88881234", email: null }] });
        if (url.includes("/catalog")) return ok({ catalogs: [{ id: 1, name: "C", services }], services, pagination: { hasNextPage: false } });
        throw Error(`Unexpected request ${url}`);
    });
});
afterEach(() => { Swal.close(); cleanup(); document.body.innerHTML = ""; });

async function pickService(id: number) {
    await userEvent.selectOptions(await screen.findByRole("combobox", { name: "Servicio" }), String(id));
}

describe("new appointment drawer", () => {
    it("books a registered client at the hour pressed on the agenda, once", async () => {
        open({ day, start: 600 });
        await screen.findByRole("combobox", { name: "Servicio" });
        expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Nueva cita" }));
        await userEvent.type(screen.getByRole("searchbox", { name: "Buscar cliente" }), "perez");
        await userEvent.click(screen.getByRole("button", { name: /Ana Pérez/ }));
        await pickService(1);
        await waitFor(() => expect(within(drawer()).getByRole("button", { name: /^Hora/ }).textContent).toContain("10:00"));
        expect(drawer().textContent).toMatch(/12.?000/);
        expect(within(drawer()).getByRole("status", { name: "Duración" }).textContent).toBe("30 minutos");
        expect(drawer().querySelector("footer")!.textContent).toMatch(/Corte · Ana Pérez.*10:00.*30 minutos/);
        let answer!: (value: never) => void;
        vi.mocked(apiPost).mockReturnValue(new Promise(resolve => { answer = resolve; }) as never);
        await submit();
        const ask = await popup("¿Agendar esta cita?");
        expect(ask.textContent).toContain("Ana Pérez");
        expect(apiPost).not.toHaveBeenCalled();
        fireEvent.click(Swal.getConfirmButton()!);
        fireEvent.click(Swal.getConfirmButton()!);
        await waitFor(() => expect(apiPost).toHaveBeenCalledTimes(1));
        expect(onCreated).not.toHaveBeenCalled();
        expect(apiPost).toHaveBeenCalledWith("/api/v1/business/7/appointments", { serviceId: 1, dueDate: slotAt("10:00").startsAt, venueId: 4, client: { type: "account", userId: 5 }, notify: true });
        answer(saved(true));
        const done = await popup("¡Cita agendada correctamente!");
        expect(done.textContent).toContain("El cliente ha recibido una notificación.");
        expect(onCreated).toHaveBeenCalledTimes(1);
        fireEvent.click(Swal.getCancelButton()!);
        await waitFor(() => expect(onView).toHaveBeenCalledWith(day, 77));
        expect(onClose).not.toHaveBeenCalled();
    });

    it("registers an external client with origin and note, and never claims a notice", async () => {
        open({ day, start: 600 });
        await userEvent.click(screen.getByRole("radio", { name: /Cliente externo/ }));
        expect(screen.queryByRole("switch", { name: "Notificar al cliente" })).toBeNull();
        await pickService(1);
        const book = within(drawer()).getByRole("button", { name: "Agendar cita" }) as HTMLButtonElement;
        await screen.findByText("Para agendar falta el nombre del cliente.");
        expect(book.disabled).toBe(true);
        await userEvent.type(screen.getByRole("textbox", { name: "Nombre del cliente" }), "Diego Ruiz");
        const phone = screen.getByRole("textbox", { name: /Teléfono/ });
        await userEvent.type(phone, "8888");
        expect(screen.queryByText("Revisa el teléfono.")).toBeNull();
        await userEvent.tab();
        expect(screen.getByText("Revisa el teléfono.")).toBeTruthy();
        expect(book.disabled).toBe(true);
        await userEvent.type(phone, " 0000");
        expect(book.disabled).toBe(false);
        await userEvent.click(screen.getByText("Información adicional"));
        await userEvent.click(screen.getByRole("radio", { name: "WhatsApp" }));
        await userEvent.type(screen.getByRole("textbox", { name: "Agregar nota interna" }), "Prefiere tarde");
        vi.mocked(apiPost).mockResolvedValue(saved(false));
        await submit();
        expect((await popup("¿Agendar esta cita?")).textContent).toContain("no le enviará avisos");
        fireEvent.click(Swal.getConfirmButton()!);
        const done = await popup("¡Cita agendada correctamente!");
        expect(done.textContent).toContain("WhatsApp");
        expect(done.textContent).not.toMatch(/notificación|correo|Prefiere tarde/);
        expect(vi.mocked(apiPost).mock.calls[0][1]).toMatchObject({ client: { type: "external", name: "Diego Ruiz", phone: "8888 0000" }, source: "WHATSAPP", internalNote: "Prefiere tarde" });
        expect(vi.mocked(apiPost).mock.calls[0][1]).not.toHaveProperty("notify");
    });

    it("keeps the form and asks for the hours again when someone takes the time", async () => {
        open({ day, start: 600, client: { type: "external", id: 8, name: "Carla Soto" } });
        await pickService(1);
        await screen.findByText(/Corte · Carla Soto/);
        await submit();
        await popup("¿Agendar esta cita?");
        const before = slotCalls();
        slots[1] = [slotAt("15:00")];
        vi.mocked(apiPost).mockResolvedValue(failed(409, "Este horario ya no está disponible. Elige otro."));
        fireEvent.click(Swal.getConfirmButton()!);
        expect(await accept("No pudimos agendar la cita")).toContain("Este horario ya no está disponible. Elige otro.");
        await waitFor(() => expect(slotCalls()).toBe(before + 1));
        expect(within(drawer()).getByText("Carla Soto")).toBeTruthy();
        // The hours left open by themselves, so choosing another one is a single step.
        await userEvent.click(await within(drawer()).findByRole("radio", { name: /3:00/ }));
        await waitFor(() => expect((within(drawer()).getByRole("button", { name: "Agendar cita" }) as HTMLButtonElement).disabled).toBe(false));
        expect(onCreated).not.toHaveBeenCalled();
    });

    it("stays in the summary to retry after a server failure", async () => {
        open({ day, start: 600, client: { type: "external", id: 8, name: "Carla Soto" } });
        await pickService(1);
        await screen.findByText(/Corte · Carla Soto/);
        await submit();
        await popup("¿Agendar esta cita?");
        vi.mocked(apiPost).mockResolvedValueOnce(failed(503, "El servicio no está disponible temporalmente.")).mockResolvedValueOnce(saved(false));
        fireEvent.click(Swal.getConfirmButton()!);
        await waitFor(() => expect(Swal.getValidationMessage()?.textContent).toContain("no está disponible temporalmente"));
        expect(onCreated).not.toHaveBeenCalled();
        fireEvent.click(Swal.getConfirmButton()!);
        await popup("¡Cita agendada correctamente!");
        expect(onCreated).toHaveBeenCalledTimes(1);
    });

    it("rechecks the hour when the service changes and never treats a missing price as free", async () => {
        open({ day, start: 600 });
        await pickService(1);
        await screen.findByText(/10:00.*10:30/);
        await pickService(2);
        await screen.findByText("Sin precio configurado");
        expect(await screen.findByText(/no hay espacio para este servicio|no está libre para este servicio/)).toBeTruthy();
        expect(drawer().textContent).not.toContain("Gratis");
    });

    it("finds an unknown account only with the whole email, and offers the external path", async () => {
        open();
        await screen.findByRole("combobox", { name: "Servicio" });
        const search = screen.getByRole("searchbox", { name: "Buscar cliente" });
        await userEvent.type(search, "beto");
        expect((screen.getByRole("button", { name: /Beto Mora/ }) as HTMLButtonElement).disabled).toBe(true);
        await userEvent.clear(search);
        await userEvent.type(search, "nora@");
        expect(screen.queryByRole("button", { name: "Buscar cuenta con ese correo" })).toBeNull();
        await userEvent.type(search, "qa.test");
        expect(apiPost).not.toHaveBeenCalled();
        vi.mocked(apiPost).mockResolvedValue(ok({ client: null }));
        await userEvent.click(screen.getByRole("button", { name: "Buscar cuenta con ese correo" }));
        await userEvent.click(await screen.findByRole("button", { name: "Registrar como cliente externo" }));
        expect((screen.getByRole("textbox", { name: /Correo/ }) as HTMLInputElement).value).toBe("nora@qa.test");
    });

    it("offers up to three recent accounts, without blocked, external or repeated people, and folds after choosing", async () => {
        recent = [6, null, 5, 5, 99];
        open();
        const list = await screen.findByRole("list", { name: "Clientes recientes" });
        expect(within(list).getAllByRole("button")).toHaveLength(1);
        const url = new URL(String(vi.mocked(apiGet).mock.calls.find(([path]) => String(path).includes("/appointment?"))![0]), "http://test");
        expect(Object.fromEntries(url.searchParams)).toMatchObject({ ownerId: "3", businessId: "7" });
        await userEvent.click(within(list).getByRole("button", { name: /Ana Pérez/ }));
        expect(screen.queryByRole("list", { name: "Clientes recientes" })).toBeNull();
        expect(screen.queryByRole("searchbox")).toBeNull();
        expect(screen.getByRole("button", { name: "Cambiar cliente: Ana Pérez" })).toBeTruthy();
    });

    it("keeps the hour visible but closed until there is a service, then proposes the first free day", async () => {
        open();
        const hour = () => within(drawer()).getByRole("button", { name: /^Hora/ }) as HTMLButtonElement;
        await screen.findByText("Elige un servicio primero.");
        expect(hour().disabled).toBe(true);
        await pickService(1);
        await waitFor(() => expect(hour().getAttribute("aria-expanded")).toBe("true"));
        expect(within(drawer()).getByRole("button", { name: /^Fecha/ }).textContent).toContain("12 ene");
        // Proposing a day never chooses the hour.
        expect(hour().textContent).toContain("Elegir horario");
        await userEvent.keyboard("{Escape}");
        expect(hour().getAttribute("aria-expanded")).toBe("false");
        expect(onClose).not.toHaveBeenCalled();
    });

    it("asks before discarding what was written", async () => {
        open();
        await userEvent.click(screen.getByRole("radio", { name: /Cliente externo/ }));
        await userEvent.type(screen.getByRole("textbox", { name: "Nombre del cliente" }), "Eva");
        await userEvent.click(within(drawer()).getByRole("button", { name: "Cancelar" }));
        expect(onClose).not.toHaveBeenCalled();
        await ask(/^¿Descartar/);
        await press("Seguir editando");
        expect((screen.getByRole("textbox", { name: "Nombre del cliente" }) as HTMLInputElement).value).toBe("Eva");
        expect(onClose).not.toHaveBeenCalled();
    });
});

describe("start from the agenda", () => {
    it("fits a dragged period and explains when it does not", () => {
        const list = [slotAt("10:00"), slotAt("10:45"), slotAt("15:00", 60)];
        expect(slotFor(list, { day, start: 600 }).slot).toBe(list[0]);
        expect(slotFor(list, { day, start: 630 }).slot).toBe(list[1]);
        expect(slotFor(list, { day, start: 870, end: 960 }).slot).toBe(list[2]);
        expect(slotFor(list, { day, start: 900, end: 930 })).toMatchObject({ slot: null, notice: expect.stringContaining("no cabe") });
        expect(slotFor(list, { day, start: 1200 }).slot).toBeNull();
        expect(slotFor(list, { day: "2027-01-13", start: 600 }).notice).toContain("no tiene horas libres");
        expect(slotFor(list, { day })).toEqual({ slot: null, notice: "" });
    });
    it("presses and drags only over free time", () => {
        const onCreate = vi.fn();
        const blocks = [{ id: 1, startsAt: calendarInstant(day, "12:00").toISOString(), endsAt: calendarInstant(day, "13:00").toISOString() }] as never;
        const { container } = render(createElement(CreateLayer, { day, minuteHeight: 1, blocks, onCreate }));
        const layer = container.querySelector("[data-create-layer]")!;
        const at = (type: string, y: number) => fireEvent(layer, Object.assign(new MouseEvent(type, { bubbles: true, clientY: y, button: 0 }), { pointerType: "mouse", pointerId: 1 }));
        at("pointerdown", 605); at("pointerup", 605);
        expect(onCreate).toHaveBeenLastCalledWith(day, 600);
        at("pointerdown", 605); at("pointermove", 665); at("pointerup", 665);
        expect(onCreate).toHaveBeenLastCalledWith(day, 600, 690);
        at("pointerdown", 670); at("pointermove", 800); at("pointerup", 800);
        expect(onCreate).toHaveBeenLastCalledWith(day, 660, 720);
        onCreate.mockClear();
        at("pointerdown", 730); at("pointerup", 730);
        expect(onCreate).not.toHaveBeenCalled();
        // A finger scrolls the agenda: only a tap starts an appointment.
        fireEvent(layer, Object.assign(new MouseEvent("pointerdown", { bubbles: true, clientY: 605 }), { pointerType: "touch", pointerId: 2 }));
        expect(onCreate).not.toHaveBeenCalled();
        fireEvent(layer, Object.assign(new MouseEvent("click", { bubbles: true, clientY: 605 }), { pointerType: "touch" }));
        expect(onCreate).toHaveBeenCalledWith(day, 600);
    });
    it("filters by author, channel and kind of client without mixing them", () => {
        const row = (id: number, extra: object) => ({ id, status: "confirmed", dueDate: slotAt("10:00").startsAt, service: { name: "Corte" }, userId: 5, user: { name: "Ana", last_name: "Mora" }, ...extra }) as unknown as Appointment;
        const rows = [row(1, { origin: "CLIENT_SELF_SERVICE" }), row(2, { origin: "OWNER_MANUAL", bookingSource: "WHATSAPP" }), row(3, { origin: "OWNER_MANUAL", userId: null, user: null, externalClientId: 8, externalClient: { name: "Carla" } }), row(4, { origin: "UNKNOWN" })];
        const ids = (filters: object) => filterBusinessEvents(rows, "", "all", { ...noOriginFilters, ...filters }).map(item => item.id);
        expect(ids({})).toEqual([1, 2, 3, 4]);
        expect(ids({ author: "client" })).toEqual([1]);
        expect(ids({ author: "business" })).toEqual([2, 3]);
        expect(ids({ source: "VIRTUAL_BUDDY" })).toEqual([1]);
        expect(ids({ source: "unknown" })).toEqual([3, 4]);
        expect(ids({ client: "external" })).toEqual([3]);
        expect(filterBusinessEvents(rows, "carla", "all").map(item => item.id)).toEqual([3]);
    });
});
