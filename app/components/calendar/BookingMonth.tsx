import type { BookingSlot } from "@/app/lib/flexible-schedule";
import { calendarDate, dayKey, monthDays, parseDay } from "@/app/lib/calendar";
import { dateFormat, t } from "@/app/lib/i18n";
import MonthGrid, { CalendarKeyboardHelp } from "./MonthGrid";

const dateLabel = dateFormat({ dateStyle: "full", timeZone: "UTC" });
const helpId = "booking-month-help";

/** El mes completo con cuántos horarios publicados tiene cada día. Tocar un día lo abre. */
export default function BookingMonth({ byDay, day, onOpenDay, disabled }: {
    byDay: Map<string, BookingSlot[]>; day: string; onOpenDay: (day: string) => void; disabled: boolean;
}) {
    const month = day.slice(0, 7), today = calendarDate(new Date());
    return <div className="@container">
        <MonthGrid label={t("Mes de tu cita")} keyboardHelpId={helpId} className="gap-px overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100">
            {monthDays(parseDay(`${month}-01`)!).map(date => {
                const key = dayKey(date), count = byDay.get(key)?.length ?? 0;
                const text = `${count} ${count === 1 ? "horario" : "horarios"}`;
                return <button key={key} data-calendar-day={key} type="button" disabled={disabled || !count} onClick={() => onOpenDay(key)}
                    aria-label={`${dateLabel.format(date)}, ${count ? text : t("sin horarios disponibles")}`}
                    aria-pressed={key === day} aria-current={key === today ? "date" : undefined}
                    className={`flex min-h-14 min-w-0 flex-col items-center gap-1 p-1.5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-700 sm:min-h-[4.5rem] @2xl:items-stretch ${count ? "bg-surface text-ink hover:bg-brand-50" : "bg-surface text-neutral-500"}`}>
                    <span className={`grid size-7 shrink-0 place-items-center rounded-full text-sm @2xl:self-end ${key === day ? "bg-brand-700 font-semibold text-on-brand" : count ? "font-semibold" : ""} ${key === today && key !== day ? "underline decoration-2 underline-offset-4" : ""}`}>{date.getUTCDate()}</span>
                    {count > 0 && <>
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-brand @2xl:hidden" />
                        <span aria-hidden="true" className="hidden truncate rounded border-l-[3px] border-brand bg-brand-50 px-1.5 py-1 text-left text-xs font-medium text-brand-900 @2xl:block">{text}</span>
                    </>}
                </button>;
            })}
        </MonthGrid>
        <CalendarKeyboardHelp hidden id={helpId} />
        <p className="mt-2 text-xs text-neutral-600">{t("Toca un día para ver sus horas.")}</p>
    </div>;
}
