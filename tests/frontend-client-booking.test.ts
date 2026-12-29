// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ServiceDetailPage from "@/app/(app)/services/[id]/page";
import { Swal } from "@/app/components/ui/swal";
import { apiGet, apiPost, type ApiResult } from "@/app/lib/api/client";
import { press as answer } from "./helpers/alerts";

// Actual booking page/calendar; only session navigation and API transport are simulated.
// These checks do not prove database integrity, email delivery or remote authorization.
const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "22" }), useRouter: () => ({ push }) }));
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn() }));
const slot = { id: 11, startsAt: "2099-01-05T15:00:00.000Z", endsAt: "2099-01-05T15:30:00.000Z", durationMinutes: 30, mode: "EXACT", capacity: 1, remaining: 1, venue: { id: 4, name: "Sala QA", address: null, information: null } };
const options = { service: { id: 22, name: "Servicio QA", business: "Negocio QA", businessId: 7, coverColor: "violeta", durationMinutes: 30 }, slots: [slot] };
const ok = <T,>(data: T) => ({ ok: true as const, data, message: "Correcto" });
const fail = (status: number) => ({ ok: false as const, status, data: null, code: null, message: `Fallo QA ${status}` });
function deferred() {
    let resolve!: (result: ApiResult<unknown>) => void;
    const promise = new Promise<ApiResult<unknown>>(done => { resolve = done; });
    return { promise, resolve };
}
beforeEach(() => {
    // The page keeps its place in the address; each case starts clean.
    window.history.replaceState(null, "", "/");
    vi.clearAllMocks();
    HTMLElement.prototype.scrollIntoView = vi.fn();
    vi.mocked(apiGet).mockResolvedValue(ok(options));
});
afterEach(() => { Swal.close(); cleanup(); vi.restoreAllMocks(); });
async function setup() {
    render(createElement(ServiceDetailPage));
    await screen.findByRole("heading", { name: "Servicio QA" });
    await userEvent.click(screen.getByRole("radio"));
}
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
/** «Confirmar cita» de la fila; devuelve el diálogo que pregunta por la nota. */
async function ask() {
    await press("Confirmar cita");
    return screen.findByRole("dialog", { name: "¿Deseas agregar una nota?" });
}
async function openNote() {
    await ask();
    await press("Sí, agregar nota");
    const dialog = await screen.findByRole("dialog", { name: "Agrega tu nota" });
    return { dialog, note: within(dialog).getByRole("textbox") as HTMLTextAreaElement, confirm: within(dialog).getByRole("button", { name: "Confirmar cita" }) };
}
const booked = (extra = {}) => ok({ appointment: { id: 88, dueDate: slot.startsAt, endsAt: slot.endsAt, status: "confirmed", venue: slot.venue, ...extra }, email: "failed" });

describe("VB-94 client booking and recovery", () => {
    it("leads with the business, then the service, and offers its way back to the same catalog", async () => {
        const { container } = render(createElement(ServiceDetailPage));
        expect(await screen.findByRole("heading", { level: 1, name: "Negocio QA" })).toBeTruthy();
        expect(screen.getAllByRole("heading", { level: 2 }).map(item => item.textContent)).toEqual(["Servicio QA", "Elige tu fecha y hora"]);
        expect(screen.getByText("30 minutos")).toBeTruthy();
        expect(container.querySelector("header [style]")?.textContent).toBe("NQ");
        expect(screen.getByRole("link", { name: "Ver negocio" }).getAttribute("href")).toBe("/businesses/7");
        expect(screen.getByRole("link", { name: "Cambiar servicio" }).getAttribute("href")).toBe("/businesses/7#business-services");
        // No price is configured, so none is shown.
        expect(container.querySelector("header")!.textContent).not.toMatch(/₡|por persona|gratis/i);
        cleanup();
        vi.mocked(apiGet).mockResolvedValueOnce(ok({ ...options, service: { ...options.service, priceAmount: "7000", currency: "CRC" } }));
        const priced = render(createElement(ServiceDetailPage));
        await screen.findByRole("heading", { name: "Servicio QA" });
        expect(priced.container.querySelector("header")!.textContent).toMatch(/₡7\s?000 por persona/);
    });
    it("asks for the note only after confirming and sends one request while pending", async () => {
        const pending = deferred();
        vi.mocked(apiPost).mockImplementationOnce(() => pending.promise);
        await setup();
        expect(screen.queryByRole("textbox")).toBeNull();
        const { dialog, note, confirm } = await openNote();
        expect(note.rows).toBe(3);
        expect(note.maxLength).toBe(500);
        expect(document.getElementById(note.getAttribute("aria-describedby")!)?.textContent).toContain("No incluyas información sensible");
        await userEvent.type(note, "Nota QA");
        expect(within(dialog).getByText("7/500")).toBeTruthy();
        fireEvent.click(confirm); fireEvent.click(confirm);
        await waitFor(() => expect(apiPost).toHaveBeenCalledExactlyOnceWith("/api/v1/appointment", { serviceId: 22, dueDate: slot.startsAt, slotId: 11, venueId: 4, description: "Nota QA" }));
        expect(note.disabled).toBe(true);
        expect((within(dialog).getByText("Volver") as HTMLButtonElement).disabled).toBe(true);
        // Nothing closes it, and nothing claims success, before the server answers.
        fireEvent.keyDown(note, { key: "Escape" });
        expect(dialog.isConnected).toBe(true);
        expect(screen.queryByText("¡Cita agendada correctamente!")).toBeNull();
        await act(async () => pending.resolve(booked()));
        const done = await screen.findByRole("dialog", { name: "¡Cita agendada correctamente!" });
        expect(done.textContent).toContain("Ya tienes una notificación con los detalles");
        expect(done.textContent).toContain("El correo no pudo enviarse");
        for (const text of ["Servicio QA", "Negocio QA", "lunes, 5 de enero de 2099", "Sala QA"]) expect(within(done).getByText(text)).toBeTruthy();
        await press("Entendido");
        const heading = await screen.findByRole("heading", { name: "Cita confirmada" });
        await waitFor(() => expect(document.activeElement).toBe(heading));
        expect(screen.getByText(/El correo de confirmación no pudo enviarse/)).toBeTruthy();
        expect(screen.getByText("Servicio reservado")).toBeTruthy();
        expect(screen.queryByRole("link", { name: "Cambiar servicio" })).toBeNull();
        expect(screen.queryByRole("button", { name: "Confirmar cita" })).toBeNull();
        expect(apiPost).toHaveBeenCalledTimes(1);
    });
    it("books without a note and opens Mis citas from the result", async () => {
        vi.mocked(apiPost).mockResolvedValueOnce(booked());
        await setup();
        await ask();
        await press("No, confirmar");
        await screen.findByRole("dialog", { name: "¡Cita agendada correctamente!" });
        expect(apiPost).toHaveBeenCalledExactlyOnceWith("/api/v1/appointment", expect.objectContaining({ description: "" }));
        await press("Ver mis citas");
        await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith("/my-appointments"));
    });
    it("books nothing when the person cancels, and keeps the draft between dialogs", async () => {
        await setup();
        await ask();
        // A stray second click behind the dialog must not refresh the hours under it.
        fireEvent.click(screen.getByText("Actualizar horarios"));
        expect(apiGet).toHaveBeenCalledTimes(1);
        await press("Cancelar");
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Confirmar cita" })));
        await userEvent.type((await openNote()).note, "Borrador QA");
        await press("Volver");
        await screen.findByRole("dialog", { name: "¿Deseas agregar una nota?" });
        await press("Sí, agregar nota");
        await waitFor(() => expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("Borrador QA"));
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        expect((screen.getByRole("radio") as HTMLInputElement).checked).toBe(true);
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("says the appointment is pending when the server did not confirm it", async () => {
        vi.mocked(apiPost).mockResolvedValueOnce(booked({ status: "pending" }));
        await setup();
        await ask();
        await press("No, confirmar");
        const dialog = await screen.findByRole("dialog", { name: "Tu cita está pendiente de confirmación" });
        expect(dialog.textContent).not.toContain("notificación");
        expect(screen.queryByText("¡Cita agendada correctamente!")).toBeNull();
    });
    it("shows the hours of the chosen day at once, clears the old hour and moves focus to them", async () => {
        const next = { ...slot, id: 12, startsAt: "2099-01-07T21:00:00.000Z", endsAt: "2099-01-07T21:30:00.000Z" };
        vi.mocked(apiGet).mockResolvedValueOnce(ok({ ...options, slots: [slot, next] }));
        await setup();
        expect(screen.getByRole("button", { name: "Confirmar cita" })).toBeTruthy();
        expect((screen.getByRole("button", { name: /^martes, 6 de enero de 2099/ }) as HTMLButtonElement).disabled).toBe(true);
        await userEvent.click(screen.getByRole("button", { name: /^miércoles, 7 de enero de 2099/ }));
        expect(document.activeElement).toBe(screen.getByRole("heading", { name: "miércoles, 7 de enero" }));
        expect(screen.queryByRole("button", { name: "Confirmar cita" })).toBeNull();
        const radio = within(screen.getByRole("group", { name: "Horarios del miércoles, 7 de enero" })).getByRole("radio") as HTMLInputElement;
        expect(radio.checked).toBe(false);
        await userEvent.click(radio);
        expect(screen.getByRole("button", { name: "Confirmar cita" })).toBeTruthy();
        // The arrows skip the days without hours and clear the choice too.
        expect((screen.getByRole("button", { name: "Día siguiente con horarios" }) as HTMLButtonElement).disabled).toBe(true);
        await userEvent.click(screen.getByRole("button", { name: "Día anterior con horarios" }));
        expect(screen.getByRole("heading", { name: "lunes, 5 de enero" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Confirmar cita" })).toBeNull();
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("moves one confirm button to the chosen row, outside its label, and never books by choosing", async () => {
        vi.mocked(apiPost).mockResolvedValueOnce(fail(500));
        const next = { ...slot, id: 12, startsAt: "2099-01-05T15:30:00.000Z", endsAt: "2099-01-05T16:00:00.000Z" };
        vi.mocked(apiGet).mockResolvedValueOnce(ok({ ...options, slots: [slot, next] }));
        render(createElement(ServiceDetailPage));
        const [first, second] = await screen.findAllByRole("radio");
        expect(screen.queryByRole("button", { name: "Confirmar cita" })).toBeNull();
        for (const radio of [first, second]) {
            await userEvent.click(radio);
            const row = radio.closest("label")!.parentElement!;
            const confirm = screen.getByRole("button", { name: "Confirmar cita" });
            expect(confirm.parentElement).toBe(row);
            expect(confirm.closest("label")).toBeNull();
            expect(row.className).toContain("h-14");
        }
        expect(screen.getAllByRole("radio", { checked: true })).toEqual([second]);
        // Enter on the hour must not confirm either.
        await userEvent.type(second, "{Enter}", { skipClick: true });
        expect(apiPost).not.toHaveBeenCalled();
        const { dialog, note, confirm } = await openNote();
        await userEvent.type(note, "Reintento QA");
        await userEvent.click(confirm);
        expect(apiPost).toHaveBeenCalledExactlyOnceWith("/api/v1/appointment", expect.objectContaining({ slotId: 12, dueDate: next.startsAt }));
        // A recoverable error stays in the dialog with the note, ready to retry.
        await within(dialog).findByText("Fallo QA 500");
        expect(note.disabled).toBe(false);
        expect(note.value).toBe("Reintento QA");
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        expect((second as HTMLInputElement).checked).toBe(true);
        expect(screen.getByRole("button", { name: "Confirmar cita" })).toBeTruthy();
    });
    it("offers day, week and month over the same published hours and keeps the choice between views", async () => {
        const sameWeek = { ...slot, id: 12, startsAt: "2099-01-07T21:00:00.000Z", endsAt: "2099-01-07T21:30:00.000Z" };
        const nextMonth = { ...slot, id: 13, startsAt: "2099-02-10T15:00:00.000Z", endsAt: "2099-02-10T15:30:00.000Z" };
        vi.mocked(apiGet).mockResolvedValueOnce(ok({ ...options, slots: [slot, sameWeek, nextMonth] }));
        await setup();
        await userEvent.click(screen.getByRole("button", { name: "Semana" }));
        expect(screen.getByRole("button", { name: /^lunes, 5 de enero, 9:00/ }).getAttribute("aria-pressed")).toBe("true");
        // A week column is too narrow to confirm in: the hour opens in its day, already chosen.
        await userEvent.click(screen.getByRole("button", { name: /^miércoles, 7 de enero, 3:00/ }));
        const opened = screen.getByRole("radio", { name: /^3:00/ }) as HTMLInputElement;
        expect(opened.checked).toBe(true);
        expect(document.activeElement).toBe(opened);
        expect(screen.getByRole("button", { name: "Confirmar cita" })).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Mes" }));
        expect(screen.getByRole("heading", { name: "enero de 2099" })).toBeTruthy();
        expect(screen.queryByRole("radio")).toBeNull();
        expect((screen.getByRole("button", { name: "Mes anterior con horarios" }) as HTMLButtonElement).disabled).toBe(true);
        await userEvent.click(screen.getByRole("button", { name: "Mes siguiente con horarios" }));
        await userEvent.click(screen.getByRole("button", { name: /10 de febrero de 2099, 1 horario$/ }));
        expect(document.activeElement).toBe(screen.getByRole("heading", { name: "martes, 10 de febrero" }));
        expect((screen.getByRole("radio") as HTMLInputElement).checked).toBe(false);
        expect(apiGet).toHaveBeenCalledTimes(1);
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("preserves the note and service return destination when the session expires", async () => {
        vi.mocked(apiPost).mockResolvedValueOnce(fail(401));
        await setup();
        const { note, confirm } = await openNote();
        await userEvent.type(note, "Conservar QA");
        await userEvent.click(confirm);
        const alert = (await screen.findByText(/El horario todavía no está reservado/));
        await waitFor(() => expect(document.activeElement).toBe(alert));
        expect(screen.queryByRole("dialog")).toBeNull();
        expect((screen.getByRole("radio") as HTMLInputElement).checked).toBe(true);
        expect(screen.getByRole("link", { name: "Inicia sesión para continuar" }).getAttribute("href")).toBe("/login?next=/services/22");
        expect(apiPost).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole("heading", { name: "Cita confirmada" })).toBeNull();
        expect((await openNote()).note.value).toBe("Conservar QA");
    });
    it("invalidates a conflicting choice, preserves the note and requires another deliberate confirmation", async () => {
        vi.mocked(apiPost).mockResolvedValueOnce(fail(409));
        await setup();
        const { note, confirm } = await openNote();
        await userEvent.type(note, "Nota retenida QA");
        const replacement = { ...slot, id: 12, startsAt: "2099-01-05T16:00:00.000Z", endsAt: "2099-01-05T16:30:00.000Z" };
        vi.mocked(apiGet).mockResolvedValueOnce(ok({ ...options, slots: [replacement] }));
        await userEvent.click(confirm);
        expect((await screen.findByRole("dialog", { name: "No pudimos agendar tu cita" })).textContent).toContain("Fallo QA 409");
        await answer("Elegir otro horario");
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        expect(screen.queryByRole("button", { name: "Confirmar cita" })).toBeNull();
        expect(apiGet).toHaveBeenCalledTimes(2);
        expect(apiPost).toHaveBeenCalledTimes(1);
        const list = screen.getByRole("region", { name: "lunes, 5 de enero" });
        await userEvent.click(within(list).getByRole("radio"));
        expect((await openNote()).note.value).toBe("Nota retenida QA");
        expect(apiPost).toHaveBeenCalledTimes(1);
    });
    it("keeps the note during refresh, clears the old choice and prevents booking stale availability", async () => {
        await setup();
        await userEvent.type((await openNote()).note, "Conservar al actualizar QA");
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        const pending = deferred();
        vi.mocked(apiGet).mockImplementationOnce(() => pending.promise);
        await userEvent.click(screen.getByRole("button", { name: "Actualizar horarios" }));
        expect(screen.getByRole("status").textContent).toBe("Cargando horarios…");
        expect(screen.queryByRole("button", { name: "Confirmar cita" })).toBeNull();
        await act(async () => pending.resolve(ok(options)));
        expect(screen.queryByRole("button", { name: "Confirmar cita" })).toBeNull();
        await userEvent.click(screen.getByRole("radio"));
        expect((await openNote()).note.value).toBe("Conservar al actualizar QA");
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("recovers when a conflict refresh fails without silently resubmitting the reservation", async () => {
        vi.mocked(apiPost).mockResolvedValueOnce(fail(409));
        await setup();
        const { note, confirm } = await openNote();
        await userEvent.type(note, "Conflicto QA");
        vi.mocked(apiGet).mockResolvedValueOnce(fail(503));
        await userEvent.click(confirm);
        expect((await screen.findByRole("dialog", { name: "No pudimos agendar tu cita" })).textContent).toContain("Fallo QA 409");
        await answer("Elegir otro horario");
        await screen.findByRole("heading", { name: "No se pudieron actualizar los horarios" });
        expect(screen.queryByRole("button", { name: "Confirmar cita" })).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
        await screen.findByRole("heading", { name: "Servicio QA" });
        expect(screen.queryByRole("alert")).toBeNull();
        expect(apiPost).toHaveBeenCalledTimes(1);
        expect(apiGet).toHaveBeenCalledTimes(3);
    });
    it("distinguishes a missing service from an empty calendar and offers no inappropriate retry", async () => {
        vi.mocked(apiGet).mockResolvedValueOnce(fail(404));
        render(createElement(ServiceDetailPage));
        await screen.findByRole("heading", { name: "Este servicio no está disponible" });
        expect(screen.queryByRole("button", { name: "Reintentar" })).toBeNull();
        expect(screen.queryByText(/No hay horarios disponibles/)).toBeNull();
        expect(screen.getByRole("link", { name: "Explorar servicios" }).getAttribute("href")).toBe("/explore");
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("focuses the recovered service after a retry even when a frame precedes the async render", async () => {
        vi.mocked(apiGet).mockResolvedValueOnce(fail(503));
        render(createElement(ServiceDetailPage));
        await screen.findByRole("alert");
        vi.spyOn(window, "requestAnimationFrame").mockImplementation(callback => { callback(performance.now()); return 0; });
        await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
        const heading = await screen.findByRole("heading", { name: "Servicio QA" });
        await waitFor(() => expect(document.activeElement).toBe(heading));
        expect(apiPost).not.toHaveBeenCalled();
    });
});
