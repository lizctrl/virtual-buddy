// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import WeekViewport, { revealWeekDay } from "@/app/components/calendar/WeekViewport";
import WeekView from "@/app/components/calendar/WeekView";
import BookingCalendar from "@/app/components/calendar/BookingCalendar";
import { parseDay } from "@/app/lib/calendar";
import type { BookingSlot } from "@/app/lib/flexible-schedule";

// jsdom has no layout: rectangle cases below deliberately supply synthetic geometry.
const start = "2099-01-05", selected = "2099-01-11";
const days = Array.from({ length: 7 }, (_, i) => new Date(+parseDay(start)! + i * 86400000));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
function geometry(left: number, right: number, scrollLeft = 0) {
    const view = document.createElement("div");
    const day = document.createElement("button");
    day.dataset.weekDay = selected;
    view.append(day);
    Object.defineProperty(view, "clientWidth", { value: 320 });
    Object.defineProperty(view, "clientLeft", { value: 1 });
    view.getBoundingClientRect = () => ({ left: 10 } as DOMRect);
    day.getBoundingClientRect = () => ({ left, right } as DOMRect);
    view.scrollLeft = scrollLeft;
    view.scrollTop = 700;
    return view;
}

describe("VB-62 selected weekday scroll geometry", () => {
    it("reveals a day beyond the right edge without scrolling vertically or focusing it", () => {
        const view = geometry(827, 955);
        const focus = document.activeElement;
        revealWeekDay(view, selected);
        expect(view.scrollLeft).toBe(624); // right 955 minus client right 331
        expect(view.scrollTop).toBe(700);
        expect(document.activeElement).toBe(focus);
    });
    it("reveals a column obscured by the sticky hour rail", () => {
        const view = geometry(30, 158, 400);
        revealWeekDay(view, selected);
        expect(view.scrollLeft).toBe(371); // visible left is 10 + 1 + 48
    });
    it("does not move a fully visible selected day or an unknown date", () => {
        const view = geometry(60, 188, 200);
        revealWeekDay(view, selected);
        expect(view.scrollLeft).toBe(200);
        revealWeekDay(view, "2099-01-12");
        expect(view.scrollLeft).toBe(200);
    });
    it("never scrolls before the start of the week", () => {
        const view = geometry(10, 138);
        revealWeekDay(view, selected);
        expect(view.scrollLeft).toBe(0);
    });
});

describe("VB-62 shared week viewport behavior", () => {
    it("resets the time axis only when the week changes, not when selection changes", () => {
        const props = { label: "Semana QA", selected, start, children: null };
        const { rerender } = render(createElement(WeekViewport, props, createElement("button", { "data-week-day": selected }, "Domingo QA")));
        const viewport = screen.getByRole("region", { name: "Semana QA" });
        expect(viewport.tabIndex).toBe(0);
        expect(viewport.scrollTop).toBe(672);
        viewport.scrollTop = 900;
        rerender(createElement(WeekViewport, { ...props, selected: "2099-01-10" }, createElement("button", { "data-week-day": "2099-01-10" }, "Sábado QA")));
        expect(viewport.scrollTop).toBe(900);
        rerender(createElement(WeekViewport, { ...props, start: "2099-01-12" }, createElement("button", null, "Otra semana")));
        expect(viewport.scrollTop).toBe(672);
    });
    it("rechecks the selected column on viewport resize and disconnects the observer", () => {
        let resize!: () => void;
        const observe = vi.fn(), disconnect = vi.fn();
        vi.stubGlobal("ResizeObserver", class {
            constructor(callback: () => void) { resize = callback; }
            observe = observe;
            disconnect = disconnect;
        });
        const props = { label: "Semana QA", selected, start, children: null };
        const { unmount } = render(createElement(WeekViewport, props, createElement("button", { "data-week-day": selected }, "Domingo QA")));
        const viewport = screen.getByRole("region", { name: "Semana QA" });
        Object.defineProperty(viewport, "clientWidth", { value: 320 });
        viewport.getBoundingClientRect = () => ({ left: 0 } as DOMRect);
        within(viewport).getByRole("button").getBoundingClientRect = () => ({ left: 800, right: 928 } as DOMRect);
        resize();
        expect(viewport.scrollLeft).toBe(608);
        expect(observe).toHaveBeenCalledWith(viewport);
        unmount();
        expect(disconnect).toHaveBeenCalledTimes(1);
    });
    it("keeps owner and personal day navigation and the existing list alternative", async () => {
        for (const personal of [false, true]) {
            const onSelect = vi.fn();
            const { unmount } = render(createElement(WeekView, { days, selected, onSelect, byDay: new Map(), blocksForDay: () => [], loading: false, personal, saving: null, actionError: null }));
            const view = screen.getByRole("region", { name: "Cuadrícula semanal desplazable" });
            const sunday = view.querySelector<HTMLButtonElement>(`button[data-week-day="${selected}"]`)!;
            expect(sunday.getAttribute("aria-pressed")).toBe("true");
            await userEvent.click(sunday);
            expect(onSelect).toHaveBeenCalledExactlyOnceWith(selected);
            expect(screen.getByText("Ver citas de la semana como lista")).toBeTruthy();
            unmount();
        }
    });
    it("preserves public slot identity, selection and disabled booking state in week view", async () => {
        const slot: BookingSlot = { id: 5, startsAt: "2099-01-11T15:00:00.000Z", endsAt: "2099-01-11T16:00:00.000Z", durationMinutes: 60, mode: "GROUP", capacity: 3, remaining: 2, venue: null };
        const onChange = vi.fn(), onDayChange = vi.fn();
        const props = { slots: [slot], day: selected, value: "", onChange, onDayChange, disabled: false };
        const { rerender } = render(createElement(BookingCalendar, props));
        await userEvent.click(screen.getByRole("button", { name: "Semana" }));
        const view = screen.getByRole("region", { name: "Disponibilidad semanal desplazable" });
        const radio = within(view).getByRole("radio");
        await userEvent.click(radio);
        expect(onChange).toHaveBeenCalledExactlyOnceWith(slot);
        rerender(createElement(BookingCalendar, { ...props, value: slot.startsAt, disabled: true }));
        expect((radio as HTMLInputElement).checked).toBe(true);
        expect((radio as HTMLInputElement).matches(":disabled")).toBe(true);
        await userEvent.click(radio);
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onDayChange).not.toHaveBeenCalled();
    });
});
