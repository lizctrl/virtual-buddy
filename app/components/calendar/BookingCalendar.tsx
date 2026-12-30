"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import { calendarDate, dayKey, parseDay } from "@/app/lib/calendar";
import { useUrlPlace } from "@/app/lib/url-place";
import type { BookingSlot } from "@/app/lib/flexible-schedule";
import { calendarControl } from "./CalendarToolbar";
import BookingMonth from "./BookingMonth";
import BookingWeek from "./BookingWeek";
import DatePicker from "./DatePicker";
import TimeSlotPicker from "./TimeSlotPicker";
import { dateFormat, t } from "@/app/lib/i18n";
import ViewSwitcher, { type CalendarViewKey } from "./ViewSwitcher";

const dayLabel = dateFormat({ weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const weekLabel = dateFormat({ day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const monthLabel = dateFormat({ month: "long", year: "numeric", timeZone: "UTC" });
const weekdayLetter = dateFormat({ weekday: "narrow", timeZone: "UTC" });

type BookingView = Exclude<CalendarViewKey, "list">;
const viewPlaces: Record<BookingView, string> = { day: "dia", week: "semana", month: "mes" };

/** Lunes a domingo de la semana de `day`. */
function weekOf(day: string) {
    const date = parseDay(day)!, monday = +date - (date.getUTCDay() + 6) % 7 * 86_400_000;
    return Array.from({ length: 7 }, (_, index) => new Date(monday + index * 86_400_000));
}

/** Día, Semana y Mes, con la misma forma que la Agenda. Solo proyecta los horarios públicos de la API; no deduce
 *  disponibilidad. Devuelve celdas para la cuadrícula de quien lo usa: en computadora el mes pequeño va a la derecha. */
export default function BookingCalendar({ slots, day, value, onDayChange, onChange, onConfirm, disabled }: {
    slots: BookingSlot[]; day: string; value: string; onDayChange: (day: string) => void;
    onChange: (slot: BookingSlot) => void; onConfirm: () => void; disabled: boolean;
}) {
    const hours = useRef<HTMLElement>(null);
    const toolbar = useRef<HTMLDivElement>(null);
    const [view, setView] = useUrlPlace<BookingView>("vista", viewPlaces, "day");
    const [chosen, setChosen] = useState(0);
    // Al elegir un día, el foco pasa a su título; si ya trae una hora elegida, pasa a esa hora.
    useEffect(() => {
        if (!chosen) return;
        const hour = hours.current?.querySelector<HTMLElement>("input:checked");
        if (hour) { hour.focus({ preventScroll: true }); hour.scrollIntoView({ block: "nearest" }); return; }
        toolbar.current?.querySelector<HTMLElement>("h3")?.focus({ preventScroll: true });
        toolbar.current?.scrollIntoView({ block: "nearest" });
    }, [chosen]);

    const byDay = new Map<string, BookingSlot[]>();
    for (const slot of [...slots].sort((a, b) => a.startsAt.localeCompare(b.startsAt))) {
        const key = calendarDate(new Date(slot.startsAt));
        byDay.set(key, [...(byDay.get(key) ?? []), slot]);
    }
    const days = [...byDay.keys()];
    const week = weekOf(day), weekKeys = week.map(dayKey);
    const times = byDay.get(day) ?? [];
    const shown = view === "week" ? weekKeys.flatMap(key => byDay.get(key) ?? []) : times;
    const venue = view !== "month" && shown.length && shown.every(slot => slot.venue?.id === shown[0].venue?.id) ? shown[0].venue : null;
    const label = dayLabel.format(parseDay(day)!);
    const title = view === "day" ? label : view === "week" ? weekLabel.formatRange(week[0], week[6]) : monthLabel.format(parseDay(day)!);
    const unit = view === "day" ? t("Día") : view === "week" ? t("Semana") : t("Mes");
    // Las flechas van al período anterior o siguiente que tenga horarios y lo abren en su primer día.
    const periodOf = (key: string) => view === "day" ? key : view === "week" ? dayKey(weekOf(key)[0]) : key.slice(0, 7);
    const current = periodOf(day);
    const next = days.find(key => periodOf(key) > current);
    const before = days.findLast(key => periodOf(key) < current);
    const previous = before && days.find(key => periodOf(key) === periodOf(before));

    function openDay(selected: string) {
        if (selected !== day) onDayChange(selected);
        if (view === "month" || view === "week") setView("day");
        setChosen(count => count + 1);
    }

    /** En Semana no cabe confirmar: la hora queda elegida y se abre en su día. */
    function openHour(slot: BookingSlot) {
        onChange(slot);
        setView("day");
        setChosen(count => count + 1);
    }

    return <>
        <div ref={toolbar} className="flex min-w-0 scroll-mt-20 flex-wrap items-center justify-between gap-x-3 gap-y-3 lg:col-span-2">
            <h3 id="booking-hours-title" tabIndex={-1} aria-live="polite" className="min-w-0 flex-1 text-base font-semibold tracking-tight text-ink first-letter:uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700 sm:text-xl">{title}</h3>
            <div className="order-last w-full sm:order-none sm:w-auto"><ViewSwitcher label={t("Vista del calendario")} value={view} onChange={next => setView(next as BookingView)} list={false} /></div>
            <div className="flex shrink-0 justify-end gap-1 sm:flex-1">
                <button type="button" className={calendarControl} aria-label={t("{unit} anterior con horarios", { unit })} disabled={disabled || !previous} onClick={() => previous && onDayChange(previous)}><ChevronLeft aria-hidden="true" className="size-4" /></button>
                <button type="button" className={calendarControl} aria-label={t("{unit} siguiente con horarios", { unit })} disabled={disabled || !next} onClick={() => next && onDayChange(next)}><ChevronRight aria-hidden="true" className="size-4" /></button>
            </div>
        </div>
        {view !== "month" && <div className="-mt-2 hidden min-w-0 lg:col-start-2 lg:row-start-2 lg:block">
            <DatePicker bare label={t("Día de tu cita")} value={day} availableDays={days} disabled={disabled}
                onChange={selected => { if (selected !== day) onDayChange(selected); setChosen(count => count + 1); }} />
        </div>}
        <section ref={hours} aria-labelledby="booking-hours-title" className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-2">
            {/* En celular, la semana del día elegido hace de calendario pequeño. */}
            {view === "day" && <div role="group" aria-label={t("Días de la semana")} className="mb-3 grid grid-cols-7 lg:hidden">
                {week.map((date, index) => {
                    const key = weekKeys[index], available = byDay.has(key);
                    return <button key={key} type="button" disabled={disabled || !available} aria-pressed={key === day}
                        aria-label={`${dayLabel.format(date)}, ${available ? t("con horarios") : t("sin horarios")}`} onClick={() => key !== day && onDayChange(key)}
                        className="group/day flex min-h-16 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl text-neutral-500 focus-visible:outline-2 focus-visible:outline-brand-700 enabled:text-ink">
                        <span aria-hidden="true" className="text-xs font-medium text-neutral-600">{weekdayLetter.format(date)}</span>
                        <span aria-hidden="true" className={`grid size-9 place-items-center rounded-full text-base ${key === day ? "bg-brand-700 font-semibold text-on-brand" : available ? "font-semibold group-hover/day:bg-brand-100" : ""}`}>{date.getUTCDate()}</span>
                        <span aria-hidden="true" className={`size-1 rounded-full ${available ? "bg-brand" : ""}`} />
                    </button>;
                })}
            </div>}
            {venue && <p className="mb-3 flex min-w-0 gap-1.5 text-sm text-neutral-700 [overflow-wrap:anywhere]"><AppIcon name="location" className="mt-0.5 size-4 shrink-0 text-brand" /><span>{venue.name}{venue.address && ` · ${venue.address}`}{venue.information && <span className="block">{venue.information}</span>}</span></p>}
            {view === "month" ? <BookingMonth byDay={byDay} day={day} onOpenDay={openDay} disabled={disabled} />
                : !shown.length ? <p className="text-sm text-neutral-600">{t("Este día no tiene horarios. Elige otro en el calendario.")}</p>
                : view === "week" ? <BookingWeek key={weekKeys[0]} week={week} byDay={byDay} day={day} value={value} onChange={openHour} onOpenDay={openDay} disabled={disabled} label={t("Horarios de la semana, {title}", { title })} />
                : <TimeSlotPicker key={day} slots={times} value={value} onChange={onChange} onConfirm={onConfirm} disabled={disabled} label={t("Horarios del {label}", { label })} />}
        </section>
    </>;
}
