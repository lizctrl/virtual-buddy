"use client";

import { t } from "@/app/lib/i18n";
import { useId } from "react";
import { hourLabels } from "@/app/components/dashboard/agenda-events";

const minutes = Array.from({ length: 12 }, (_, index) => String(index * 5).padStart(2, "0"));
const control = "min-h-11 w-full min-w-0 rounded-lg border border-neutral-500 bg-surface px-3 text-sm tabular-nums text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600 disabled:opacity-60";

/** Wall-clock input only. This component never decides whether a turn is free. */
export default function TimePicker({ value, onChange, label, name, disabled, invalid, describedBy, required = true, allowEndOfDay = false }: {
    value: string; onChange: (time: string) => void; label: string; name?: string; disabled?: boolean;
    invalid?: boolean; describedBy?: string; required?: boolean; allowEndOfDay?: boolean;
}) {
    const id = useId();
    const endOfDay = allowEndOfDay && value === "24:00";
    const chosen = endOfDay || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
    const hour = chosen ? value.slice(0, 2) : "";
    const minute = chosen ? value.slice(3) : "00";
    // Un horario guardado con otro minuto (p. ej. 09:07) se conserva como opción.
    const minuteOptions = minutes.includes(minute) ? minutes : [...minutes, minute].sort();
    return <fieldset disabled={disabled} aria-describedby={describedBy} className="min-w-[min(100%,14rem)] flex-1 text-neutral-900">
        <legend className="mb-1 text-sm font-semibold">{label}</legend>
        <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2">
            <select id={`${id}-hour`} aria-label={t("{label}: hora", { label })} value={hour} required={required} aria-invalid={invalid || undefined} aria-describedby={describedBy}
                className={`${control} ${endOfDay ? "col-span-2" : ""}`} onChange={event => onChange(!event.target.value ? "" : event.target.value === "24" ? "24:00" : `${event.target.value}:${minute}`)}>
                <option value="">{t("Hora")}</option>
                {hourLabels().map((text, index) => <option key={text} value={String(index).padStart(2, "0")}>{text}</option>)}
                {allowEndOfDay && <option value="24">{t("Medianoche (fin del día)")}</option>}
            </select>
            {!endOfDay && <select id={`${id}-minute`} aria-label={t("{label}: minutos", { label })} value={minute} disabled={!chosen} aria-invalid={invalid || undefined} aria-describedby={describedBy}
                className={control} onChange={event => onChange(`${hour}:${event.target.value}`)}>
                {minuteOptions.map(text => <option key={text} value={text}>:{text}</option>)}
            </select>}
        </div>
        {name && <input type="hidden" name={name} value={chosen ? value : ""} />}
    </fieldset>;
}
