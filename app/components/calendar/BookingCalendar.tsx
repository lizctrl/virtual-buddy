"use client";

import { useEffect, useRef, useState } from "react";
import { calendarDate, dayKey, monthDays, parseDay } from "@/app/lib/calendar";
import type { BookingSlot } from "@/app/lib/flexible-schedule";
import CalendarToolbar, { calendarControl } from "./CalendarToolbar";
import DatePicker from "./DatePicker";
import MonthGrid from "./MonthGrid";
import TimeSlotPicker from "./TimeSlotPicker";
import BookingSlotList from "./BookingSlotList";

type View = "month" | "week" | "day" | "list";
const monthLabel = new Intl.DateTimeFormat("es-CR", { month: "long", year: "numeric", timeZone: "UTC" });
const dayLabel = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const periodDate = new Intl.DateTimeFormat("es-CR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const shortDay = new Intl.DateTimeFormat("es-CR", { weekday: "short", day: "numeric", timeZone: "UTC" });
const time = new Intl.DateTimeFormat("es-CR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "America/Costa_Rica" });

/** Booking views project only public API slots; they never reconstruct availability. */
export default function BookingCalendar({ slots, day, value, onDayChange, onChange, disabled }: {
    slots: BookingSlot[]; day: string; value: string; onDayChange: (day: string) => void;
    onChange: (slot: BookingSlot) => void; disabled: boolean;
}) {
    const [view, setView] = useState<View>("month");
    const heading = useRef<HTMLHeadingElement>(null);
    const monthRef = useRef<HTMLDivElement>(null);
    const weekScroll = useRef<HTMLDivElement>(null);
    const today = calendarDate(new Date());
    const date = parseDay(day) ?? parseDay(today)!;
    const month = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
    const byDay = new Map<string, BookingSlot[]>();
    for (const slot of [...slots].sort((a, b) => a.startsAt.localeCompare(b.startsAt))) {
        const key = calendarDate(new Date(slot.startsAt));
        byDay.set(key, [...(byDay.get(key) ?? []), slot]);
    }
    const times = byDay.get(day) ?? [];
    const weekStart = new Date(+date - ((date.getUTCDay() + 6) % 7) * 86_400_000);
    const week = Array.from({ length: 7 }, (_, i) => new Date(+weekStart + i * 86_400_000));
    const weekKey = dayKey(weekStart);
    useEffect(() => {
        if (view === "week" && weekScroll.current) weekScroll.current.scrollTop = 8 * 84;
    }, [view, weekKey]);

    function chooseDate(next: string) {
        onDayChange(next);
        setView("day");
        requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
    }
    function returnToMonth() {
        setView("month");
        requestAnimationFrame(() => monthRef.current?.querySelector<HTMLButtonElement>(`button[data-calendar-day="${day}"]`)?.focus({ preventScroll: true }));
    }
    function move(offset: number) {
        const next = view === "month" || view === "list" ? new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1)) : new Date(+date + offset * (view === "week" ? 7 : 1) * 86_400_000);
        onDayChange(dayKey(next));
    }
    const title = view === "month" || view === "list" ? monthLabel.format(month) : view === "day" ? dayLabel.format(date) : `${periodDate.format(week[0])} – ${periodDate.format(week[6])}`;

    return <section aria-label="Calendario de reserva" className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <fieldset disabled={disabled} className="relative min-w-0">
            <legend className="sr-only">Elige fecha y horario</legend>
            <div className="border-b border-slate-200 px-3 pb-2 sm:px-5">
                <CalendarToolbar label={title} unit={view === "month" || view === "list" ? "Mes" : view === "week" ? "Semana" : "Día"} onMove={move} onToday={() => onDayChange(today)}>
                    <div aria-label="Vista de disponibilidad" className="flex max-w-full flex-wrap rounded-xl bg-slate-100 p-1">
                        {([["day", "Día"], ["week", "Semana"], ["month", "Mes"], ["list", "Lista"]] as const).map(([key, label]) => <button key={key} type="button" aria-pressed={view === key}
                            className="min-h-11 rounded-lg px-3 text-sm font-medium text-slate-600 transition-colors aria-pressed:bg-white aria-pressed:text-indigo-800 aria-pressed:shadow-sm focus-visible:outline-2 focus-visible:outline-indigo-600"
                            onClick={() => setView(key)}>{label}</button>)}
                    </div>
                </CalendarToolbar>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 text-xs text-slate-600">
                    <p>{view === "list" ? "Selecciona uno de los horarios publicados." : "Selecciona un día y después uno de sus horarios."}</p>
                    <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-2 rounded-full bg-indigo-500" /> Horarios disponibles · Costa Rica</span>
                </div>
            </div>
            {view === "list" ? <BookingSlotList byDay={byDay} monthKey={dayKey(month).slice(0, 7)} value={value} onChange={onChange} disabled={disabled} /> : view === "month" ? <div ref={monthRef}>
                <MonthGrid label="Fechas de reserva" className="gap-px border-t border-slate-100 bg-slate-100">
                    {monthDays(month).map(date => {
                        const key = dayKey(date), available = byDay.get(key) ?? [];
                        return <button key={key} data-calendar-day={key} type="button" onClick={() => chooseDate(key)} aria-pressed={key === day} aria-current={key === today ? "date" : undefined}
                            aria-label={`${dayLabel.format(date)}, ${available.length ? `${available.length} ${available.length === 1 ? "horario disponible" : "horarios disponibles"}` : "sin horarios publicados"}`}
                            className={`group flex min-h-20 min-w-0 flex-col items-start gap-2 bg-white p-1.5 text-left transition-colors hover:bg-indigo-50/70 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-indigo-600 sm:min-h-20 sm:p-2.5 ${key === day ? "bg-indigo-50/70 ring-1 ring-inset ring-indigo-300" : ""} ${key.slice(0, 7) !== dayKey(month).slice(0, 7) ? "text-slate-400" : "text-slate-700"}`}>
                            <span className={`ml-auto flex size-7 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${key === today ? "bg-indigo-700 text-white" : key === day ? "bg-indigo-100 text-indigo-900" : ""}`}>{date.getUTCDate()}</span>
                            {available.length > 0 && <span className="w-full min-w-0">
                                <span className="flex flex-wrap items-center gap-1 text-[10px] font-semibold text-indigo-800"><span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-indigo-500" /><span className="min-w-0 break-words">{available.length}<span className="hidden sm:inline"> {available.length === 1 ? "horario" : "horarios"}</span></span></span>
                                <span className="mt-1 hidden text-[10px] break-words text-slate-500 sm:block">Desde {time.format(new Date(available[0].startsAt))}</span>
                            </span>}
                        </button>;
                    })}
                </MonthGrid>
            </div> : view === "day" ? <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-3 sm:px-5">
                    <h2 ref={heading} tabIndex={-1} className="text-sm font-semibold first-letter:uppercase text-slate-800 focus-visible:outline-2 focus-visible:outline-indigo-600">{dayLabel.format(date)} · {times.length} {times.length === 1 ? "horario" : "horarios"}</h2>
                    <button type="button" className={`${calendarControl} text-xs`} onClick={returnToMonth}>← Ver mes completo</button>
                </div>
                {times.length ? <TimeSlotPicker slots={times} value={value} onChange={onChange} disabled={disabled} day={day} timeline label="Selecciona un bloque horario" /> :
                    <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-6 text-center text-sm text-slate-600"><p>No hay horarios publicados para este día.</p><button type="button" className={calendarControl} onClick={returnToMonth}>Elegir otro día</button></div>}
                <details className="border-t border-slate-100 p-3"><summary className="min-h-11 cursor-pointer py-3 text-xs font-semibold text-indigo-800 focus-visible:outline-2">Ver horarios y cupos como lista</summary><TimeSlotPicker slots={times} value={value} onChange={onChange} disabled={disabled} /></details>
            </> : <>
                <div ref={weekScroll} tabIndex={0} aria-label="Disponibilidad semanal desplazable" className="max-h-[36rem] overflow-auto focus-visible:outline-2 focus-visible:outline-indigo-600">
                    <div className="grid min-w-[56rem] grid-cols-7">
                        {week.map((date, index) => { const key = dayKey(date); return <div key={key} className="min-w-0 border-r border-slate-100 last:border-r-0">
                            <button type="button" onClick={() => chooseDate(key)} aria-pressed={key === day} className="sticky top-0 z-10 min-h-14 w-full border-b border-slate-200 bg-white p-2 text-xs font-semibold first-letter:uppercase text-slate-600 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-900 focus-visible:outline-2 focus-visible:outline-indigo-600">{shortDay.format(date)}<span className="block text-[10px] font-normal">{byDay.get(key)?.length ?? 0} {byDay.get(key)?.length === 1 ? "horario" : "horarios"}</span></button>
                            <TimeSlotPicker slots={byDay.get(key) ?? []} value={value} onChange={onChange} disabled={disabled} timeline day={key} scrollable={false} showHours={index === 0} label={`Horarios de ${dayLabel.format(date)}`} />
                        </div>; })}
                    </div>
                </div>
                <p className="px-4 py-3 text-xs text-slate-500">Desplaza la semana o abre un día para ver sus horarios y cupos como lista.</p>
            </>}
            <details className="border-t border-slate-100 px-4 py-2 text-xs text-slate-600"><summary className="min-h-11 cursor-pointer py-3 focus-visible:outline-2 focus-visible:outline-indigo-600">Ir a una fecha concreta</summary>
                <DatePicker value={day} onChange={chooseDate} label="Fecha de reserva" disabled={disabled} />
            </details>
        </fieldset>
    </section>;
}
