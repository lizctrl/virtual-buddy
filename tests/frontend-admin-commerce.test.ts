// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminPage from "@/app/(app)/admin/page";
import { apiGet, apiPost } from "@/app/lib/api/client";
import type { AdminCommerceOverview } from "@/app/lib/commerce-types";

// Test-only API fixtures. No actual administrator, payment or database writes.
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn() }));
const overview = (): AdminCommerceOverview => ({
    cashTrend: [{ month: "2026-12", currency: "CRC", collected: "10000.00" }], methodology: "Métricas QA agregadas",
    counts: { users: 2, businesses: 1, activeBusinesses: 1, authorizedOwners: 1, reservations: 3, pendingRequests: 1, pendingPayments: 1, expiredSubscriptions: 0, upcomingRenewals: 0 },
    recurring: [{ currency: "CRC", mrr: "10000.00", arr: "120000.00", collected: "10000.00" }, { currency: "USD", mrr: "20.00", arr: "240.00", collected: "20.00" }],
    requests: [{ id: 9, userId: 2, name: "Negocio de prueba", description: "Solicitud QA", cantonCode: null, status: "PENDING", businessId: null, createdAt: "2026-12-01T12:00:00Z" }],
    plans: [{ id: 5, name: "Plan de prueba", amount: "10000.00", currency: "CRC", intervalMonths: 1, state: true }],
    payments: [{ id: 6, requestId: 9, businessId: null, amount: "10000.00", currency: "CRC", method: "Transferencia QA", reference: "QA-REF", status: "PENDING", paidAt: "2026-12-15T15:00:00Z", appliedAt: null }],
    subscriptions: [], businesses: [{ id: 4, name: "Estudio QA", ownerId: 2, state: true, pilotAccess: false }],
    users: [{ id: 2, name: "Owner", last_name: "QA", state: true }], owners: [{ userId: 2, businessId: 4, state: true, revokedAt: null }], audits: [],
    totals: { requests: 1, plans: 1, payments: 1, subscriptions: 0, businesses: 1, users: 1, owners: 1, audits: 0 }, generatedAt: "2026-12-15T15:00:00Z"
});
beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(apiGet).mockResolvedValue({ ok: true, data: overview(), message: "" });
    vi.mocked(apiPost).mockResolvedValue({ ok: true, data: {}, message: "Operación QA registrada" });
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); } });
});
afterEach(() => { cleanup(); Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal"); vi.restoreAllMocks(); });
async function setupPayments() {
    render(createElement(AdminPage));
    await screen.findByRole("heading", { name: "Virtual Buddy, en perspectiva" });
    await userEvent.click(screen.getByRole("button", { name: "Suscripciones y pagos" }));
}
function formOf(label: string) { return screen.getByLabelText(label).closest("form")!; }
function fillPayment() {
    const form = formOf("Importe recibido");
    for (const [name, value] of Object.entries({ amount: "10000.00", currency: "CRC", method: "Transferencia", reference: "QA-REF", paidAt: "2026-12-15T09:00" }))
        fireEvent.change(form.querySelector(`[name="${name}"]`)!, { target: { value } });
    return form;
}
describe("SuperAdmin commerce UI with simulated transport", () => {
    it.each([401, 403])("denies access on %s without offering privilege controls", async status => {
        vi.mocked(apiGet).mockResolvedValue({ ok: false, data: null, status, code: null, message: "No autorizado" });
        render(createElement(AdminPage));
        expect(await screen.findByRole("heading", { name: "Acceso restringido" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Guardar plan" })).toBeNull();
        expect(apiPost).not.toHaveBeenCalled();
    });
    it("retries load failures and keeps independent currency amounts", async () => {
        vi.mocked(apiGet).mockResolvedValueOnce({ ok: false, data: null, status: 503, code: null, message: "No disponible QA" });
        render(createElement(AdminPage));
        expect(await screen.findByRole("alert")).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
        expect(await screen.findByRole("heading", { name: "CRC" })).toBeTruthy();
        expect(screen.getByRole("heading", { name: "USD" })).toBeTruthy();
        expect(screen.getByText("USD 240.00")).toBeTruthy();
        expect(apiGet).toHaveBeenCalledTimes(2);
    });
    it("registers a pending payment with the same idempotency key on a failed retry", async () => {
        vi.mocked(apiPost).mockResolvedValueOnce({ ok: false, data: null, status: 503, code: null, message: "Error QA" });
        await setupPayments();
        const form = fillPayment();
        fireEvent.submit(form);
        expect((await screen.findByRole("alert")).textContent).toBe("Error QA");
        fireEvent.submit(form);
        await screen.findByText("Operación QA registrada");
        expect(apiPost).toHaveBeenCalledTimes(2);
        const first = vi.mocked(apiPost).mock.calls[0][1];
        expect(first).toMatchObject({ action: "payment", requestId: 9, amount: "10000.00", paidAt: "2026-12-15T15:00:00.000Z" });
        expect(vi.mocked(apiPost).mock.calls[1][1]).toEqual(first);
        expect(first).not.toHaveProperty("status");
    });
    it("requires contextual confirmation before verifying a payment", async () => {
        await setupPayments();
        const trigger = screen.getByRole("button", { name: "Verificar recepción" });
        await userEvent.click(trigger);
        let dialog = screen.getByRole("dialog", { name: "Verificar pago recibido" });
        expect(dialog.textContent).toContain("QA-REF");
        expect(apiPost).not.toHaveBeenCalled();
        await userEvent.click(within(dialog).getByRole("button", { name: "Volver sin cambios" }));
        expect(document.activeElement).toBe(trigger);
        await userEvent.click(trigger);
        dialog = screen.getByRole("dialog", { name: "Verificar pago recibido" });
        await userEvent.click(within(dialog).getByRole("button", { name: "Confirmar cambio" }));
        await waitFor(() => expect(apiPost).toHaveBeenCalledWith("/api/v1/admin/commerce", { action: "verifyPayment", paymentId: 6 }));
    });
    it("activates only through explicit confirmation using a verified payment and Costa Rica dates", async () => {
        const data = overview(); data.payments[0].status = "VERIFIED";
        vi.mocked(apiGet).mockResolvedValue({ ok: true, data, message: "" });
        await setupPayments();
        const form = formOf("Inicio del período (hora de Costa Rica)");
        fireEvent.change(form.querySelector('[name="periodStart"]')!, { target: { value: "2026-12-15T09:00:30" } });
        fireEvent.change(form.querySelector('[name="periodEnd"]')!, { target: { value: "2027-01-15T09:00:30" } });
        fireEvent.submit(form);
        const dialog = screen.getByRole("dialog", { name: "Activar acceso comercial" });
        expect(apiPost).not.toHaveBeenCalled();
        await userEvent.click(within(dialog).getByRole("button", { name: "Confirmar cambio" }));
        expect(apiPost).toHaveBeenCalledWith("/api/v1/admin/commerce", { action: "activate", requestId: 9, paymentId: 6, planId: 5, periodStart: "2026-12-15T15:00:30.000Z", periodEnd: "2027-01-15T15:00:30.000Z" });
    });
    it("does not offer activation without an available verified payment", async () => {
        await setupPayments();
        expect(screen.queryByRole("button", { name: "Revisar activación" })).toBeNull();
    });
    it("renders six month cash history from aggregate data with an equivalent table", async () => {
        render(createElement(AdminPage));
        const table = await screen.findByRole("table", { name: "Cobros verificados por mes en CRC" });
        expect(within(table).getAllByRole("row")).toHaveLength(7);
        expect(table.textContent).toContain("CRC 10000.00");
        expect(table.textContent).toContain("CRC 0.00");
        expect(screen.getByText("Métricas QA agregadas")).toBeTruthy();
        expect(screen.getByText(/el registro actual no conserva la fecha de alta/)).toBeTruthy();
    });
    it("applies the explicit UTC reporting period without changing contracts", async () => {
        render(createElement(AdminPage));
        await screen.findByRole("heading", { name: "Período de actividad" });
        fireEvent.change(screen.getByLabelText("Desde (UTC, inclusive)"), { target: { value: "2026-12-01" } });
        fireEvent.change(screen.getByLabelText("Hasta (UTC, exclusive)"), { target: { value: "2027-01-01" } });
        await userEvent.click(screen.getByRole("button", { name: "Aplicar período" }));
        expect(apiGet).toHaveBeenLastCalledWith("/api/v1/admin/commerce?from=2026-12-01&to=2027-01-01");
    });
    it("prevents duplicate payment submits while a request is in flight", async () => {
        let finish!: (result: Awaited<ReturnType<typeof apiPost>>) => void;
        vi.mocked(apiPost).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        await setupPayments();
        const form = fillPayment();
        fireEvent.submit(form); fireEvent.submit(form);
        expect(apiPost).toHaveBeenCalledTimes(1);
        expect(screen.getByRole("button", { name: "Registrando…" }).matches(":disabled")).toBe(true);
        await act(async () => finish({ ok: true, data: {}, message: "Operación QA registrada" }));
        await screen.findByText("Operación QA registrada");
        fireEvent.submit(form);
        await waitFor(() => expect(apiPost).toHaveBeenCalledTimes(2));
        expect(vi.mocked(apiPost).mock.calls[1][1]).toEqual(vi.mocked(apiPost).mock.calls[0][1]);
    });

});
