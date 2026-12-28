import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { calendarDate } from "@/app/lib/calendar";

/** The given day of next month (Costa Rica), always in the future. */
export function nextMonthDay(date: number) {
    const [year, month] = calendarDate(new Date()).split("-").map(Number);
    return new Date(Date.UTC(year, month, date)).toISOString().slice(0, 10);
}
export function dayCell(date: number) {
    return document.querySelector<HTMLButtonElement>(`[data-calendar-day="${nextMonthDay(date)}"]`)!;
}
export const chosen = (date: number) => dayCell(date).getAttribute("aria-pressed") === "true";

/** Next month, from the 4th to the 6th without the 5th: two dates, using the real calendar. */
export async function pickTwoDates() {
    await userEvent.click(screen.getByRole("button", { name: "Elegir inicio y fin" }));
    await userEvent.click(screen.getByRole("button", { name: "mes siguiente" }));
    await userEvent.click(dayCell(4));
    await userEvent.click(dayCell(6));
    await userEvent.click(dayCell(5));
}
