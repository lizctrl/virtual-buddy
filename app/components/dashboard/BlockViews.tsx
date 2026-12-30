"use client";

import { closedDay as closed } from "./panel-styles";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import MonthGrid, { CalendarKeyboardHelp } from "@/app/components/calendar/MonthGrid";
import { clipRanges, coversRange, mergeRanges, type Range } from "@/app/lib/block-ranges";
import { parseDay } from "@/app/lib/calendar";
import { dayMinutes, dayOf, dayRange, daysIn, isWholeDay, minuteOf, monthGrid, monthRange, rangeText, slotMinutes, wallOf, weekRange } from "./block-selection";
import { spokenTime } from "./schedule-block-form";
import { dateFormat, t } from "@/app/lib/i18n";
import { cellProps } from "./use-calendar-selection";

export type SavedBlock = Range & { id: number; reason?: string | null };
/** Una cita o un evento grupal; `seats` son las reservas activas. */
export type Booking = Range & { id: number; title: string; seats: number };
type Shared = { today: string; limit: number; /** Selección a la vista, también mientras se arrastra. */ draft: Range[]; saved: SavedBlock[] };
export type DayInfo = { open: Range[]; bookings: Booking[] };

const monthName = dateFormat({ month: "long", timeZone: "UTC" });
const dayName = dateFormat({ weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const shortWeekday = dateFormat({ weekday: "short", timeZone: "UTC" });
const pendingLook = "bg-warning-100 text-warning-900 ring-2 ring-inset ring-warning-400";
const blockedLook = "bg-blocked-100 text-blocked-900";
const focusRing = "focus-visible:z-20 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-700";
const bookingsText = (bookings: Booking[]) => { const seats = bookings.reduce((total, booking) => total + booking.seats, 0); return !seats ? "" : seats === 1 ? t("1 reserva") : t("{count} reservas", { count: seats }); };

/** Lo elegido y lo bloqueado de un tramo. */
function stateOf(range: Range, draft: Range[], saved: Range[]) {
    const chosen = clipRanges(draft, range), blocked = clipRanges(saved, range);
    const full = coversRange(mergeRanges(blocked), range);
    return { chosen, blocked, full, picked: !full && chosen.length > 0 && coversRange(mergeRanges([...chosen, ...blocked]), range) };
}

export function BlockLegend() {
    return <ul aria-label={t("Colores del calendario")} className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-neutral-700">
        {([[t("Disponible"), "border border-success-300 bg-success-100"], [t("Seleccionado"), pendingLook], [t("Bloqueado"), "border border-blocked-200 bg-blocked-100 text-blocked-500"], [t("Cerrado"), `border border-line ${closed}`]] as const).map(([text, look]) =>
            <li key={text} className="flex items-center gap-2"><span aria-hidden="true" className={`grid size-4 place-items-center rounded ${look}`}>{text === t("Bloqueado") && <AppIcon name="block" className="size-3" />}</span>{text}</li>)}
    </ul>;
}

export function YearView({ day, today, draft, saved }: Shared & { day: string }) {
    const year = day.slice(0, 4);
    return <div role="group" aria-label={t("Meses de {year}", { year })} className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
        {Array.from({ length: 12 }, (_, index) => {
            const month = `${year}-${String(index + 1).padStart(2, "0")}`, range = monthRange(month);
            const usable = { start: Math.max(range.start, wallOf(today)), end: range.end };
            const past = usable.start >= usable.end;
            const { full, picked, chosen, blocked } = past ? { full: false, picked: false, chosen: [], blocked: [] } : stateOf(usable, draft, saved);
            const status = full ? t("Bloqueado") : picked ? t("Seleccionado") : [chosen.length ? t("Selección parcial") : "", blocked.length ? t("Bloqueo parcial") : ""].filter(Boolean).join(" · ");
            const name = monthName.format(parseDay(`${month}-01`)!);
            return <button key={month} type="button" {...cellProps("month", range)} disabled={past} aria-pressed={picked} aria-current={month === today.slice(0, 7) ? "date" : undefined}
                aria-label={[t("{month} de {year}", { month: name, year }), status.toLowerCase()].filter(Boolean).join(", ")}
                className={`flex min-w-0 flex-col items-stretch rounded-xl border p-2.5 text-left transition-colors sm:p-3 ${focusRing} disabled:opacity-40 ${full ? `border-blocked-200 ${blockedLook}` : picked ? `border-transparent ${pendingLook}` : "border-line bg-surface enabled:hover:border-brand-300 enabled:hover:bg-brand-50"}`}>
                <span className={`block font-semibold first-letter:uppercase ${month === today.slice(0, 7) ? "text-brand-700 underline decoration-2 underline-offset-4" : ""}`}>{name}</span>
                <span aria-hidden="true" className="mt-2 grid grid-cols-7 gap-0.5 text-center text-[10px] leading-4">
                    {monthGrid(month).map(date => {
                        const inMonth = date.slice(0, 7) === month, state = stateOf(dayRange(date), draft, saved);
                        return <span key={date} className={`rounded-[4px] ${!inMonth ? "invisible" : full || picked ? "" : state.full ? blockedLook : state.chosen.length ? "bg-warning-200 text-warning-900" : state.blocked.length ? "text-blocked-900 underline decoration-2" : date < today ? "text-neutral-400" : ""}`}>{Number(date.slice(8))}</span>;
                    })}
                </span>
                <span className="mt-1.5 flex min-h-4 items-center gap-1 text-xs font-semibold">{(full || blocked.length > 0) && <AppIcon name="block" className="size-3.5 shrink-0" />}{picked && <AppIcon name="success" className="size-3.5 shrink-0 stroke-[3]" />}<span className="min-w-0">{status}</span></span>
            </button>;
        })}
    </div>;
}

// La misma altura para los días y para el botón de su semana.
const rowHeight = "h-14 sm:h-[clamp(4.75rem,calc((100dvh-30rem)/6),6.5rem)]";

export function MonthView({ day, today, draft, saved, infoFor }: Shared & { day: string; infoFor: (day: string) => DayInfo | null }) {
    const days = monthGrid(day), month = day.slice(0, 7);
    return <div className="flex min-w-0 gap-1">
        <div className="w-7 shrink-0 sm:w-9">
            <div aria-hidden="true" className="invisible py-2 text-[10px] sm:text-xs">S</div>
            <div className="grid gap-1">
                {days.filter((_, index) => index % 7 === 0).map(first => {
                    const week = weekRange(first), usable = { start: Math.max(week.start, wallOf(today)), end: week.end };
                    const text = t("Semana del {week}", { week: rangeText(week, today) });
                    return <button key={first} type="button" {...cellProps("week", week)} disabled={usable.start >= usable.end} aria-pressed={usable.start < usable.end && stateOf(usable, draft, saved).picked}
                        aria-label={t("Seleccionar semana del {week}", { week: rangeText(week, today) })} title={text}
                        className={`${rowHeight} grid w-full place-items-center rounded-lg text-neutral-500 transition-colors enabled:hover:bg-warning-100 enabled:hover:text-warning-900 aria-pressed:bg-warning-100 aria-pressed:text-warning-900 disabled:opacity-30 ${focusRing}`}>
                        <span aria-hidden="true" className="h-3/5 w-1.5 rounded-full bg-current opacity-50" /></button>;
                })}
            </div>
        </div>
        <div className="min-w-0 flex-1">
            <CalendarKeyboardHelp id="block-month-help" hidden />
            <MonthGrid className="gap-1" keyboardHelpId="block-month-help">
                {days.map(date => {
                    const range = dayRange(date), past = date < today;
                    const { chosen, blocked, full, picked } = stateOf(range, draft, saved), info = infoFor(date);
                    const reservations = info ? bookingsText(info.bookings) : "";
                    const hours = (ranges: Range[]) => ranges.length > 1 ? t("{count} tramos", { count: ranges.length }) : `${spokenTime(minuteOf(ranges[0].start))} – ${spokenTime(minuteOf(ranges[0].end))}`;
                    const isClosed = info && !info.open.length;
                    const spoken = [picked ? t("seleccionado") : chosen.length ? t("selección parcial, {chosen}", { chosen: hours(chosen) }) : "", full ? t("bloqueado") : blocked.length && !picked ? t("bloqueo parcial, {hours}", { hours: hours(blocked) }) : "",
                        !full && !picked && info ? isClosed ? t("cerrado") : t("disponible") : "", reservations].filter(Boolean).join(", ");
                    return <button key={date} type="button" data-calendar-day={date} {...cellProps("day", range)} disabled={past} aria-pressed={picked} aria-current={date === today ? "date" : undefined}
                        aria-label={`${dayName.format(parseDay(date)!)}, ${past ? t("ya pasó") : spoken}`}
                        className={`${rowHeight} relative flex min-w-0 flex-col items-center gap-0.5 overflow-hidden rounded-lg p-1 text-left text-xs transition-colors sm:items-stretch sm:p-1.5 ${focusRing} disabled:opacity-40 ${full ? blockedLook : picked ? pendingLook : past || !info ? "bg-surface" : isClosed ? `${closed} enabled:hover:bg-neutral-100` : "bg-success-100 enabled:hover:bg-success-200"} ${date.slice(0, 7) === month ? "text-ink" : "text-neutral-500"}`}>
                        <span className={`grid h-6 min-w-6 shrink-0 place-items-center self-center rounded-full px-1 text-sm font-semibold sm:self-start ${date === today ? "text-brand-800 ring-2 ring-brand-700 ring-inset" : ""}`}>{Number(date.slice(8))}</span>
                        <span aria-hidden="true" className="flex min-w-0 gap-0.5 xl:flex-col">
                            {(full || blocked.length > 0 && !picked) && <span className="flex min-w-0 items-center gap-1 rounded text-blocked-900 xl:bg-blocked-100 xl:px-1"><AppIcon name="block" className="size-3.5 shrink-0 text-blocked-500" /><span className="hidden truncate xl:inline">{full ? t("Bloqueado") : hours(blocked)}</span></span>}
                            {chosen.length > 0 && !full && <span className="flex min-w-0 items-center gap-1 rounded text-warning-900 xl:bg-warning-100 xl:px-1"><AppIcon name={picked ? "success" : "hours"} className="size-3.5 shrink-0 stroke-[2.5]" /><span className="hidden truncate xl:inline">{picked ? t("Seleccionado") : hours(chosen)}</span></span>}
                            {reservations && <span className="flex min-w-0 items-center gap-1 xl:px-1"><AppIcon name="profile" className="size-3.5 shrink-0" /><span className="hidden truncate xl:inline">{reservations}</span></span>}
                        </span>
                    </button>;
                })}
            </MonthGrid>
        </div>
    </div>;
}

const slotHeight = 26;
const slots = Array.from({ length: dayMinutes / slotMinutes }, (_, index) => index * slotMinutes);

/** Semana y Día: las 24 horas, con el primer horario de atención a la vista. */
export function HoursView({ days, today, limit, draft, saved, infoFor, onDetails }: Shared & { days: string[]; infoFor: (day: string) => DayInfo | null; /** Abre el detalle de un tramo elegido. */ onDetails: (start: number, trigger: HTMLElement) => void }) {
    const scroll = useRef<HTMLDivElement>(null);
    const infos = days.map(infoFor), first = days[0];
    const opening = Math.min(...infos.flatMap(info => info?.open.map(range => minuteOf(range.start)) ?? []), 24 * 60);
    const openAt = opening === 24 * 60 ? 8 * 60 : opening;
    useEffect(() => { if (scroll.current) scroll.current.scrollTop = Math.max(0, openAt / slotMinutes * slotHeight - 6); }, [openAt, first]);
    const initial = Math.max(limit, wallOf(days.find(day => day >= today) ?? first, openAt));
    const [focused, setFocused] = useState<number | null>(null);
    const tabStop = focused !== null && days.includes(dayOf(focused)) && focused >= limit ? focused : initial;

    function navigate(event: KeyboardEvent<HTMLDivElement>) {
        const step = { ArrowDown: slotMinutes, ArrowUp: -slotMinutes, ArrowRight: dayMinutes, ArrowLeft: -dayMinutes }[event.key];
        const from = Number((event.target as HTMLElement).closest<HTMLElement>('[data-kind="slot"]')?.dataset.start);
        if (!step || !Number.isFinite(from) || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        event.currentTarget.querySelector<HTMLElement>(`[data-kind="slot"][data-start="${from + step}"]:not(:disabled)`)?.focus();
    }
    const single = days.length === 1;
    const columns = { gridTemplateColumns: `3.75rem repeat(${days.length}, minmax(0, 1fr))` };
    const place = (range: Range) => ({ top: minuteOf(range.start) / slotMinutes * slotHeight + 1, height: (range.end - range.start) / slotMinutes * slotHeight - 2 });

    return <div ref={scroll} data-scroll role="group" aria-label={t("Horas para bloquear. Usa las flechas para recorrerlas y Enter o Espacio para elegir.")} onKeyDown={navigate}
        className="relative h-[clamp(20rem,calc(100dvh-28.5rem),46rem)] overflow-y-auto overscroll-contain rounded-xl border border-line">
        <div className="sticky top-0 z-30 grid border-b border-line bg-surface" style={columns}>
            <span />
            {days.map(day => {
                const range = dayRange(day), { full, picked } = stateOf(range, draft, saved);
                return <button key={day} type="button" {...cellProps("head", range)} disabled={day < today} aria-pressed={picked} aria-current={day === today ? "date" : undefined}
                    aria-label={full ? t("Todo el día, {day}, bloqueado", { day: dayName.format(parseDay(day)!) }) : t("Todo el día, {day}", { day: dayName.format(parseDay(day)!) })}
                    className={`m-0.5 flex min-h-11 min-w-0 items-center justify-center gap-x-1.5 rounded-lg text-xs font-medium transition-colors ${single ? "flex-row text-sm" : "flex-col sm:flex-row sm:text-sm"} ${focusRing} disabled:opacity-40 ${full ? blockedLook : picked ? pendingLook : "enabled:hover:bg-brand-50"}`}>
                    {single ? t("Todo el día") : <><span>{shortWeekday.format(parseDay(day)!).replace(".", "")}</span><span className={`grid h-6 min-w-6 place-items-center rounded-full font-semibold ${day === today ? "text-brand-800 ring-2 ring-brand-700 ring-inset" : ""}`}>{Number(day.slice(8))}</span></>}
                    {full && <AppIcon name="block" className="size-3.5 shrink-0" />}
                </button>;
            })}
        </div>
        <div className="grid" style={columns}>
            <div aria-hidden="true" className="bg-surface">{slots.map(minutes => <div key={minutes} style={{ height: slotHeight }} className={`pr-2 text-right text-[11px] leading-none whitespace-nowrap ${minutes % 60 ? "text-neutral-500" : "font-semibold text-ink"}`}><span className="relative top-1">{spokenTime(minutes)}</span></div>)}</div>
            {days.map((day, index) => {
                const info = infos[index], range = dayRange(day), blocked = saved.flatMap(block => clipRanges([block], range).map(part => ({ ...block, ...part }))), chosen = clipRanges(draft, range);
                const name = dayName.format(parseDay(day)!);
                return <div key={day} className="relative min-w-0 border-l border-line">
                    {slots.map(minutes => {
                        const start = range.start + minutes, slot = { start, end: start + slotMinutes }, past = start < limit;
                        const open = info?.open.some(item => item.start < slot.end && item.end > start), state = stateOf(slot, draft, saved);
                        const status = [past ? t("ya pasó") : state.full ? t("bloqueado") : state.chosen.length ? t("seleccionado") : info ? open ? t("disponible") : t("cerrado") : "", info?.bookings.some(item => item.start < slot.end && item.end > start) ? t("con reserva") : ""].filter(Boolean).join(", ");
                        return <button key={minutes} type="button" {...cellProps("slot", slot)} disabled={past} tabIndex={start === tabStop ? 0 : -1} aria-pressed={state.picked}
                            aria-label={`${name}, ${spokenTime(minutes)}, ${status}`} onFocus={() => setFocused(start)} style={{ height: slotHeight }}
                            className={`block w-full border-t ${minutes % 60 ? "border-line/60" : "border-neutral-300"} ${focusRing} focus-visible:relative disabled:opacity-50 ${open ? "bg-success-100 enabled:hover:bg-success-200" : info ? `${closed} enabled:hover:bg-neutral-100` : "bg-surface"}`} />;
                    })}
                    {info?.bookings.flatMap(booking => clipRanges([booking], range).map(part => <div key={`booking-${booking.id}`} aria-hidden="true" style={place(part)} className="pointer-events-none absolute right-1 left-1 z-[12] flex items-start gap-1 overflow-hidden rounded-md border border-l-4 border-success-500 bg-surface px-1 text-[11px] leading-5 text-success-900">
                        <AppIcon name={booking.seats > 1 ? "clients" : "profile"} className="mt-1 size-3 shrink-0" /><span className="truncate">{booking.title}</span></div>))}
                    {blocked.map(block => <div key={`block-${block.id}`} aria-hidden="true" style={place(block)} className="pointer-events-none absolute inset-x-0.5 z-10 flex items-start gap-1 overflow-hidden rounded-md border border-blocked-200 bg-blocked-100 px-1.5 text-xs leading-5 font-semibold text-blocked-900">
                        <AppIcon name="block" className="mt-1 size-3.5 shrink-0" /><span className="truncate">{block.reason || t("Bloqueado")}</span></div>)}
                    {chosen.map(part => <div key={part.start} style={place(part)} className="pointer-events-none absolute inset-x-0.5 z-[11] rounded-md border-2 border-warning-400 bg-warning-100/90 text-xs text-warning-900">
                        <div className="flex h-full items-start gap-1 overflow-hidden px-1 leading-5"><span className={`min-w-0 flex-1 font-semibold ${single ? "truncate" : "max-sm:hidden"}`}>{isWholeDay(part) ? t("Todo el día") : `${spokenTime(minuteOf(part.start))} – ${minuteOf(part.end) ? spokenTime(minuteOf(part.end)) : t("medianoche")}`}</span>
                            <button type="button" aria-label={t("Editar {part}", { part: rangeText(part, today) })} title={t("Editar horas y motivo")} onClick={event => onDetails(part.start, event.currentTarget)}
                                className={`pointer-events-auto grid size-6 shrink-0 place-items-center rounded hover:bg-warning-200 focus-visible:outline-2 focus-visible:outline-brand-700 ${part.end - part.start < 2 * slotMinutes ? "-mt-0.5" : ""}`}><AppIcon name="edit" className="size-3.5" /></button></div>
                        {!isWholeDay(part) && <><span aria-hidden="true" className="absolute -top-1.5 left-1/2 size-2.5 -translate-x-1/2 rounded-full border-2 border-warning-500 bg-surface" /><span aria-hidden="true" className="absolute -bottom-1.5 left-1/2 size-2.5 -translate-x-1/2 rounded-full border-2 border-warning-500 bg-surface" /></>}
                    </div>)}
                </div>;
            })}
        </div>
    </div>;
}

/** Los días del periodo que se ve: para cargar sus horarios y citas. */
export const visibleDays = (view: "year" | "month" | "week" | "day", day: string) => view === "month" ? monthGrid(day) : view === "week" ? daysIn(weekRange(day)) : view === "day" ? [day] : [];
