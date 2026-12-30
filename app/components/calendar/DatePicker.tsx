"use client";

import { useEffect, useId, useRef, useState } from "react";
import { calendarDate, dayKey, monthDays, parseDay } from "@/app/lib/calendar";
import { manualDateError, manualDateSelectionError } from "@/app/lib/calendar-validation";
import CalendarToolbar from "./CalendarToolbar";
import { dateFormat, t } from "@/app/lib/i18n";
import MonthGrid, { CalendarKeyboardHelp } from "./MonthGrid";

const monthLabel = dateFormat({ month: "long", year: "numeric", timeZone: "UTC" });
const dateLabel = dateFormat({ dateStyle: "full", timeZone: "UTC" });

export default function DatePicker({ value, onChange, label, availableDays, disabled = false, name, required = false, range, keyboardHelpId, bare = false, min }: {
    value: string; onChange: (day: string) => void; label: string; availableDays?: readonly string[];
    disabled?: boolean; name?: string; required?: boolean; range?: { start: string; end: string }; keyboardHelpId?: string;
    /** Only the month: no frame, visible title, help or typed date. */ bare?: boolean;
    /** First day that can be chosen. */ min?: string;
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
    return <fieldset disabled={disabled} className={`min-w-0 text-neutral-900 ${bare ? "" : "rounded-xl border border-brand-100 bg-surface p-2"}`}>
        <legend className={bare ? "sr-only" : "px-1 text-sm font-semibold"}>{label}</legend>
        <CalendarToolbar compact={!!availableDays} label={monthLabel.format(first)} onMove={move} onToday={bare ? undefined : () => setMonth(today.slice(0, 7))} />
        <MonthGrid label={t("{label}: calendario", { label })} className="gap-0.5" keyboardHelpId={bare ? `${id}-help` : keyboardHelpId}>
            {monthDays(first).map(date => {
                const key = dayKey(date);
                const available = (!availableDays || availableDays.includes(key)) && !(min && key < min);
                const inRange = range && key >= range.start && key <= range.end;
                return <button key={key} data-calendar-day={key} type="button" disabled={!available}
                    aria-label={`${dateLabel.format(date)}${availableDays ? available ? t(", con horarios disponibles") : t(", sin horarios disponibles") : ""}`}
                    aria-pressed={value === key} aria-current={key === today ? "date" : undefined}
                    onClick={() => chooseDay(key)}
                    className={`date-picker-day relative flex min-w-0 flex-col items-center justify-center text-sm font-medium focus-visible:outline-2 focus-visible:outline-brand-600 disabled:opacity-35 ${availableDays ? "group/day min-h-11 rounded-xl lg:pointer-fine:min-h-10" : `min-h-10 rounded-lg ${value === key ? "bg-brand-700 text-on-brand" : inRange ? "bg-brand-100 text-brand-950" : key.slice(0, 7) !== month ? "text-neutral-500 hover:bg-brand-50" : "hover:bg-brand-50"}`}`}>
                    {/* Con días disponibles se elige como en el teléfono: círculo en el día y punto si hay horarios. */}
                    {availableDays ? <>
                        <span className={`grid size-8 place-items-center rounded-full text-base ${value === key ? "bg-brand-700 font-semibold text-on-brand" : available ? "font-semibold text-ink group-hover/day:bg-brand-100" : "font-normal"} ${key === today && value !== key ? "text-brand-700! underline decoration-2 underline-offset-4" : ""}`}>{date.getUTCDate()}</span>
                        <span aria-hidden="true" className={`mt-0.5 size-1 rounded-full ${available ? "bg-brand" : ""}`} />
                    </> : <span className={key === today ? "underline decoration-2 underline-offset-4" : ""}>{date.getUTCDate()}</span>}
                </button>;
            })}
        </MonthGrid>
        {bare && <CalendarKeyboardHelp hidden id={`${id}-help`} />}
        {availableDays && <p id={`${id}-hint`} role="status" className={`mt-2 text-xs text-neutral-600 ${availableDays.some(day => day.startsWith(month)) ? "lg:sr-only" : ""}`}>{availableDays.some(day => day.startsWith(month)) ? t("Los días con punto tienen horarios disponibles.") : t("No hay horarios en este mes. Prueba con otro.")}</p>}
        {!bare && <details className="mt-2 text-xs text-neutral-600">
            <summary className="cursor-pointer rounded py-2 focus-visible:outline-2 focus-visible:outline-brand-600">{t("Escribir fecha manualmente")}</summary>
            <label htmlFor={id} className="mt-1 block">{t("Fecha exacta")}</label>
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
                className="mt-1 min-h-11 max-w-full rounded-lg border border-neutral-500 bg-surface p-2 text-sm text-neutral-900" />
            {error && <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-danger-800">{error}</p>}
        </details>}
    </fieldset>;
}
