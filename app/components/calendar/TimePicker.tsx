"use client";

import { useId, useState } from "react";

/** Wall-clock input only. This component never decides whether a turn is free. */
export default function TimePicker({ value, onChange, label, name, disabled, invalid, describedBy, required = true }: {
    value: string; onChange: (time: string) => void; label: string; name?: string; disabled?: boolean;
    invalid?: boolean; describedBy?: string; required?: boolean;
}) {
    const id = useId();
    const hour = Number(value.slice(0, 2));
    const [period, setPeriod] = useState(Number.isFinite(hour) ? Math.floor(hour / 6) : 1);
    const minute = /^\d{2}:\d{2}$/.test(value) ? value.slice(3) : "00";
    const choice = "min-h-11 min-w-0 rounded-lg border border-indigo-100 px-1 text-xs font-semibold text-indigo-900 aria-pressed:bg-indigo-700 aria-pressed:text-white focus-visible:outline-2 focus-visible:outline-indigo-600";
    return <fieldset disabled={disabled} aria-describedby={describedBy} className="min-w-0 flex-1 space-y-2 rounded-xl border border-indigo-100 bg-white p-2 text-slate-900">
        <legend className="px-1 text-xs font-semibold">{label} · {value || "Sin elegir"}</legend>
        <div className="grid grid-cols-4 gap-1" aria-label={`${label}: tramo del día`}>
            {["00–05", "06–11", "12–17", "18–23"].map((text, index) => <button key={text} type="button" className={choice} aria-pressed={period === index} onClick={() => setPeriod(index)}>{text}</button>)}
        </div>
        <div className="grid grid-cols-3 gap-1" aria-label={`${label}: hora`}>
            {Array.from({ length: 6 }, (_, i) => String(period * 6 + i).padStart(2, "0")).map(h =>
                <button key={h} type="button" className={choice} aria-pressed={value.slice(0, 2) === h} onClick={() => onChange(`${h}:${minute}`)}>{h}:{minute}</button>)}
        </div>
        <div className="grid grid-cols-4 gap-1" aria-label={`${label}: minutos`}>
            {["00", "15", "30", "45"].map(m => <button key={m} type="button" className={choice} aria-label={`${label}: minuto ${m}`} aria-pressed={value.length > 0 && minute === m}
                onClick={() => onChange(`${value.slice(0, 2) || String(period * 6).padStart(2, "0")}:${m}`)}>:{m}</button>)}
        </div>
        <label htmlFor={id} className="block text-xs text-slate-600">Hora exacta (Costa Rica)</label>
        <input id={id} name={name} type="time" value={value} required={required} aria-invalid={invalid || undefined} aria-describedby={describedBy}
            onChange={event => onChange(event.target.value)} className="min-h-11 w-full min-w-0 rounded-lg border border-slate-500 bg-white px-2 text-sm text-slate-900" />
    </fieldset>;
}
