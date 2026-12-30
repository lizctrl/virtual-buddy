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

/** Agregar fechas shows service and venue as one line; the lists open on request. */
export async function openBasics() {
    const change = screen.queryByRole("button", { name: "Cambiar servicio y lugar" });
    if (change) await userEvent.click(change);
}
/** The first service and venue: by default neither is defined. */
export async function pickBasics() {
    await openBasics();
    for (const name of ["Servicio", "Lugar de atención"]) {
        const select = screen.getByRole("combobox", { name }) as HTMLSelectElement;
        await userEvent.selectOptions(select, select.options[1]);
    }
}

/** Next month, from the 4th to the 6th without the 5th: two dates, using the real calendar. */
export async function pickTwoDates() {
    await pickBasics();
    await userEvent.click(screen.getByRole("button", { name: "mes siguiente" }));
    await userEvent.click(dayCell(4));
    await userEvent.click(dayCell(6));
    await userEvent.click(dayCell(5));
}
