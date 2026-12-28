"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Hours } from "@/app/lib/flexible-schedule";
import { hourNames } from "@/app/components/calendar/TimePicker";
import { daysOfWeek } from "./schedule-controls";

export type ScheduleColumn = { key: string; label: string; short?: string; hours: Hours[]; blocks?: Hours[]; detail?: string };
const minute = (time: string) => /^\d{2}:\d{2}$/.test(time) ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) : NaN;
const clock = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

/** Agrega o quita horas completas sin redondear horarios que ya tengan minutos. */
export function toggleWholeHour(hours: Hours[], hour: number): Hours[] | null {
    if (hour < 0 || hour > 23) return null;
    if (hours.some(row => !Number.isFinite(minute(row.start)) || !Number.isFinite(minute(row.end ?? "")) || minute(row.start) % 60 || minute(row.end ?? "") % 60)) return null;
    // Pasamos los intervalos a horas sueltas para agregar o quitar la celda pulsada.
    const selected = new Set<number>();
    for (const range of hours) for (let value = minute(range.start) / 60; value < minute(range.end ?? "") / 60; value++) selected.add(value);
    if (selected.has(hour)) selected.delete(hour); else selected.add(hour);
    const sorted = [...selected].sort((a, b) => a - b);
    const result: Hours[] = [];
    // Volvemos a unir horas seguidas: 8, 9 y 10 se guardan como un solo intervalo 08:00–11:00.
    for (const value of sorted) {
        if (result.at(-1)?.end === clock(value)) result[result.length - 1].end = clock(value + 1);
        else result.push({ start: clock(value), end: clock(value + 1) });
    }
    // El formulario admite hasta dos intervalos al día; no borramos descansos para forzar que encaje.
    return result.length <= 2 ? result : null;
}

export default function WeeklyHoursGrid({ columns, onChange, disabled = false, label = "Horario semanal por horas" }: {
    columns: ScheduleColumn[]; onChange?: (key: string, hours: Hours[]) => void; disabled?: boolean; label?: string;
}) {
    const hint = useId();
    const [message, setMessage] = useState("");
    const [fullDay, setFullDay] = useState(false);
    const table = useRef<HTMLTableElement>(null);
    // Al editar se muestran las 24 horas; al consultar, las habituales, y ampliamos la tabla si hay horarios fuera de ese rango.
    const bounds = columns.flatMap(column => [...column.hours, ...(column.blocks ?? [])].flatMap(row => [minute(row.start) / 60, minute(row.end ?? "") / 60])).filter(Number.isFinite);
    const allDay = fullDay || Boolean(onChange);
    const start = allDay ? 0 : Math.max(0, Math.floor(Math.min(8, ...bounds)));
    const end = allDay ? 24 : Math.min(24, Math.ceil(Math.max(18, ...bounds)));
    const hours = Array.from({ length: end - start }, (_, index) => start + index);
    // Con las 24 horas a la vista, la tabla abre en la primera hora de atención.
    const editable = Boolean(onChange);
    const [firstHour] = useState(() => Math.max(0, Math.floor(Math.min(8, ...bounds)) - 1));
    useEffect(() => {
        const box = table.current?.parentElement;
        const row = table.current?.querySelector<HTMLElement>(`tr[data-hour="${firstHour}"]`);
        if (editable && box && row) box.scrollTop = row.offsetTop - (table.current?.tHead?.offsetHeight ?? 0);
    }, [editable, firstHour]);
    // Si hay minutos, la edición se hace con los campos de hora para no redondear ni perder información.
    const nonHourly = columns.filter(column => column.hours.some(row => minute(row.start) % 60 || minute(row.end ?? "") % 60));
    // La tabla puede desplazarse dentro de su caja en móvil, sin ensanchar toda la página.
    return <section className="w-full min-w-0 max-w-full space-y-3 overflow-hidden" style={{ contain: "inline-size layout paint" }}>
        <div className="flex flex-wrap items-center justify-between gap-2"><p id={hint} className="max-w-2xl text-sm text-neutral-600">{onChange ? "Toca o pulsa una celda para agregar o quitar una hora completa. Las flechas mueven el foco. Están las 24 horas del día: desplázate para ver la madrugada y la noche. Para minutos usa los campos Desde y Hasta. Revisa y guarda al terminar." : "Verde: horas en que atiendes. Rayado: horas bloqueadas. Esta vista no indica cupos libres."}</p>{!onChange && <button type="button" disabled={disabled} aria-pressed={fullDay} onClick={() => setFullDay(value => !value)} className="min-h-11 rounded-lg border border-line px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50">{fullDay ? "Ver horas de atención" : "Ver las 24 horas"}</button>}</div>
        {onChange && nonHourly.length > 0 && <p className="rounded-lg bg-warning-50 p-3 text-sm text-warning-950">{nonHourly.map(column => column.label).join(", ")}: contiene horarios con minutos. Se conservan exactamente; edítalos en los campos Desde y Hasta.</p>}
        {message && <p role="status" className="rounded-lg bg-warning-50 p-3 text-sm text-warning-950">{message}</p>}
        <div className="block max-h-[32rem] w-full min-w-0 max-w-full overflow-auto rounded-xl border border-line bg-white" style={{ contain: "inline-size layout paint" }} tabIndex={0} role="region" aria-label={label} aria-describedby={hint}>
            <table ref={table} className="w-full table-fixed border-collapse text-sm" style={{ minWidth: `${Math.max(240, 70 + columns.length * 76)}px` }}><caption className="sr-only">{label}. Hora de Costa Rica. Horarios configurados; no representa disponibilidad libre para reservar.</caption><thead className="sticky top-0 z-10 bg-white"><tr><th scope="col" className="w-16 border-b border-line p-2 text-left font-medium text-neutral-600">Hora</th>{columns.map(column => <th key={column.key} scope="col" className="border-b border-l border-line p-2 text-center font-semibold text-neutral-700"><span className="sr-only">{column.label}</span><span aria-hidden="true" className="block first-letter:uppercase">{column.short ?? column.label}</span></th>)}</tr></thead><tbody>{hours.map((hour, rowIndex) => <tr key={hour} data-hour={hour}><th scope="row" className="border-b border-line px-2 text-left text-xs font-medium whitespace-nowrap text-neutral-600">{hourNames[hour]}</th>{columns.map((column, colIndex) => {
                const ranges = column.hours.filter(range => minute(range.start) < (hour + 1) * 60 && minute(range.end ?? "") > hour * 60);
                const blocked = column.blocks?.some(range => minute(range.start) < (hour + 1) * 60 && minute(range.end ?? "") > hour * 60);
                const configured = ranges.length > 0;
                const precise = ranges.map(range => `${range.start}–${range.end}`).join(", ");
                const state = blocked ? "Bloqueo configurado" : configured ? "Horario configurado" : "Sin horario configurado";
                const cellLabel = `${column.label}, ${clock(hour)}–${clock(hour + 1)}: ${state}${precise ? ` (${precise})` : ""}`;
                const readOnly = !onChange || nonHourly.some(value => value.key === column.key);
                const content = <><span aria-hidden="true" className={`${onChange ? "inline-block" : "hidden"} size-2 rounded-full ${blocked ? "bg-neutral-500" : configured ? "bg-success-600" : "bg-neutral-200"}`} /><span className="sr-only">{state}</span></>;
                return <td key={column.key} className={`border-b border-l border-line p-0 ${blocked ? "calendar-blocked" : configured ? "bg-success-100" : "bg-white"}`}>{readOnly ? <span title={cellLabel} aria-label={cellLabel} className="flex min-h-9 items-center justify-center">{content}</span> : <button type="button" data-row={rowIndex} data-col={colIndex} aria-label={cellLabel} aria-pressed={configured} disabled={disabled} className="flex min-h-11 w-full items-center justify-center hover:bg-success-100 focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-brand-600" onClick={() => {
                    const next = toggleWholeHour(column.hours, hour);
                    if (!next) { setMessage("El horario admite hasta dos intervalos por día. Ajusta las horas en los campos Desde y Hasta para mantener los descansos."); return; }
                    setMessage(""); onChange(column.key, next);
                }} onKeyDown={event => {
                    const directions: Record<string, [number, number]> = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
                    const direction = directions[event.key]; if (!direction) return;
                    event.preventDefault(); table.current?.querySelector<HTMLButtonElement>(`button[data-row="${Math.min(hours.length - 1, Math.max(0, rowIndex + direction[0]))}"][data-col="${Math.min(columns.length - 1, Math.max(0, colIndex + direction[1]))}"]`)?.focus();
                }}>{content}</button>}</td>;
            })}</tr>)}</tbody></table>
        </div>
        {columns.some(column => column.detail) && <ul className="space-y-1 text-xs text-neutral-600">{columns.filter(column => column.detail).map(column => <li key={column.key}><strong>{column.label}:</strong> {column.detail}</li>)}</ul>}
    </section>;
}

export function weeklyColumns(days: Record<string, Hours[]>): ScheduleColumn[] {
    return daysOfWeek.map(([key, label]) => ({ key, label, short: label.slice(0, 3), hours: days[key] ?? [] }));
}
