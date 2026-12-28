// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import BusinessDetailPage from "@/app/(app)/businesses/[id]/page";
import { AppointmentDetail } from "@/app/components/dashboard/AgendaDay";
import type { Appointment } from "@/app/components/dashboard/agenda-events";
import BusinessContact from "@/app/components/dashboard/BusinessContact";
import { apiGet, apiPatch } from "@/app/lib/api/client";
import { formatWhatsapp, whatsappDigits, whatsappError } from "@/app/lib/whatsapp";

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "7" }) }));
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPatch: vi.fn() }));
beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const field = () => screen.getByLabelText("Número de WhatsApp") as HTMLInputElement;
const saveButton = () => screen.getByRole("button", { name: "Guardar WhatsApp" });

describe("WhatsApp numbers", () => {
    it.each([["8888 7777", "50688887777"], ["8888-7777", "50688887777"], ["+506 8888 7777", "50688887777"], ["50688887777", "50688887777"],
        ["+1 (305) 555-0100", "13055550100"], ["", null], ["  ", null]])("accepts %j", (value, digits) => {
        expect(whatsappDigits(value)).toBe(digits);
    });
    it.each(["123", "1888 7777", "13055550100", "+506 888", "+0123456789", "+1234567890123456", "hola", "https://wa.me/50688887777"])("rejects %j", value => {
        expect(whatsappDigits(value)).toBeUndefined();
    });
    it("shows a stored number in a form it accepts again", () => {
        for (const digits of ["50688887777", "13055550100"]) expect(whatsappDigits(formatWhatsapp(digits))).toBe(digits);
    });
});

describe("business contact form", () => {
    it("rejects an invalid number without a request and focuses the field", async () => {
        render(createElement(BusinessContact, { businessId: 7, whatsapp: null, onSave: vi.fn() }));
        await userEvent.type(field(), "123");
        await userEvent.click(saveButton());
        expect(apiPatch).not.toHaveBeenCalled();
        expect(document.activeElement).toBe(field());
        expect(field().getAttribute("aria-invalid")).toBe("true");
        expect(screen.getByText(whatsappError)).toBeTruthy();
    });
    it("sends one request on double submit, only with the contact", async () => {
        let finish!: (value: unknown) => void;
        vi.mocked(apiPatch).mockReturnValue(new Promise(resolve => { finish = resolve; }) as never);
        const onSave = vi.fn();
        render(createElement(BusinessContact, { businessId: 7, whatsapp: null, onSave }));
        await userEvent.type(field(), "88887777");
        await userEvent.dblClick(saveButton());
        expect(apiPatch).toHaveBeenCalledTimes(1);
        expect(apiPatch).toHaveBeenCalledWith("/api/v1/business/7", { whatsapp: "50688887777" });
        finish({ ok: true, data: { whatsapp: "50688887777" }, message: "" });
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("status")));
        expect(onSave).toHaveBeenCalledWith("50688887777");
        expect(field().value).toBe("+506 8888 7777");
    });
    it("removes the number when the field is empty", async () => {
        vi.mocked(apiPatch).mockResolvedValue({ ok: true, data: { whatsapp: null }, message: "" });
        const onSave = vi.fn();
        render(createElement(BusinessContact, { businessId: 7, whatsapp: "50688887777", onSave }));
        await userEvent.clear(field());
        await userEvent.click(saveButton());
        expect(apiPatch).toHaveBeenCalledWith("/api/v1/business/7", { whatsapp: null });
        await screen.findByText("Tu negocio no muestra ningún WhatsApp.");
        expect(onSave).toHaveBeenCalledWith(null);
    });
    it("keeps the draft and focuses the alert each time saving fails", async () => {
        vi.mocked(apiPatch).mockResolvedValue({ ok: false, data: null, code: null, status: 503, message: "Intenta de nuevo." });
        const onSave = vi.fn();
        render(createElement(BusinessContact, { businessId: 7, whatsapp: null, onSave }));
        await userEvent.type(field(), "8888 7777");
        for (let attempt = 0; attempt < 2; attempt++) {
            await userEvent.click(saveButton());
            await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("alert")));
        }
        expect(field().value).toBe("8888 7777");
        expect(onSave).not.toHaveBeenCalled();
    });
});

describe("where the contact appears", () => {
    const business = { id: 7, name: "Estudio Aurora", description: "Bienestar", location: null, acceptsBookings: false, catalogs: [] };
    it.each([["50688887777", 1], [null, 0]])("public page with %j", async (whatsapp, links) => {
        vi.mocked(apiGet).mockResolvedValue({ ok: true, data: { business: { ...business, whatsapp }, clients: [] }, message: "" });
        render(createElement(BusinessDetailPage));
        await screen.findByRole("heading", { name: "Estudio Aurora" });
        const found = screen.queryAllByRole("link", { name: /Escribir a Estudio Aurora por WhatsApp/ });
        expect(found).toHaveLength(links);
        if (found[0]) {
            expect(found[0].getAttribute("href")).toBe("https://wa.me/50688887777");
            expect(found[0].getAttribute("rel")).toBe("noopener noreferrer");
        }
    });
    it.each([[true, 1], [false, 0]])("appointment detail with personal=%s", (personal, links) => {
        const appointment = { id: 5, serviceId: 2, status: "confirmed", dueDate: "2027-01-10T15:00:00Z", endsAt: "2027-01-10T15:30:00Z",
            service: { name: "Corte", catalog: { business: { id: 7, name: "Estudio Aurora", whatsapp: "50688887777" } } } } as Appointment;
        render(createElement(AppointmentDetail, { appointment, anchor: new DOMRect(), trigger: document.body, close: vi.fn(), saving: null, actionError: "", personal, updateStatus: undefined }));
        expect(screen.queryAllByRole("link", { name: /por WhatsApp/ })).toHaveLength(links);
    });
    it.each([["8888 7777", false, "https://wa.me/50688887777"], ["+1 305 555 0100", false, "https://wa.me/13055550100"], ["5550002", false, "tel:5550002"], ["8888 7777", true, null]])(
        "client phone %s with personal=%s", (phone, personal, href) => {
        const appointment = { id: 5, userId: 9, serviceId: 2, status: "confirmed", dueDate: "2027-01-10T15:00:00Z", endsAt: "2027-01-10T15:30:00Z",
            service: { name: "Corte" }, user: { name: "Ana", last_name: "QA", phone } } as Appointment;
        render(createElement(AppointmentDetail, { appointment, anchor: new DOMRect(), trigger: document.body, close: vi.fn(), saving: null, actionError: "", personal, updateStatus: undefined }));
        const link = screen.queryByRole("link", { name: name => name.startsWith(phone) });
        expect(link?.getAttribute("href") ?? null).toBe(href);
        if (href?.startsWith("https")) {
            expect(link?.getAttribute("aria-label")).toContain("escribir a Ana QA por WhatsApp");
            expect(link?.getAttribute("rel")).toBe("noopener noreferrer");
        }
    });
    it("shows the email instead of a phone that WhatsApp cannot open", () => {
        const appointment = { id: 5, userId: 9, serviceId: 2, status: "confirmed", dueDate: "2027-01-10T15:00:00Z", endsAt: "2027-01-10T15:30:00Z",
            service: { name: "Corte" }, user: { name: "Ana", last_name: "QA", phone: "5550002", email: "ana@qa.test" } } as Appointment;
        render(createElement(AppointmentDetail, { appointment, anchor: new DOMRect(), trigger: document.body, close: vi.fn(), saving: null, actionError: "", personal: false, updateStatus: undefined }));
        expect(screen.getByRole("link", { name: "ana@qa.test" }).getAttribute("href")).toBe("mailto:ana@qa.test");
        expect(screen.queryByText("5550002")).toBeNull();
    });
    it.each([
        ["18000", "CRC", false, "₡18"], ["0", "CRC", true, "Gratis"],
        [null, null, false, "Sin precio guardado"], [null, null, true, null]
    ])("agreed price %s %s with personal=%s", (priceAmount, currency, personal, text) => {
        const appointment = { id: 5, serviceId: 2, status: "confirmed", dueDate: "2027-01-10T15:00:00Z", endsAt: "2027-01-10T15:30:00Z",
            priceAmount, currency, service: { name: "Corte" } } as Appointment;
        render(createElement(AppointmentDetail, { appointment, anchor: new DOMRect(), trigger: document.body, close: vi.fn(), saving: null, actionError: "", personal, updateStatus: undefined }));
        const label = screen.queryByText("Precio", { selector: "dt *" });
        if (text === null) expect(label).toBeNull();
        else expect(label?.closest("dl")?.textContent).toContain(text);
    });
});
