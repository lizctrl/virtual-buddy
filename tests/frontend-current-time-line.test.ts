// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import CurrentTimeLine from "@/app/components/calendar/CurrentTimeLine";

afterEach(() => { cleanup(); vi.useRealTimers(); });

it("places the current time by minutes of the Costa Rica day, whatever the label format", () => {
    vi.useFakeTimers({ now: new Date("2027-01-04T04:30:00Z") });
    render(createElement(CurrentTimeLine, { day: "2027-01-03", minuteHeight: 2 }));
    expect(screen.getByLabelText(/^Hora actual 10:30/).style.top).toBe(`${22.5 * 60 * 2}px`);
});
