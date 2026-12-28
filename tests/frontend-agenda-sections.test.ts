// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import Dashboard from "@/app/(app)/dashboard/page";
import { apiGet } from "@/app/lib/api/client";

vi.mock("@/app/components/dashboard/OwnerHome", () => ({ default: () => null }));
vi.mock("@/app/lib/api/client", () => ({ apiGet: vi.fn(), apiPost: vi.fn(), apiPut: vi.fn(), apiDelete: vi.fn() }));
const ok = <T,>(data: T) => ({ ok: true as const, data, message: "" });
const pagination = { hasNextPage: false };
let count = 2;

beforeAll(() => { window.scrollTo = vi.fn(); });
beforeEach(() => {
    window.sessionStorage.clear();
    count = 2;
    vi.mocked(apiGet).mockImplementation(async url => {
        if (url === "/api/v1/auth/me") return ok({ id: 1, name: "Owner QA", email: "owner@virtualbuddy.test" });
        if (url.startsWith("/api/v1/business?")) return ok({ businesses: Array.from({ length: count }, (_, i) => ({ id: i + 1, name: `Negocio ${i + 1}`, description: "", ownerId: 1 })), pagination });
        if (url.startsWith("/api/v1/appointment?")) return ok({ appointments: [], pagination });
        if (url.startsWith("/api/v1/business-schedule?")) return ok({ entries: [], weekly: [], dated: [], blocks: [], venues: [] });
        if (url.startsWith("/api/v1/catalog?")) return ok({ catalogs: [], pagination });
        if (url.startsWith("/api/v1/schedule-block?")) return ok({ blocks: [] });
        if (url.startsWith("/api/v1/workingHours?")) return ok({ workingHours: [], pagination });
        if (url.startsWith("/api/v1/availability?")) return ok({ availabilities: [], pagination });
        throw Error(`Unexpected request ${url}`);
    });
});
afterEach(cleanup);
async function open(section: string) {
    render(createElement(Dashboard));
    await userEvent.click(await screen.findByRole("button", { name: section }));
}

describe("Agenda and Reservas", () => {
    it("keeps the calendar views in Agenda and only the list in Reservas", async () => {
        await open("Agenda");
        for (const name of ["Día", "Semana", "Mes"]) expect(screen.getByRole("button", { name })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Lista" })).toBeNull();
        expect(screen.queryByText("Volver al calendario")).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: "Reservas" }));
        for (const name of ["Día", "Semana", "Mes", "Lista"]) expect(screen.queryByRole("button", { name })).toBeNull();
    });
    it("opens in Agenda the date picked in Reservas, and forgets it afterwards", async () => {
        await open("Reservas");
        await userEvent.click(screen.getByRole("button", { name: /ir a otra fecha/ }));
        const day = within(screen.getByRole("group", { name: "Elegir fecha del calendario" })).getAllByRole("button", { name: / 9 de / })[0];
        const label = day.getAttribute("aria-label")!.replace(/ de \d{4}$/, "");
        await userEvent.click(day);
        const title = screen.getByRole("heading", { name: /^Agenda/, level: 1 });
        await waitFor(() => expect(document.activeElement).toBe(title));
        expect(screen.getByRole("button", { name: `${label}, ir a otra fecha` })).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Reservas" }));
        await userEvent.click(screen.getByRole("button", { name: "Agenda" }));
        const today = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Costa_Rica" }).format(new Date());
        expect(screen.getByRole("button", { name: `${today}, ir a otra fecha` })).toBeTruthy();
    });
    it("opens the working hours from Agenda only", async () => {
        await open("Reservas");
        expect(screen.queryByRole("button", { name: "Modificar horario" })).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: "Agenda" }));
        await userEvent.click(screen.getByRole("button", { name: "Modificar horario" }));
        expect(screen.getByRole("heading", { name: /^Disponibilidad/, level: 1 })).toBeTruthy();
    });
    it("returns to the picked day of the month without a separate back button", async () => {
        await open("Agenda");
        await userEvent.click(screen.getByRole("button", { name: "Mes" }));
        await waitFor(() => expect(document.activeElement?.getAttribute("aria-pressed")).toBe("true"));
        expect(document.activeElement?.hasAttribute("data-calendar-day")).toBe(true);
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(document.activeElement?.textContent).toContain("ir a otra fecha"));
    });
});

describe("business card in the menu", () => {
    it("does not offer a switch with a single business", async () => {
        count = 1;
        await open("Agenda");
        expect(screen.queryByRole("combobox", { name: "Seleccionar negocio" })).toBeNull();
    });
    it("switches from the card, with a search only for long lists", async () => {
        await open("Agenda");
        expect(screen.queryByRole("searchbox")).toBeNull();
        await userEvent.selectOptions(screen.getByRole("combobox", { name: "Seleccionar negocio" }), "2");
        expect(await screen.findByRole("heading", { name: /Negocio 2$/, level: 1 })).toBeTruthy();
        cleanup();
        count = 9;
        await open("Agenda");
        expect(screen.getByRole("searchbox", { name: "Buscar en mis negocios" })).toBeTruthy();
        expect(screen.getAllByRole("combobox", { name: "Seleccionar negocio" })).toHaveLength(1);
    });
});
