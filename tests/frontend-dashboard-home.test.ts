// @vitest-environment jsdom
import { createElement, useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import BusinessDashboard from "@/app/components/dashboard/home/BusinessDashboard";
import { apiDelete, apiGet, apiPatch, apiPut, apiUpload } from "@/app/lib/api/client";
import { defaultDashboard, type DashboardSettings, type WidgetId } from "@/app/lib/dashboard-layout";
import type { OwnedBusiness } from "@/app/lib/owned-businesses";
import type { OwnerOverview } from "@/app/lib/owner-overview-types";

vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPut: vi.fn(), apiPatch: vi.fn(), apiDelete: vi.fn(), apiUpload: vi.fn() }));
vi.mock("@/app/lib/image-file", async original => ({ ...await original<object>(), optimizeImage: vi.fn(async () => new Blob(["x"], { type: "image/webp" })) }));
const ok = (data: unknown) => ({ ok: true as const, data, message: "" }) as never;
const failed = (message: string) => ({ ok: false, status: 503, message, code: null, data: null }) as never;
const none = { totals: [], bookings: 0, missingPrices: 0 };
const base: OwnerOverview = {
    metrics: { clients: { today: 0, week: 0, month: 12 }, revenue: { today: none, month: { totals: [{ currency: "CRC", amount: "1063000" }], bookings: 9, missingPrices: 6 } }, windows: { today: { from: "", to: "" }, week: { from: "", to: "" }, month: { from: "", to: "" } } },
    previous: { today: 4, clients: 9, revenue: { totals: [{ currency: "CRC", amount: "900000" }], bookings: 3, missingPrices: 0 } }, attention: { withoutHours: { total: 0, names: [] }, blocked: 0 },
    business: { id: 7, name: "Estudio QA", pilotAccess: true }, period: { from: "2026-12-01", to: "2027-01-01", timezone: "America/Costa_Rica" },
    sources: [],
    counts: { today: 0, upcoming: 3, reservations: 9, cancelled: 1, pending: 0, catalogs: 1, services: 2, clients: 12 },
    appointments: [], todayAppointments: [], nextDay: null, activity: [], subscription: null, canAcceptBookings: true, automation: { autonomous: 0, measured: 0, unknown: 0, percentage: null }, unavailable: []
};
const at = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
const visit = (id: number, minutes: number, status = "confirmed") => ({ id, service: `Servicio ${id}`, client: `Cliente ${id}`, dueDate: at(minutes), endsAt: at(minutes + 30), status });
let data = base, settings: DashboardSettings, version = 0;
const visible = (...ids: WidgetId[]) => ({ ...defaultDashboard(), widgets: defaultDashboard().widgets.map(widget => ({ ...widget, visible: ids.includes(widget.id) })) });

beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
    URL.createObjectURL = vi.fn(() => `blob:${++version}`); URL.revokeObjectURL = vi.fn();
});
beforeEach(() => {
    vi.clearAllMocks();
    data = base; settings = defaultDashboard();
    vi.mocked(apiGet).mockReset().mockImplementation(async url => {
        if (url.includes("/owner/overview?")) return ok(data);
        if (url.includes("/owner/dashboard?")) return ok({ settings });
        if (url.includes("/business-schedule?")) return ok({ entries: [], weekly: [], dated: [], blocks: [], venues: [] });
        if (url.includes("/appointment?")) return ok({ appointments: [], pagination: { hasNextPage: false } });
        throw Error(`Unexpected request ${url}`);
    });
    vi.mocked(apiPut).mockReset().mockImplementation(async (_url, body) => ok({ settings: body }));
    vi.mocked(apiPatch).mockReset().mockImplementation(async (_url, body) => ok(body));
    vi.mocked(apiUpload).mockReset().mockResolvedValue(ok({ version: "v1" }));
    vi.mocked(apiDelete).mockReset().mockResolvedValue(ok({ version: null }));
});
afterEach(cleanup);

// Each case uses its own business: the page remembers the last design per business.
let nextId = 100;
function open(extra: Partial<OwnedBusiness> = {}, names: { onAction?: () => void; userName?: string | null; onSelect?: () => void } = {}) {
    const id = nextId++;
    const drafts = vi.fn();
    function Page() {
        const [business, setBusiness] = useState<OwnedBusiness>({ id, name: "Estudio QA", cantonCode: 101, ...extra } as OwnedBusiness);
        return createElement(BusinessDashboard, {
            business, businesses: [business, { id: 9, name: "Segundo QA" } as OwnedBusiness], user: { id: 1, name: names.userName === undefined ? "Lizbeth" : names.userName },
            onSelect: names.onSelect ?? vi.fn(), onAction: names.onAction ?? vi.fn(), onBusinessChange: fields => setBusiness(current => ({ ...current, ...fields })), onDraftStateChange: drafts
        });
    }
    return { ...render(createElement(Page)), id, drafts };
}
const region = (name: string | RegExp) => screen.findByRole("region", { name });
const customize = async () => {
    const button = await screen.findByRole("button", { name: "Personalizar dashboard" });
    await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
    await userEvent.click(button);
    return screen.getByRole("dialog", { name: "Personaliza tu dashboard" });
};
const cards = () => [...document.querySelectorAll<HTMLElement>("[data-sort-group=grid]")].map(item => item.dataset.sortId);

describe("home of a business", () => {
    it("greets the person, names the business and shows only real figures", async () => {
        const onAction = vi.fn();
        open({}, { onAction });
        expect((await screen.findByRole("heading", { level: 2, name: /^¡(Buenos|Buenas) .+, Lizbeth!$/ }))).toBeTruthy();
        expect(screen.getByText(/Aquí tienes un resumen de Estudio QA/)).toBeTruthy();
        const revenue = await region("Ingresos estimados del mes");
        expect(await within(revenue).findByText("₡1 063 000")).toBeTruthy(); expect(within(revenue).getByText("Faltan los precios de 6 citas")).toBeTruthy(); expect(within(revenue).getByText("Mes anterior: ₡900 000")).toBeTruthy();
        expect(within(await region("Clientes activos")).getByText("12")).toBeTruthy();
        expect(screen.getByText("Negocio activo")).toBeTruthy(); expect(screen.getByRole("heading", { name: /^Pendientes: ?¡Todo al día!$/ })).toBeTruthy(); expect(screen.getByText("No tienes citas para hoy.")).toBeTruthy();
        await userEvent.click(within(revenue).getByRole("button", { name: /ver estadísticas/ }));
        await userEvent.click(screen.getByRole("button", { name: "Ver agenda" }));
        await userEvent.click(screen.getByRole("button", { name: "Crear servicio" }));
        expect(onAction.mock.calls).toEqual([["statistics"], ["appointments"], ["catalogs"]]);
        // Hidden widgets ask for nothing, and the ones that share data ask once.
        const urls = vi.mocked(apiGet).mock.calls.map(([url]) => url);
        expect(urls.some(url => url.includes("/insights?"))).toBe(false);
        expect(urls.filter(url => url.includes("/overview?"))).toHaveLength(1);
    });
    it("greets without a name and switches business from the banner", async () => {
        const onSelect = vi.fn();
        open({}, { userName: " ", onSelect });
        expect(await screen.findByRole("heading", { name: /^¡(Buenos días|Buenas tardes|Buenas noches)!$/ })).toBeTruthy();
        await userEvent.selectOptions(screen.getByRole("combobox", { name: "Cambiar de negocio" }), "Segundo QA");
        expect(onSelect).toHaveBeenCalledWith(9);
    });
    it("lists each real issue with its action", async () => {
        data = { ...base, canAcceptBookings: false, counts: { ...base.counts, pending: 2 }, attention: { withoutHours: { total: 4, names: ["Cejas", "Color", "Corte"] }, blocked: 1 } };
        const onAction = vi.fn();
        open({ cantonCode: null }, { onAction });
        const card = await region(/^Pendientes/);
        await within(card).findByText("Reservas nuevas en pausa");
        const rows = within(card).getAllByRole("button");
        expect(rows.map(row => row.textContent)).toEqual(["Reservas nuevas en pausaVer suscripción.", "1 cita con conflicto de horarioRevisar cita.", "2 reservas por confirmarResponder solicitudes.", "4 servicios sin disponibilidadConfigurar horarios.", "Ubicación del negocio pendienteCompletar información."]);
        expect(within(card).getByRole("heading").textContent).toBe("Pendientes: 5");
        for (const row of rows) await userEvent.click(row);
        expect(onAction.mock.calls).toEqual([["subscription"], ["reservations"], ["reservations"], ["availability"], ["location"]]);
        expect(screen.getByText("Reservas en pausa")).toBeTruthy();
    });
    it("opens the whole appointment, cancels it with a reason and keeps the result while the list refreshes", async () => {
        settings = visible("agenda");
        const row = visit(3, 1);
        data = { ...base, todayAppointments: [row], counts: { ...base.counts, today: 1 } };
        const full = { ...row, userId: 11, serviceId: 2, service: { name: "Corte", catalog: { business: { id: 7, name: "Estudio QA" } } }, user: { name: "Ana", last_name: "QA", email: "ana@qa.test", phone: "8888-0000" }, description: "Alergia al tinte" };
        const usual = vi.mocked(apiGet).getMockImplementation()!;
        vi.mocked(apiGet).mockImplementation(async url => url.includes("/clients") ? ok({ clients: [{ id: 11, block: null }] }) : url.includes("/appointment?") ? ok({ appointments: [full] }) : usual(url));
        vi.mocked(apiPut).mockImplementation(async () => { data = base; return ok({ appointment: { status: "cancelled" }, email: "accepted" }); });
        open();
        const item = await screen.findByRole("button", { name: /Servicio 3/ });
        expect(within(item).getByText("Próxima")).toBeTruthy();
        await userEvent.click(item);
        const dialog = await screen.findByRole("dialog");
        for (const text of ["8888-0000", "Alergia al tinte"]) expect(within(dialog).getByText(text)).toBeTruthy();
        await userEvent.click(within(dialog).getByRole("button", { name: "Cancelar cita" }));
        await userEvent.type(within(dialog).getByLabelText("Motivo de la cancelación"), "Emergencia");
        await userEvent.click(within(dialog).getByRole("button", { name: "Sí, cancelar cita" }));
        await within(dialog).findByText(/Cancelaste la cita de Ana QA/);
        expect(apiPut).toHaveBeenCalledExactlyOnceWith("/api/v1/appointment/3", { status: "cancelled", reason: "Emergencia" });
    });
    it("explains a failure in the widget and retries", async () => {
        settings = visible("today", "clients");
        const usual = vi.mocked(apiGet).getMockImplementation()!;
        let down = true;
        vi.mocked(apiGet).mockImplementation(async url => down && url.includes("/overview?") ? failed("Sin servicio") : usual(url));
        open();
        expect(await screen.findAllByText("Sin servicio")).toHaveLength(2);
        down = false;
        await userEvent.click(screen.getAllByRole("button", { name: "Reintentar" })[0]);
        expect(await within(await region("Clientes activos")).findByText("12")).toBeTruthy();
    });
});

describe("customizing", () => {
    it("previews, reorders with the keyboard, saves once and keeps the public data untouched", async () => {
        const { id } = open();
        const drawer = await customize();
        expect((within(drawer).getByRole("button", { name: "Guardar cambios" }) as HTMLButtonElement).disabled).toBe(true);
        const before = cards();
        expect(within(drawer).getByText("9 tarjetas visibles")).toBeTruthy();
        await userEvent.click(within(drawer).getByRole("switch", { name: "Mostrar Clientes activos" }));
        expect(within(drawer).getByText("8 tarjetas visibles")).toBeTruthy();
        expect(cards()).toEqual(before.filter(item => item !== "clients"));
        const handle = within(drawer).getByRole("button", { name: /^Mover Citas de hoy/ });
        handle.focus();
        await userEvent.keyboard("{ArrowDown}");
        expect(cards().slice(0, 2)).toEqual(["upcoming", "today"]);
        expect(document.activeElement).toBe(within(drawer).getByRole("button", { name: /^Mover Citas de hoy/ }));
        await userEvent.click(within(drawer).getByRole("tab", { name: "Apariencia" }));
        await userEvent.click(within(drawer).getByRole("radio", { name: "Morado" }));
        await userEvent.click(within(drawer).getByRole("button", { name: "Guardar cambios" }));
        await screen.findByText("Dashboard guardado.");
        expect(screen.queryByRole("dialog")).toBeNull();
        expect(apiPut).toHaveBeenCalledExactlyOnceWith(`/api/v1/owner/dashboard?businessId=${id}`, expect.objectContaining({ accent: "morado" }));
        expect(apiPatch).not.toHaveBeenCalled(); expect(apiUpload).not.toHaveBeenCalled();
        expect(cards()).toHaveLength(8); expect(screen.queryByRole("button", { name: /^Opciones de/ })).toBeNull();
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Personalizar dashboard" })));
    });
    it("adds a widget once from the catalog and restores the original design", async () => {
        open();
        const drawer = await customize();
        await userEvent.click(within(drawer).getByRole("button", { name: "Agregar tarjeta" }));
        await userEvent.click(within(drawer).getByRole("button", { name: "Agregar Cancelaciones" }));
        expect(cards().filter(item => item === "cancellations")).toHaveLength(1);
        expect(within(drawer).queryByRole("button", { name: "Agregar Cancelaciones" })).toBeNull();
        // Turning it off keeps it in the list, so it can be turned on again.
        await userEvent.click(within(drawer).getByRole("switch", { name: "Mostrar Cancelaciones" }));
        expect(cards()).not.toContain("cancellations");
        await userEvent.click(within(drawer).getByRole("switch", { name: "Mostrar Cancelaciones" }));
        await userEvent.click(within(drawer).getByRole("button", { name: "Restablecer diseño" }));
        expect(cards()).not.toContain("cancellations");
    });
    it("moves, resizes and hides from the menu of each widget", async () => {
        open();
        await customize();
        await userEvent.click(screen.getByRole("button", { name: "Opciones de Agenda de hoy" }));
        const menu = screen.getByRole("group", { name: "Opciones de Agenda de hoy" });
        expect(within(menu).queryByRole("button", { name: "Pequeña" })).toBeNull();
        await userEvent.click(within(menu).getByRole("button", { name: "Ancho completo" }));
        expect(document.querySelector<HTMLElement>("[data-sort-group=grid][data-sort-id=agenda]")!.style.getPropertyValue("--span")).toBe("12");
        await userEvent.click(screen.getByRole("button", { name: "Opciones de Agenda de hoy" }));
        await userEvent.click(screen.getByRole("button", { name: "Ocultar tarjeta" }));
        expect(cards()).not.toContain("agenda");
    });
    it("chooses an own colour and never touches the business identity when the design is reset", async () => {
        const { id } = open({ coverColor: "azul", logoVersion: "v9" });
        const drawer = await customize();
        await userEvent.click(within(drawer).getByRole("tab", { name: "Apariencia" }));
        expect(within(drawer).queryByRole("combobox")).toBeNull(); expect(within(drawer).queryByLabelText("Código del color propio")).toBeNull();
        await userEvent.click(within(drawer).getByRole("radio", { name: "Color propio" }));
        fireEvent.change(within(drawer).getByLabelText("Código del color propio"), { target: { value: "#ffcc00" } });
        expect(within(drawer).getByText(/Lo oscurecimos un poco/)).toBeTruthy();
        await userEvent.click(within(drawer).getByRole("button", { name: "Restablecer diseño" }));
        expect((within(drawer).getByRole("button", { name: "Guardar cambios" }) as HTMLButtonElement).disabled).toBe(true);
        expect(document.querySelector(`img[src="/api/v1/business/${id}/image/logo?v=v9"]`)).toBeTruthy(); expect(apiPatch).not.toHaveBeenCalled();
    });
    it("asks before losing changes and restores what was there", async () => {
        const { drafts } = open();
        const drawer = await customize();
        await userEvent.click(within(drawer).getByRole("switch", { name: "Mostrar Agenda de hoy" }));
        expect(drafts).toHaveBeenLastCalledWith({ dirty: true, busy: false });
        await userEvent.click(within(drawer).getByRole("button", { name: "Cancelar" }));
        await userEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: /Descartar/ }));
        expect(screen.queryByRole("dialog", { name: "Personaliza tu dashboard" })).toBeNull();
        expect(await region("Agenda de hoy")).toBeTruthy(); expect(apiPut).not.toHaveBeenCalled();
    });
    it("keeps the draft after a failure and retries only what is missing", async () => {
        vi.mocked(apiPatch).mockResolvedValueOnce(failed("Sin conexión."));
        const { id, container } = open({ coverColor: "azul" });
        const drawer = await customize();
        await userEvent.click(within(drawer).getByRole("tab", { name: "Identidad" }));
        const logo = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 0x1a, 10, ...Array(30).fill(0)])], "logo.png", { type: "image/png" });
        // Two files picked before the first one is read: neither replaces the other.
        for (const label of ["Subir logo", "Subir banner"]) fireEvent.change(within(drawer).getByLabelText(label, { selector: "input" }), { target: { files: [logo] } });
        await within(drawer).findByAltText("Vista previa de tu logo");
        await within(drawer).findByAltText("Vista previa de tu banner");
        await userEvent.click(within(drawer).getByRole("radio", { name: "Violeta" }));
        await userEvent.click(within(drawer).getByRole("button", { name: "Guardar cambios" }));
        expect((await within(drawer).findByRole("alert")).textContent).toContain("Ya se guardó el logo y el banner. Falta el resto: Sin conexión.");
        expect(screen.queryByText("Dashboard guardado.")).toBeNull();
        await userEvent.click(within(drawer).getByRole("button", { name: "Reintentar" }));
        await screen.findByText("Dashboard guardado.");
        expect(apiUpload).toHaveBeenCalledTimes(2); expect(apiPatch).toHaveBeenLastCalledWith(`/api/v1/business/${id}`, expect.objectContaining({ coverColor: "violeta", bannerStyle: "image" }));
        expect(container.querySelector(`img[src="/api/v1/business/${id}/image/logo?v=v1"]`)).toBeTruthy();
    });
    it("rejects a file that is not an image before sending anything", async () => {
        open();
        const drawer = await customize();
        await userEvent.click(within(drawer).getByRole("tab", { name: "Identidad" }));
        fireEvent.change(within(drawer).getByLabelText("Subir banner", { selector: "input" }), { target: { files: [new File(["<svg onload=x>".padEnd(60)], "a.png", { type: "image/png" })] } });
        expect((await within(drawer).findByRole("alert")).textContent).toBe("Elige una imagen JPG, PNG o WebP.");
        expect((within(drawer).getByRole("button", { name: "Guardar cambios" }) as HTMLButtonElement).disabled).toBe(true);
    });
    it("does not let an unread design be overwritten", async () => {
        const usual = vi.mocked(apiGet).getMockImplementation()!;
        vi.mocked(apiGet).mockImplementation(async url => url.includes("/owner/dashboard?") ? failed("Sin servicio.") : usual(url));
        open();
        await screen.findByText(/No se pudo cargar tu diseño/);
        expect((screen.getByRole("button", { name: "Personalizar dashboard" }) as HTMLButtonElement).disabled).toBe(true);
    });
});
