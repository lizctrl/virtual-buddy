"use client";

import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import DatePicker from "@/app/components/calendar/DatePicker";
import type { Range } from "@/app/lib/block-ranges";
import { parseDay } from "@/app/lib/calendar";
import { dayMinutes, dayOf, durationText, minuteOf, wallOf, wallText } from "./block-selection";
import { panelPrimary, panelSecondary } from "./panel-styles";
import { dateFormat, t } from "@/app/lib/i18n";
import { field } from "./schedule-controls";

/** Panel pequeño junto a lo elegido; en el celular sube desde abajo. No bloquea el calendario. */
export default function BlockPopover({ title, anchor, onClose, children }: { title: string; anchor: RefObject<HTMLElement | null>; onClose: () => void; children: ReactNode }) {
    const panel = useRef<HTMLDivElement>(null);
    const titleId = useId();
    useEffect(() => {
        const box = panel.current!, trigger = anchor.current;
        const place = () => {
            if (window.innerWidth < 640 || !trigger?.isConnected) { box.style.left = box.style.top = ""; return; }
            const near = trigger.getBoundingClientRect(), gap = 8;
            const beside = near.right + gap + box.offsetWidth < window.innerWidth ? near.right + gap : near.left - gap - box.offsetWidth;
            const left = beside >= gap ? beside : (window.innerWidth - box.offsetWidth) / 2;
            box.style.left = `${left}px`;
            box.style.top = `${Math.max(gap, Math.min(near.top, window.innerHeight - box.offsetHeight - gap))}px`;
        };
        place();
        box.focus({ preventScroll: true });
        const size = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
        size?.observe(box);
        window.addEventListener("resize", place);
        window.addEventListener("scroll", place, true);
        return () => { size?.disconnect(); window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
    }, [anchor]);
    function close() { onClose(); anchor.current?.focus({ preventScroll: true }); }

    return <>
        <div aria-hidden="true" className="fixed inset-0 z-40 bg-overlay/40 sm:bg-transparent" onClick={onClose} />
        <div ref={panel} role="dialog" aria-labelledby={titleId} tabIndex={-1} onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); } }}
            className="detail-in fixed inset-x-0 bottom-0 z-50 max-h-[80dvh] space-y-3 overflow-y-auto rounded-t-2xl border border-line bg-raised p-4 text-sm text-ink shadow-popover focus:outline-none max-sm:pb-[max(1rem,env(safe-area-inset-bottom))] sm:inset-auto sm:w-80 sm:rounded-xl">
            <div className="flex items-start justify-between gap-2">
                <h4 id={titleId} className="min-w-0 pt-2 text-base font-semibold break-words first-letter:uppercase">{title}</h4>
                <button type="button" aria-label={t("Cerrar")} title={t("Cerrar")} onClick={close} className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-700 sm:size-9"><AppIcon name="close" className="size-5" /></button>
            </div>
            {children}
        </div>
    </>;
}

const fullDate = dateFormat({ weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** La fecha en palabras; al tocarla se abre un calendario pequeño. */
function DateField({ label, value, min, onChange }: { label: string; value: string; min: string; onChange: (day: string) => void }) {
    const [open, setOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const id = useId();
    function close() { setOpen(false); trigger.current?.focus(); }
    return <div className="min-w-0" onKeyDown={event => { if (event.key === "Escape" && open) { event.stopPropagation(); close(); } }}>
        <span id={id} className="block font-semibold">{label}</span>
        <button ref={trigger} type="button" aria-expanded={open} aria-labelledby={`${id} ${id}-value`} onClick={() => setOpen(!open)} className={`${field} mt-1.5 flex min-h-11 items-center gap-2.5 text-left hover:border-brand-700`}>
            <AppIcon name="calendar" className="size-5 shrink-0 text-brand-700" /><span id={`${id}-value`} className="min-w-0 flex-1 first-letter:uppercase">{fullDate.format(parseDay(value)!)}</span></button>
        {open && <div className="mt-2 rounded-xl border border-line bg-surface p-2"><DatePicker bare min={min} label={label} value={value} onChange={day => { onChange(day); close(); }} /></div>}
    </div>;
}

/** Primer y último día: la alternativa a arrastrar. */
export function DatesForm({ day, today, onAdd }: { day: string; today: string; onAdd: (range: Range) => void }) {
    const [dates, setDates] = useState({ first: day, last: day });
    return <form className="space-y-3" onSubmit={event => { event.preventDefault(); onAdd({ start: wallOf(dates.first), end: wallOf(dates.last, dayMinutes) }); }}>
        <DateField label={t("Primer día")} value={dates.first} min={today} onChange={first => setDates({ first, last: dates.last < first ? first : dates.last })} />
        <DateField label={t("Último día")} value={dates.last} min={dates.first} onChange={last => setDates({ ...dates, last })} />
        <button className={`${panelPrimary} w-full`}>{t("Seleccionar días")}</button>
    </form>;
}

/** Horas exactas de un tramo dentro de un día. */
export function TimesForm({ range, limit, onChange }: { range: Range; limit: number; onChange: (range: Range) => void }) {
    const clock = (wall: number) => wallText(wall).slice(11);
    const [times, setTimes] = useState({ start: clock(range.start), end: clock(range.end) });
    const errorId = useId();
    const parse = (time: string) => /^\d{2}:\d{2}$/.test(time) ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) : NaN;
    const day = dayOf(range.start), start = wallOf(day, parse(times.start)), end = wallOf(day, parse(times.end) || (times.end === "00:00" ? dayMinutes : NaN));
    const error = !(end > start) ? t("El final debe ser después del inicio.") : end <= limit ? t("Ese tiempo ya pasó.") : "";
    const changed = start !== range.start || end !== range.end;
    return <form noValidate onSubmit={event => { event.preventDefault(); if (!error) onChange({ start, end }); }}>
        <div className="grid grid-cols-2 gap-3">
            {([[t("Desde"), "start"], [t("Hasta"), "end"]] as const).map(([label, key]) => <label key={key} className="min-w-0 font-semibold">{label}
                <input type="time" className={`${field} mt-1.5 min-h-11 font-normal`} value={times[key]} aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} onChange={event => setTimes({ ...times, [key]: event.target.value })} /></label>)}
        </div>
        {error ? <p id={errorId} role="alert" className="mt-2 text-danger-800">{error}</p> : <p className="mt-2 text-neutral-600">{t("Duración:")} {durationText(end - start)}</p>}
        {changed && <button className={`${panelSecondary} mt-2 w-full`} disabled={Boolean(error)}>{t("Aplicar horas")}</button>}
    </form>;
}

export const isPartial = (range: Range) => dayOf(range.start) === dayOf(range.end - 1) && (minuteOf(range.start) !== 0 || minuteOf(range.end) !== 0);
