"use client";

import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from "react";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import CalendarToolbar from "@/app/components/calendar/CalendarToolbar";
import DatePicker from "@/app/components/calendar/DatePicker";
import { apiPost } from "@/app/lib/api/client";
import { dayKey, parseDay } from "@/app/lib/calendar";
import { dayLength } from "./agenda-events";
import { panelPrimary, panelSecondary } from "./panel-styles";
import { blockText, scheduleBlockRange, spokenTime } from "./schedule-block-form";
import { field, IconField } from "./schedule-controls";
import { saveBar } from "./schedule-editors";
import WeeklyHoursGrid, { closedPattern, type ScheduleColumn } from "./WeeklyHoursGrid";

type Kind = "hours" | "day" | "vacation";
const kinds: [Kind, string, AppIconName][] = [["hours", "Por horas", "hours"], ["day", "Día completo", "calendar"], ["vacation", "Vacaciones", "vacation"]];
const fullDate = new Intl.DateTimeFormat("es-CR", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const halfHours = Array.from({ length: 48 }, (_, index) => index * 30);
const clock = (value: number) => `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
const nextDay = (day: string) => dayKey(new Date(+parseDay(day)! + dayLength));

function durationText(minutes: number) {
    const hours = Math.floor(minutes / 60), rest = minutes % 60;
    return [hours && `${hours} ${hours === 1 ? "hora" : "horas"}`, rest && `${rest} minutos`].filter(Boolean).join(" y ");
}

/** La fecha en palabras; al tocarla se abre un calendario pequeño. */
function DateField({ label, value, min, onChange }: { label: string; value: string; min: string; onChange: (day: string) => void }) {
    const [open, setOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const id = useId();
    function close() { setOpen(false); trigger.current?.focus(); }
    return <div className="min-w-0" onKeyDown={event => { if (event.key === "Escape" && open) { event.stopPropagation(); close(); } }}>
        <span id={id} className="block text-sm font-semibold">{label}</span>
        <button ref={trigger} type="button" aria-expanded={open} aria-labelledby={`${id} ${id}-value`} onClick={() => setOpen(!open)}
            className={`${field} mt-1.5 flex min-h-11 items-center gap-2.5 text-left hover:border-brand-700 lg:min-h-10`}>
            <AppIcon name="calendar" className="size-5 shrink-0 text-brand-700" />
            <span id={`${id}-value`} className="min-w-0 flex-1 first-letter:uppercase">{fullDate.format(parseDay(value)!)}</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
        </button>
        {open && <div className="mt-2 rounded-xl border border-line bg-white p-2"><DatePicker bare min={min} label={label} value={value} onChange={day => { onChange(day); close(); }} /></div>}
    </div>;
}

function Legend({ className }: { className: string }) {
    return <ul aria-label="Colores del calendario" className={`flex-wrap gap-x-6 gap-y-1.5 text-xs text-neutral-700 ${className}`}>
        {[["Horario disponible", "border border-success-300 bg-success-100"], ["Tiempo bloqueado", "border border-blocked-200 bg-blocked-100"], ["Cerrado", `border border-line ${closedPattern}`]].map(([text, look]) =>
            <li key={text} className="flex items-center gap-2"><span aria-hidden="true" className={`size-4 rounded ${look}`} />{text}</li>)}
    </ul>;
}

/** Bloquear tiempo: el calendario y el panel muestran el mismo borrador. Nada se guarda hasta «Bloquear tiempo». */
export default function BlockEditor({ businessId, today, day, columns, ready, period, headingRef, onShowDay, onPickDay, onToday, monthCalendar, onUnblock, onDraftStateChange, onClose, onDone }: {
    businessId: number; today: string; /** Día a la vista en el calendario. */ day: string; columns: ScheduleColumn[];
    /** Falso mientras carga: el borrador se conserva. */ ready: boolean; period: string; headingRef: Ref<HTMLHeadingElement>;
    /** Lleva el calendario hasta ese día. */ onShowDay: (day: string) => void; /** Un día que ya está a la vista. */ onPickDay: (day: string) => void; onToday: () => void;
    monthCalendar: (selection: string[], onSelect: (day: string) => void) => ReactNode; onUnblock: (id: number) => void;
    onDraftStateChange: (state: { dirty: boolean; busy: boolean }) => void; onClose: () => void; onDone: (message: string) => void;
}) {
    const [kind, setKind] = useState<Kind>("hours");
    const [oneDay, setOneDay] = useState(false);
    const [dates, setDates] = useState({ first: "", last: "" });
    const [hours, setHours] = useState<{ from: number; to: number } | null>(null);
    const [choosingLast, setChoosingLast] = useState(false);
    const [reason, setReason] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const submitting = useRef(false);
    const alert = useRef<HTMLParagraphElement>(null);
    const missingId = useId();
    useEffect(() => { if (error) alert.current?.focus(); }, [error]);

    // Sin nada elegido, la fecha sigue al calendario.
    const first = dates.first || (day < today ? today : day), last = kind === "vacation" ? dates.last || first : first;
    const missing = kind === "hours" && !hours ? "elige las horas en el calendario o en «Desde»" : kind === "vacation" && !dates.first ? "elige el primer y el último día" : "";
    const dirty = Boolean(hours || dates.first || reason.trim());
    useEffect(() => { onDraftStateChange({ dirty, busy }); }, [dirty, busy, onDraftStateChange]);

    const startsAt = kind === "hours" && hours ? `${first}T${clock(hours.from)}` : first;
    const endsAt = kind === "hours" && hours ? hours.to === 1440 ? `${nextDay(first)}T00:00` : `${first}T${clock(hours.to)}` : last;
    const instant = (value: string) => `${value}${value.includes("T") ? "" : "T00:00"}:00-06:00`;
    const text = missing ? "" : blockText(instant(startsAt), instant(kind === "hours" ? endsAt : nextDay(last)));
    const dayCount = Math.round((+parseDay(last)! - +parseDay(first)!) / dayLength) + 1;
    const duration = kind === "hours" ? durationText(hours ? hours.to - hours.from : 0) : `${dayCount} ${dayCount === 1 ? "día" : "días"}`;
    const selection = kind === "vacation" && dates.first ? Array.from({ length: Math.min(dayCount, 400) }, (_, index) => dayKey(new Date(+parseDay(first)! + index * dayLength))) : [];
    const picked = kind === "day" && dates.first ? { key: first, start: 0, end: 1440 } : kind === "hours" && hours ? { key: first, start: hours.from, end: hours.to } : undefined;

    function chooseKind(next: Kind) {
        setKind(next);
        setError("");
        setChoosingLast(false);
        // Al pasar a «Día completo», el día a la vista queda marcado.
        if (next === "day") { setDates({ first, last: first }); onShowDay(first); }
    }
    function chooseDate(value: string, end: "first" | "last" = "first") {
        setError("");
        setChoosingLast(false);
        setDates(end === "last" ? { first: value < first ? value : first, last: value } : { first: value, last: kind === "vacation" && last > value ? last : value });
        onShowDay(value);
    }
    function pickHours(key: string, from: number, to: number) {
        setError("");
        setDates({ first: key, last: key });
        onPickDay(key);
        const whole = from === 0 && to === 1440;
        setKind(whole ? "day" : "hours");
        if (!whole) setHours({ from, to });
    }
    function pickVacation(value: string) {
        setError("");
        setChoosingLast(!choosingLast);
        setDates(choosingLast ? value < first ? { first: value, last: first } : { first, last: value } : { first: value, last: value });
    }
    async function save() {
        if (submitting.current || missing) return;
        const range = scheduleBlockRange(startsAt, endsAt, kind !== "hours");
        // El mismo mensaje dos veces también debe volver a recibir el foco.
        if (!range.ok) { setError(range.error); alert.current?.focus(); return; }
        submitting.current = true;
        setBusy(true);
        setError("");
        const result = await apiPost(`/api/v1/schedule-block?businessId=${businessId}`, { ...range.data, ...(reason.trim() && { reason: reason.trim() }) });
        submitting.current = false;
        setBusy(false);
        if (result.ok) onDone(`Tiempo bloqueado: ${text}.`);
        else setError(result.message);
    }
    const timeField = `${field} min-h-11 lg:min-h-10`;

    return <form aria-label="Bloquear tiempo" noValidate aria-busy={busy} className="min-w-0 space-y-4 p-4 sm:p-5" onSubmit={event => { event.preventDefault(); void save(); }}
        onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); onClose(); } }}>
        <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0"><h3 ref={headingRef} tabIndex={-1} className="text-xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-brand-600">Bloquear tiempo</h3>
                        <p className="mt-0.5 text-sm text-neutral-600">{kind === "vacation" ? "Toca el primer día que no atiendes y luego el último." : "Evita que se puedan agendar citas en horarios específicos."}</p></div>
                    {kind !== "vacation" && <div role="group" aria-label="Vista del calendario" className="grid grid-cols-2 rounded-control bg-brand-soft p-1 max-sm:w-full">
                        {([["Semana", false], ["Día", true]] as const).map(([label, value]) => <button key={label} type="button" aria-pressed={oneDay === value} onClick={() => setOneDay(value)}
                            className="min-h-11 rounded-lg px-4 text-sm font-medium text-neutral-700 transition-colors hover:text-brand-strong aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-brand-strong aria-pressed:shadow-sm focus-visible:outline-2 focus-visible:outline-brand-600 sm:min-h-9">{label}</button>)}
                    </div>}
                </div>
                {kind === "vacation" ? <>
                    {choosingLast && <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm font-semibold text-brand-900">Ahora toca el último día.</p>}
                    {monthCalendar(selection, pickVacation)}
                </> : <>
                    <CalendarToolbar compact label={oneDay ? <span className="inline-block first-letter:uppercase">{fullDate.format(parseDay(day)!)}</span> : period} unit={oneDay ? "día" : "semana"}
                        onMove={offset => onShowDay(dayKey(new Date(+parseDay(day)! + offset * (oneDay ? 1 : 7) * dayLength)))} onToday={onToday} />
                    {/* Reserva el alto mientras carga otra semana, para que la página no salte. */}
                    {ready ? <WeeklyHoursGrid key={oneDay ? day : columns[0].key} columns={oneDay ? columns.filter(column => column.key === day) : columns}
                        label="Elige las horas que quieres bloquear" picked={picked} disabled={busy} onSelect={pickHours} onBlock={onUnblock} /> : <div className="min-h-[38rem]" />}
                </>}
                {kind !== "vacation" && <Legend className="flex pt-1 xl:hidden" />}
            </div>
            <section aria-labelledby={`${missingId}-title`} className="min-w-0 rounded-2xl border border-line bg-white p-4 max-xl:order-first xl:sticky xl:top-4">
                <h3 id={`${missingId}-title`} className="text-lg font-semibold">Nuevo bloqueo</h3>
                <fieldset disabled={busy} className="mt-3 min-w-0 space-y-4">
                    <div role="group" aria-label="Qué bloquear" className="grid grid-cols-3 gap-2">
                        {kinds.map(([value, label, icon]) => <button key={value} type="button" aria-pressed={kind === value} onClick={() => chooseKind(value)}
                            className="flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-line bg-white px-1 py-2 text-xs font-medium transition-colors hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 aria-pressed:border-brand-300 aria-pressed:bg-brand-100 aria-pressed:font-bold aria-pressed:text-brand-800">
                            <AppIcon name={icon} className="size-5 shrink-0" />{label}</button>)}
                    </div>
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-2">
                        <div className="col-span-2"><DateField label={kind === "vacation" ? "Primer día" : "Fecha"} value={first} min={today} onChange={value => chooseDate(value)} /></div>
                        {kind === "vacation" && <div className="col-span-2"><DateField label="Último día" value={last} min={today} onChange={value => chooseDate(value, "last")} /></div>}
                        {kind === "hours" && <>
                            <label className="min-w-0 text-sm font-semibold">Desde
                                <select className={`${timeField} mt-1.5`} value={hours?.from ?? ""} onChange={event => {
                                    const from = Number(event.target.value);
                                    setError("");
                                    setDates({ first, last: first });
                                    setHours({ from, to: hours && hours.to > from ? hours.to : Math.min(1440, from + 60) });
                                }}>
                                    {!hours && <option value="" disabled>Elige</option>}
                                    {halfHours.map(value => <option key={value} value={value}>{spokenTime(value)}</option>)}
                                </select></label>
                            <label className="min-w-0 text-sm font-semibold">Hasta
                                <select className={`${timeField} mt-1.5 disabled:opacity-60`} disabled={!hours} value={hours?.to ?? ""} onChange={event => { setError(""); if (hours) setHours({ ...hours, to: Number(event.target.value) }); }}>
                                    {!hours && <option value="">Elige</option>}
                                    {halfHours.map(value => value + 30).filter(value => value > (hours?.from ?? 0)).map(value => <option key={value} value={value}>{value === 1440 ? "Medianoche" : spokenTime(value)}</option>)}
                                </select></label>
                        </>}
                    </div>
                    <label className="block text-sm font-semibold">Motivo <span className="font-normal text-neutral-600">(opcional)</span>
                        <IconField icon="note"><input type="text" className={`${timeField} pl-10 font-normal placeholder:text-neutral-500`} maxLength={100} value={reason} placeholder="Ej. Reunión, almuerzo" aria-describedby={`${missingId}-private`} onChange={event => setReason(event.target.value)} /></IconField>
                        <span id={`${missingId}-private`} className="mt-1 block text-xs font-normal text-neutral-600">Solo lo ves tú.</span></label>
                </fieldset>
                <div className={`mt-4 flex gap-3 rounded-xl p-3 text-sm ${missing ? "bg-neutral-50 text-neutral-700" : "bg-blocked-100 text-blocked-900"}`}>
                    <AppIcon name="block" className="size-6 shrink-0" />
                    <div id={missingId} role="status" className="min-w-0">
                        <p className="font-bold">Bloqueo a crear</p>
                        {missing ? <p>Para bloquear, {missing}.</p> : <><p className="first-letter:uppercase">{text}</p><p>Duración: {duration}</p>
                            <p className="mt-1 text-xs">Las citas que ya tienes se conservan.</p></>}
                    </div>
                </div>
            </section>
        </div>
        <div className={saveBar}>
            {error && <p ref={alert} tabIndex={-1} role="alert" className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{error}</p>}
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                {kind !== "vacation" && <Legend className="hidden xl:flex" />}
                <p aria-hidden="true" className="min-w-0 flex-1 basis-60 text-sm font-semibold first-letter:uppercase xl:hidden">{text || "Elige qué tiempo bloquear"}</p>
                <div className="ml-auto flex gap-2 max-sm:w-full">
                    <button type="button" className={panelSecondary} disabled={busy} onClick={onClose}>Cancelar</button>
                    <button className={`${panelPrimary} max-sm:flex-1`} disabled={busy || Boolean(missing)} aria-describedby={missingId}>{!busy && <AppIcon name="block" className="size-4 shrink-0" />}{busy ? "Bloqueando…" : "Bloquear tiempo"}</button>
                </div>
            </div>
        </div>
    </form>;
}
