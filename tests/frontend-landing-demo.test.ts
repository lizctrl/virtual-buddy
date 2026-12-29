// @vitest-environment jsdom
import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import CoverBuilder from "@/app/components/landing/CoverBuilder";
import DayScene from "@/app/components/landing/DayScene";
import LiveDemo from "@/app/components/landing/LiveDemo";
import { bookedTimes, demoTrades, freeTimes } from "@/app/components/landing/demo-trades";

afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("fill the week", () => {
    /** Reloj y cuadros simulados: 16 ms por cuadro. */
    const motion = (reduce: boolean) => { vi.useFakeTimers(); vi.stubGlobal("matchMedia", () => ({ matches: reduce })); HTMLElement.prototype.setPointerCapture = vi.fn(); render(createElement(DayScene, null, "Título")); };
    const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
    const booked = () => document.querySelectorAll("p[data-day][data-on]").length;

    it("fills while held, stops on release and finishes after a tap", () => {
        motion(false);
        const button = screen.getByRole("button", { name: "Mantén para llenar tu semana" });
        expect(booked()).toBe(3);
        fireEvent.pointerDown(button, { button: 0 });
        wait(1100);
        fireEvent.pointerUp(button);
        const partial = booked();
        expect(partial).toBeGreaterThan(3);
        expect(partial).toBeLessThan(20);
        wait(6000);
        expect(booked()).toBe(partial);
        fireEvent.pointerDown(button, { button: 0 });
        wait(50);
        fireEvent.pointerUp(button);
        wait(6000);
        expect(booked()).toBe(20);
        expect(screen.getByRole("status").textContent).toBe("Semana llena: 20 citas de ejemplo.");
        expect(screen.getByRole("button", { name: "Volver a llenar" })).toBeTruthy();
    });
    it("works with the keyboard and pauses when the finger scrolls away", () => {
        motion(false);
        const button = screen.getByRole("button");
        fireEvent.pointerDown(button, { button: 0 });
        wait(50);
        fireEvent.pointerCancel(button);
        wait(6000);
        expect(booked()).toBe(3);
        for (const type of ["keyDown", "keyUp"] as const) fireEvent[type](button, { key: "Enter" });
        wait(6000);
        expect(booked()).toBe(20);
    });
    it("tells the whole week in text for people who do not see the scene", () => {
        motion(true);
        expect(screen.getAllByRole("heading", { level: 2 }).map(item => item.textContent)).toEqual(["Caen las citas", "Todo confirmado", "Semana llena"]);
    });
});

describe("landing demo", () => {
    it("books a sample appointment and shows it to the owner without calling the server", async () => {
        const fetch = vi.fn();
        vi.stubGlobal("fetch", fetch);
        render(createElement(LiveDemo));
        expect(screen.getByRole("button", { name: "Confirmar" })).toHaveProperty("disabled", true);
        expect(screen.getByText("3 citas")).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Martes 12" }));
        await userEvent.click(screen.getByRole("button", { name: "1:00 p. m." }));
        await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));
        const result = screen.getByText("Cita confirmada");
        expect(result.textContent).toContain("Martes 12, 1:00 p. m.");
        await waitFor(() => expect(document.activeElement).toBe(result));
        expect(screen.getByText("4 citas")).toBeTruthy();
        expect(screen.getAllByRole("listitem")[2].textContent).toContain("Laura Mena");
        await userEvent.click(screen.getByRole("button", { name: "Probar otra vez" }));
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Lunes 11" })));
        expect(screen.getByText("3 citas")).toBeTruthy();
        expect(fetch).not.toHaveBeenCalled();
    });
    it("changes business and counts seats for a group", async () => {
        render(createElement(LiveDemo));
        await userEvent.click(screen.getByRole("button", { name: "Ejercicio" }));
        expect(screen.getByText("Punto Fuerte")).toBeTruthy();
        await userEvent.click(screen.getByRole("button", { name: "Jueves 14" }));
        await userEvent.click(screen.getByRole("button", { name: /^9:00 a\. m\./ }));
        await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));
        expect(screen.getByText("9 de 12 cupos", { selector: "[data-new] span" })).toBeTruthy();
    });
    it("never starts the automatic sample over a choice already made", () => {
        vi.useFakeTimers();
        let show = () => {};
        vi.stubGlobal("matchMedia", () => ({ matches: false }));
        vi.stubGlobal("IntersectionObserver", class {
            constructor(callback: (entries: { isIntersecting: boolean }[]) => void) { show = () => callback([{ isIntersecting: true }]); }
            observe() {}
            disconnect() {}
        });
        render(createElement(LiveDemo));
        fireEvent.click(screen.getByRole("button", { name: "Miércoles 13" }));
        act(() => { show(); vi.advanceTimersByTime(5000); });
        expect(screen.getByRole("button", { name: "Miércoles 13" }).getAttribute("aria-pressed")).toBe("true");
        expect(screen.queryByText("Cita confirmada")).toBeNull();
        cleanup();
        render(createElement(LiveDemo));
        act(() => { show(); vi.advanceTimersByTime(5000); });
        expect(screen.getByText("Cita confirmada")).toBeTruthy();
    });
    it("never offers an hour that is already taken", () => {
        for (const { minutes } of demoTrades) for (const free of freeTimes) for (const at of bookedTimes)
            expect(free + minutes <= at || at + 30 <= free).toBe(true);
    });
    it("previews the visitor's own cover", async () => {
        render(createElement(CoverBuilder, null, "Crear"));
        await userEvent.type(screen.getByLabelText("¿Cómo se llama tu negocio?"), "Café Luna");
        expect(screen.getByText("Café Luna")).toBeTruthy();
        expect(screen.getByText("CL")).toBeTruthy();
        const color = screen.getByRole("button", { name: "Azul" });
        await userEvent.click(color);
        expect(color.getAttribute("aria-pressed")).toBe("true");
    });
});
