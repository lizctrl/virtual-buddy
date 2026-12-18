"use client";

import { useId, useState } from "react";

/** Wall-clock input only. This component never decides whether a turn is free. */
export default function TimePicker({ value, onChange, label, name, disabled, invalid, describedBy, required = true, allowEndOfDay = false }: {
    value: string; onChange: (time: string) => void; label: string; name?: string; disabled?: boolean;
    invalid?: boolean; describedBy?: string; required?: boolean; allowEndOfDay?: boolean;
}) {
    const id = useId();
    const endOfDay = allowEndOfDay && value === "24:00";
    const hour = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value) ? Number(value.slice(0, 2)) : null;
    const selectedPeriod = hour === null ? endOfDay ? 3 : 1 : Math.floor(hour / 6);
    const [period, setPeriod] = useState(selectedPeriod);
    const [previousValue, setPreviousValue] = useState(value);
    if (previousValue !== value) {
        setPreviousValue(value);
        setPeriod(selectedPeriod);
    }
    const minute = /^\d{2}:\d{2}$/.test(value) ? value.slice(3) : "00";
    const helpId = `${id}-end-of-day`;
    const inputDescription = [describedBy, allowEndOfDay ? helpId : null].filter(Boolean).join(" ") || undefined;
    const choice = "min-h-11 min-w-0 whitespace-nowrap rounded-lg border border-brand-100 px-1 text-xs font-semibold tabular-nums text-brand-900 aria-pressed:bg-brand-700 aria-pressed:text-white focus-visible:outline-2 focus-visible:outline-brand-600";
    const choices = "grid grid-cols-[repeat(auto-fit,minmax(min(100%,3.5rem),1fr))] gap-1";
    return <fieldset disabled={disabled} aria-describedby={describedBy} className="min-w-[min(100%,16rem)] flex-1 space-y-2 rounded-xl border border-brand-100 bg-white p-2 text-neutral-900">
        <legend className="px-1 text-xs font-semibold">{label} · {value || "Sin elegir"}</legend>
        <div className={choices} aria-label={`${label}: tramo del día`}>
            {["00–05", "06–11", "12–17", "18–23"].map((text, index) => <button key={text} type="button" className={choice} aria-pressed={period === index} onClick={() => setPeriod(index)}>{text}</button>)}
        </div>
        <div className={choices} aria-label={`${label}: hora`}>
            {Array.from({ length: 6 }, (_, i) => String(period * 6 + i).padStart(2, "0")).map(h =>
                <button key={h} type="button" className={choice} aria-pressed={value.slice(0, 2) === h} onClick={() => onChange(`${h}:${minute}`)}>{h}:{minute}</button>)}
        </div>
        <div className={choices} aria-label={`${label}: minutos`}>
            {["00", "15", "30", "45"].map(m => <button key={m} type="button" className={choice} disabled={endOfDay} aria-label={`${label}: minuto ${m}`} aria-pressed={!endOfDay && value.length > 0 && minute === m}
                onClick={() => onChange(`${value.slice(0, 2) || String(period * 6).padStart(2, "0")}:${m}`)}>:{m}</button>)}
        </div>
        {allowEndOfDay && <>
            <button type="button" className={`${choice} w-full`} aria-pressed={endOfDay} onClick={() => onChange("24:00")}>24:00 · Fin del día</button>
            <p id={helpId} className="text-xs text-neutral-600">24:00 cierra la fecha elegida a medianoche. Para cambiar el cierre, elige otra hora.</p>
        </>}
        <label htmlFor={id} className="block text-xs text-neutral-600">Hora exacta (Costa Rica)</label>
        <input id={id} name={name} type={endOfDay ? "text" : "time"} readOnly={endOfDay} value={value} required={required} aria-invalid={invalid || undefined} aria-describedby={inputDescription}
            onChange={event => onChange(event.target.value)} className="min-h-11 w-full min-w-0 rounded-lg border border-neutral-500 bg-white px-2 text-sm text-neutral-900" />
    </fieldset>;
}
