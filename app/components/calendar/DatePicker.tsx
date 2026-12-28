"use client";

import { useEffect, useId, useRef, useState } from "react";
import { calendarDate, dayKey, monthDays, parseDay } from "@/app/lib/calendar";
import { manualDateError, manualDateSelectionError } from "@/app/lib/calendar-validation";
import CalendarToolbar from "./CalendarToolbar";
import MonthGrid, { CalendarKeyboardHelp } from "./MonthGrid";

const monthLabel = new Intl.DateTimeFormat("es-CR", { month: "long", year: "numeric", timeZone: "UTC" });
const dateLabel = new Intl.DateTimeFormat("es-CR", { dateStyle: "full", timeZone: "UTC" });

export default function DatePicker({ value, onChange, label, availableDays, disabled = false, name, required = false, range, keyboardHelpId, bare = false }: {
    value: string; onChange: (day: string) => void; label: string; availableDays?: readonly string[];
    disabled?: boolean; name?: string; required?: boolean; range?: { start: string; end: string }; keyboardHelpId?: string;
    /** Only the month: no frame, visible title, help or typed date. */ bare?: boolean;
}) {
    const today = calendarDate(new Date());
    const id = useId();
    const [month, setMonth] = useState(() => (parseDay(value) ? value : availableDays?.find(day => parseDay(day)) ?? today).slice(0, 7));
    const [previousValue, setPreviousValue] = useState(value);
    const [draft, setDraft] = useState(value);
    const [touched, setTouched] = useState(false);
    const manualInput = useRef<HTMLInputElement>(null);
    if (previousValue !== value) {
        setPreviousValue(value);
        setDraft(value);
        setTouched(false);
        if (parseDay(value)) setMonth(value.slice(0, 7));
    }
    const validation = manualDateSelectionError(draft, value, required, availableDays);
    const error = touched || draft ? validation : "";
    const description = [availableDays ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
    useEffect(() => { manualInput.current?.setCustomValidity(validation); }, [validation]);

    function chooseDay(day: string) {
        setDraft(day);
        setTouched(false);
        onChange(day);
    }
    const first = parseDay(`${month}-01`)!;
    function move(offset: number) {
        setMonth(dayKey(new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + offset, 1))).slice(0, 7));
    }
    return <fieldset disabled={disabled} className={`min-w-0 text-neutral-900 ${bare ? "" : "rounded-xl border border-brand-100 bg-white p-2"}`}>
        <legend className={bare ? "sr-only" : "px-1 text-sm font-semibold"}>{label}</legend>
        <CalendarToolbar label={monthLabel.format(first)} onMove={move} onToday={bare ? undefined : () => setMonth(today.slice(0, 7))} />
        <MonthGrid label={`${label}: calendario`} className="gap-0.5" keyboardHelpId={bare ? `${id}-help` : keyboardHelpId}>
            {monthDays(first).map(date => {
                const key = dayKey(date);
                const available = !availableDays || availableDays.includes(key);
                const inRange = range && key >= range.start && key <= range.end;
                return <button key={key} data-calendar-day={key} type="button" disabled={!available}
                    aria-label={`${dateLabel.format(date)}${availableDays ? available ? ", con horarios disponibles" : ", sin horarios disponibles" : ""}`}
                    aria-pressed={value === key} aria-current={key === today ? "date" : undefined}
                    onClick={() => chooseDay(key)}
                    className={`date-picker-day relative flex min-h-10 min-w-0 flex-col items-center justify-center rounded-lg text-sm font-medium focus-visible:outline-2 focus-visible:outline-brand-600 disabled:opacity-35 ${value === key ? "bg-brand-700 text-white" : availableDays && available ? "bg-brand-50 font-semibold text-brand-900 hover:bg-brand-100" : inRange ? "bg-brand-100 text-brand-950" : key.slice(0, 7) !== month ? "text-neutral-500 hover:bg-brand-50" : "hover:bg-brand-50"}`}>
                    <span className={key === today ? "underline decoration-2 underline-offset-4" : ""}>{date.getUTCDate()}</span>
                    {availableDays && available && <span className="text-[8px] leading-none" aria-hidden="true">●</span>}
                </button>;
            })}
        </MonthGrid>
        {bare && <CalendarKeyboardHelp hidden id={`${id}-help`} />}
        {availableDays && <p id={`${id}-hint`} role="status" className="mt-2 text-xs text-neutral-600">{availableDays.some(day => day.startsWith(month)) ? "Los días con punto tienen horarios disponibles." : "No hay horarios en este mes. Prueba con otro."}</p>}
        {!bare && <details className="mt-2 text-xs text-neutral-600">
            <summary className="cursor-pointer rounded py-2 focus-visible:outline-2 focus-visible:outline-brand-600">Escribir fecha manualmente</summary>
            <label htmlFor={id} className="mt-1 block">Fecha exacta</label>
            <input ref={manualInput} id={id} type="date" name={name} value={draft} required={required}
                onInvalid={event => { setTouched(true); const details = event.currentTarget.closest("details"); if (details) details.open = true; }}
                aria-invalid={error ? true : undefined} aria-describedby={description}
                onChange={event => {
                    const next = event.target.value;
                    const failure = manualDateError(next, required, availableDays);
                    event.currentTarget.setCustomValidity(failure);
                    setDraft(next);
                    setTouched(true);
                    // Clearing must also clear the parent's old selection. A rejected
                    // nonempty draft remains visible and blocks native form submission.
                    if (!next || !failure) onChange(next);
                }}
                className="mt-1 min-h-11 max-w-full rounded-lg border border-neutral-500 bg-white p-2 text-sm text-neutral-900" />
            {error && <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-danger-800">{error}</p>}
        </details>}
    </fieldset>;
}
