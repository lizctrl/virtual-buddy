"use client";

import { useEffect, useEffectEvent, useId, useRef, useState, type ReactNode } from "react";
import type { Hours } from "@/app/lib/flexible-schedule";
import AppIcon from "@/app/components/ui/AppIcon";
import { hourNames } from "@/app/components/calendar/TimePicker";
import { atTime, spokenTime } from "./schedule-block-form";
import { daysOfWeek, firstHours } from "./schedule-controls";

export type ScheduleColumn = { key: string; label: string; short?: string; hours: Hours[]; detail?: string;
    /** Con `id`, el tramo es un bloqueo del negocio y se puede quitar. */ blocks?: (Hours & { id?: number })[];
    /** Minuto del día hasta el que ya pasó el tiempo. */ pastUntil?: number };
type Cell = { row: number; col: number };
const minute = (time = "") => /^\d{2}:\d{2}$/.test(time) ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) : NaN;
const clock = (value: number) => `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;

/** Marca o borra un tramo del día. Trabaja en minutos: lo que queda fuera del tramo se conserva exacto. */
export function paintHours(hours: Hours[], from: number, to: number, on: boolean): Hours[] {
    let ranges = hours.map(row => [minute(row.start), minute(row.end)]);
    ranges = on ? [...ranges, [from, to]] : ranges.flatMap(([start, end]) => [[start, Math.min(end, from)], [Math.max(start, to), end]]).filter(([start, end]) => end > start);
    const joined: number[][] = [];
    for (const [start, end] of ranges.sort((a, b) => a[0] - b[0])) {
        const last = joined.at(-1);
        if (last && start <= last[1]) last[1] = Math.max(last[1], end);
        else joined.push([start, end]);
    }
    return joined.map(([start, end]) => ({ start: clock(start), end: clock(end) }));
}

const covers = (hours: Hours[], from: number, to: number) => hours.some(row => minute(row.start) <= from && minute(row.end) >= to);

/** El calendario de horas. Con `onChange` se edita: arrastrar marca un bloque; un toque, una sola celda. */
export default function WeeklyHoursGrid({ columns, onChange, disabled = false, label = "Horario semanal por horas", maxRanges, onSelect, onBlock, heading, shown }: {
    columns: ScheduleColumn[]; onChange?: (changes: Record<string, Hours[]>) => void; disabled?: boolean; label?: string;
    /** El horario habitual admite dos tramos por día: un solo descanso. */ maxRanges?: number;
    /** Elegir un tramo de un solo día, en minutos, sin cambiar el horario. */ onSelect?: (key: string, from: number, to: number) => void;
    /** Tocar un bloqueo del negocio. */ onBlock?: (id: number) => void;
    /** Versión pequeña, de una sola columna, con su título y la ayuda en la misma línea. */ heading?: ReactNode;
    /** Cambia cuando la tabla vuelve a mostrarse, para abrir de nuevo en la primera hora. */ shown?: string;
}) {
    const hint = useId();
    const compact = Boolean(heading);
    const [message, setMessage] = useState("");
    const [fullDay, setFullDay] = useState(false);
    const editable = Boolean(onChange);
    const interactive = editable || Boolean(onSelect);
    const [anchor, setAnchor] = useState<Cell | null>(null);
    const [half, setHalf] = useState(() => editable && columns.some(column => column.hours.some(row => minute(row.start) % 60 || minute(row.end) % 60)));
    const [drag, setDrag] = useState<{ start: Cell; end: Cell; on: boolean } | null>(null);
    const [active, setActive] = useState<Cell | null>(null);
    const closedDays = useRef<Record<string, Hours[]>>({});
    const table = useRef<HTMLTableElement>(null);
    // Al editar se muestran las 24 horas; al consultar, las habituales, y ampliamos la tabla si hay horarios fuera de ese rango.
    // Un día bloqueado completo no obliga a mostrar las 24 horas.
    const bounds = columns.flatMap(column => [...column.hours, ...(column.blocks ?? []).filter(row => row.start !== "00:00" || row.end !== "24:00")].flatMap(row => [minute(row.start) / 60, minute(row.end) / 60])).filter(Number.isFinite);
    const allDay = fullDay || interactive;
    const start = allDay ? 0 : Math.max(0, Math.floor(Math.min(8, ...bounds)));
    const end = allDay ? 24 : Math.min(24, Math.ceil(Math.max(18, ...bounds)));
    const step = half ? 30 : 60;
    const rows = Array.from({ length: (end - start) * 60 / step }, (_, index) => start * 60 + index * step);
    // Con las 24 horas a la vista, la tabla abre en la primera hora de atención.
    const [firstHour] = useState(() => Math.max(0, Math.floor(Math.min(8, ...bounds)) - 1));
    useEffect(() => {
        const box = table.current?.parentElement;
        const row = table.current?.querySelector<HTMLElement>(`tr[data-minute="${firstHour * 60}"]`);
        if (interactive && box && row) box.scrollTop = row.offsetTop - (table.current?.tHead?.offsetHeight ?? 0);
    }, [interactive, firstHour, half, shown]);

    function paint(from: Cell, to: Cell, on: boolean) {
        const [top, bottom] = [Math.min(from.row, to.row), Math.max(from.row, to.row)];
        const changes: Record<string, Hours[]> = {};
        let refused = false;
        for (let col = Math.min(from.col, to.col); col <= Math.max(from.col, to.col); col++) {
            const next = paintHours(columns[col].hours, rows[top], rows[bottom] + step, on);
            if (maxRanges && next.length > maxRanges) refused = true;
            else changes[columns[col].key] = next;
        }
        setMessage(refused ? "Cada día admite un solo descanso. Marca las horas que faltan en medio o borra el otro descanso." : "");
        if (Object.keys(changes).length) onChange?.(changes);
    }
    function choose(from: Cell, to: Cell) {
        setAnchor(null);
        setMessage("");
        onSelect?.(columns[from.col].key, rows[Math.min(from.row, to.row)], rows[Math.max(from.row, to.row)] + step);
    }
    /** El primer toque marca el inicio y el segundo, el final. */
    function pick(cell: Cell, blockId?: number) {
        const column = columns[cell.col];
        if (rows[cell.row] + step <= (column.pastUntil ?? 0)) setMessage("Ese tiempo ya pasó. Elige una hora más adelante.");
        else if (anchor?.col === cell.col) choose(anchor, cell);
        else if (blockId !== undefined) onBlock?.(blockId);
        else {
            setAnchor(cell);
            setMessage(`Empieza el ${column.label.replace(",", "")} ${atTime(rows[cell.row])} Ahora toca la última hora, o toca la misma para bloquear solo esa.`);
        }
    }
    const finishDrag = useEffectEvent(() => {
        // Sin movimiento lo resuelve el clic, igual que con teclado o con el dedo.
        if (drag && (drag.start.row !== drag.end.row || drag.start.col !== drag.end.col)) {
            if (onSelect) choose(drag.start, drag.end);
            else paint(drag.start, drag.end, drag.on);
        }
        setDrag(null);
    });
    const dragging = drag !== null;
    useEffect(() => {
        if (!dragging) return;
        const finish = () => finishDrag();
        const cancel = () => setDrag(null);
        window.addEventListener("pointerup", finish);
        window.addEventListener("pointercancel", cancel);
        return () => { window.removeEventListener("pointerup", finish); window.removeEventListener("pointercancel", cancel); };
    }, [dragging]);

    function toggleDay(column: ScheduleColumn) {
        setMessage("");
        if (column.hours.length) {
            closedDays.current[column.key] = column.hours;
            onChange?.({ [column.key]: [] });
        } else onChange?.({ [column.key]: closedDays.current[column.key] ?? columns.find(item => item.hours.length)?.hours ?? firstHours });
    }
    const within = (value: number, a: number, b: number) => value >= Math.min(a, b) && value <= Math.max(a, b);
    const focused = active && active.row < rows.length ? active : { row: Math.min(rows.length - 1, firstHour * 60 / step), col: 0 };
    const days = columns.length > 1;
    const marked = editable ? "bg-success-200" : "bg-success-100";

    // La tabla puede desplazarse dentro de su caja en móvil, sin ensanchar toda la página.
    return <section className={`w-full min-w-0 max-w-full overflow-hidden ${compact ? "space-y-2" : "space-y-3"}`} style={{ contain: "inline-size layout paint" }}>
        <div className={`flex items-center justify-between gap-2 ${compact ? "" : "flex-wrap"}`}>
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">{heading}<p id={hint} className="max-w-2xl text-sm text-neutral-600">{onSelect ? <>
                Arrastra sobre las horas que quieres bloquear, o toca la primera y luego la última. Para bloquear todo el día, toca su nombre.
                <span className="sr-only"> Con teclado, las flechas mueven el foco y Espacio elige.</span>
            </> : editable ? <>
                {compact ? "Arrastra o toca para marcarlas." : "Arrastra sobre las horas en que atiendes para marcarlas en verde con un check. Arrastra de nuevo para borrarlas. En el celular, toca cada hora."}{days && " Toca el nombre de un día para abrirlo o cerrarlo."}
                <span className="sr-only"> Con teclado, las flechas mueven el foco, Espacio marca o borra, y Mayúsculas con flechas extiende.</span>
            </> : <>Verde con check: horas en que atiendes. Rojo con X: horas bloqueadas{onBlock && "; tócalas para quitar el bloqueo"}. Esta vista no indica cupos libres.</>}</p></div>
            <button type="button" disabled={disabled} aria-pressed={interactive ? half : fullDay} onClick={() => { if (interactive) { setHalf(value => !value); setActive(null); setAnchor(null); setMessage(""); } else setFullDay(value => !value); }}
                className={`min-h-11 shrink-0 rounded-lg text-sm font-semibold text-brand-800 ${compact ? "px-1 lg:min-h-10 hover:underline focus-visible:outline-2 focus-visible:outline-brand-700" : "border border-line px-3 hover:bg-brand-50"}`}>{interactive ? half ? "Ver horas completas" : "Ver medias horas" : fullDay ? "Ver horas de atención" : "Ver las 24 horas"}</button>
        </div>
        {message && <p role="status" className={`rounded-lg p-3 text-sm ${anchor ? "bg-brand-50 font-semibold text-brand-900" : "bg-warning-50 text-warning-950"}`}>{message}</p>}
        <div className={`block w-full min-w-0 max-w-full overflow-auto bg-white ${compact ? "max-h-[max(16rem,calc(100dvh-22rem))] rounded-2xl border border-line py-1 pr-2 lg:max-h-[17.5rem]" : "max-h-[32rem] rounded-xl border border-line"}`} style={{ contain: "inline-size layout paint" }} tabIndex={0} role="region" aria-label={label} aria-describedby={hint}>
            <table ref={table} className="w-full table-fixed border-collapse text-sm select-none" style={{ minWidth: `${64 + columns.length * 36}px` }}>
                <caption className="sr-only">{label}. Hora de Costa Rica. Horarios configurados; no representa disponibilidad libre para reservar.</caption>
                {compact && <colgroup><col className="w-20" /><col /></colgroup>}
                <thead className={compact ? "sr-only" : "sticky top-0 z-10 bg-white"}><tr>
                    <th scope="col" className="w-16 border-b border-line p-2 text-left font-medium text-neutral-600">Hora</th>
                    {columns.map(column => <th key={column.key} scope="col" className="border-b border-l border-line p-0 text-center font-semibold text-neutral-700">
                        {onSelect ? <button type="button" disabled={disabled || (column.pastUntil ?? 0) >= 1440} aria-label={`Bloquear todo el día, ${column.label}`} title="Bloquear todo el día" onClick={() => { setAnchor(null); setMessage(""); onSelect(column.key, 0, 1440); }}
                            className="min-h-11 w-full px-1 text-brand-800 first-letter:uppercase hover:bg-brand-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 disabled:text-neutral-400">{column.short ?? column.label}</button>
                            : editable && days ? <button type="button" disabled={disabled} aria-label={column.label} aria-pressed={column.hours.length > 0} title={column.hours.length ? "Cerrar este día" : "Abrir este día"} onClick={() => toggleDay(column)}
                            className="min-h-11 w-full px-1 text-neutral-500 hover:bg-brand-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 aria-pressed:text-brand-800">{column.short ?? column.label}</button>
                            : <span className="block px-1 py-2"><span className="sr-only">{column.label}</span><span aria-hidden="true" className="block first-letter:uppercase">{column.short ?? column.label}</span></span>}
                    </th>)}
                </tr></thead>
                <tbody>{rows.map((from, row) => <tr key={from} data-minute={from}>
                    <th scope="row" className={`px-2 align-top text-xs font-medium whitespace-nowrap text-neutral-600 ${compact ? "pr-3 text-right" : "border-b border-line text-left"}`}>{from % 60 ? <span className="sr-only">{clock(from)}</span> : hourNames[from / 60]}</th>
                    {columns.map((column, col) => {
                        const to = from + step;
                        const ranges = column.hours.filter(range => minute(range.start) < to && minute(range.end) > from);
                        const block = column.blocks?.find(range => minute(range.start) < to && minute(range.end) > from);
                        const blocked = Boolean(block);
                        const past = Boolean(onSelect) && to <= (column.pastUntil ?? 0);
                        const chosen = anchor?.row === row && anchor.col === col;
                        const full = covers(column.hours, from, to);
                        const precise = ranges.map(range => `${range.start}–${range.end}`).join(", ");
                        const state = blocked ? "Bloqueo configurado" : ranges.length ? "Horario configurado" : "Sin horario configurado";
                        const cellLabel = `${column.label}, ${clock(from)}–${clock(to)}: ${state}${precise ? ` (${precise})` : ""}`;
                        const preview = drag && within(row, drag.start.row, drag.end.row) && within(col, drag.start.col, drag.end.col);
                        const choosing = chosen || Boolean(preview && onSelect);
                        // En la versión pequeña cada tramo es un solo bloque con su horario escrito, no una celda por hora.
                        const on = (index: number) => index >= 0 && index < rows.length && (drag && within(index, drag.start.row, drag.end.row) ? drag.on : covers(column.hours, rows[index], rows[index] + step));
                        const opens = compact && on(row) && !on(row - 1), closes = compact && on(row) && !on(row + 1);
                        let last = row;
                        while (opens && on(last + 1)) last++;
                        const mark = compact ? null : choosing || (blocked && !preview) ? "close" : preview ? drag.on ? "success" : null : full ? "success" : null;
                        const tone = compact ? "" : choosing ? "bg-danger-200" : preview ? drag.on ? "bg-success-200" : "bg-neutral-100" : blocked ? "bg-danger-100" : full ? marked : "bg-white";
                        // Un tramo con minutos se dibuja a su tamaño real dentro de la celda.
                        const partial = !preview && !blocked && !full && ranges.map(range => {
                            const top = Math.max(0, minute(range.start) - from) / step * 100;
                            return <span key={range.start} aria-hidden="true" className={`absolute inset-x-0 ${marked}`} style={{ top: `${top}%`, height: `${Math.min(100, (minute(range.end) - from) / step * 100) - top}%` }} />;
                        });
                        return <td key={column.key} className={`relative p-0 ${compact ? "border-neutral-100" : "border-l border-line"} ${past ? "opacity-45" : ""} ${compact && on(row) && !closes ? "" : half && !(from % 60) ? "border-b border-b-neutral-100" : "border-b"} ${tone}`}>
                            {partial}
                            {compact && on(row) && <span aria-hidden="true" className={`pointer-events-none absolute inset-0 bg-success-200 ${opens ? "rounded-t-xl" : ""} ${closes ? "rounded-b-xl" : ""}`} />}
                            {opens && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 z-[1] flex items-center gap-2 text-sm font-semibold whitespace-nowrap text-success-900"><AppIcon name="success" className="size-4 stroke-[2.5] text-success-700" />{spokenTime(from)} – {spokenTime(rows[last] + step)}</span>}
                            {mark && <span aria-hidden="true" className={`pointer-events-none absolute inset-0 z-[1] flex items-center justify-center ${mark === "close" ? "text-danger-600" : "text-success-700"}`}><AppIcon name={mark} className="size-4 stroke-[2.5]" /></span>}
                            {!interactive && onBlock && block?.id !== undefined ? <button type="button" aria-label={`Quitar bloqueo. ${cellLabel}`} title="Quitar bloqueo" disabled={disabled}
                                tabIndex={minute(block.start) >= from || row === 0 ? 0 : -1} onClick={() => onBlock(block.id!)}
                                className="relative block min-h-9 w-full hover:bg-neutral-500/15 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600" />
                            : !interactive ? <span title={cellLabel} aria-label={cellLabel} className="relative block min-h-9"><span className="sr-only">{state}</span></span>
                                : <button type="button" data-row={row} data-col={col} aria-label={cellLabel} aria-pressed={onSelect ? chosen : full} aria-disabled={past || undefined} disabled={disabled}
                                    tabIndex={focused.row === row && focused.col === col ? 0 : -1} onFocus={() => setActive({ row, col })}
                                    className={`relative block w-full hover:bg-brand-600/15 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 ${half ? "min-h-7" : compact ? "min-h-11 lg:min-h-9" : "min-h-11"}`}
                                    onPointerDown={event => { if (event.pointerType !== "touch" && event.button === 0 && !past) setDrag({ start: { row, col }, end: { row, col }, on: !full }); }}
                                    onPointerEnter={() => { if (drag) setDrag({ ...drag, end: { row, col: onSelect ? drag.start.col : col } }); }}
                                    onClick={() => onSelect ? pick({ row, col }, block?.id) : paint({ row, col }, { row, col }, !full)}
                                    onKeyDown={event => {
                                        const directions: Record<string, [number, number]> = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
                                        const direction = directions[event.key]; if (!direction) return;
                                        event.preventDefault();
                                        const next = { row: Math.min(rows.length - 1, Math.max(0, row + direction[0])), col: Math.min(columns.length - 1, Math.max(0, col + direction[1])) };
                                        table.current?.querySelector<HTMLButtonElement>(`button[data-row="${next.row}"][data-col="${next.col}"]`)?.focus();
                                        if (event.shiftKey && !onSelect) paint(next, next, full);
                                    }}><span className="sr-only">{state}</span></button>}
                        </td>;
                    })}
                </tr>)}</tbody>
            </table>
        </div>
        {columns.some(column => column.detail) && <ul className="space-y-1 text-xs text-neutral-600">{columns.filter(column => column.detail).map(column => <li key={column.key}><strong>{column.label}:</strong> {column.detail}</li>)}</ul>}
    </section>;
}

export function weeklyColumns(days: Record<string, Hours[]>): ScheduleColumn[] {
    return daysOfWeek.map(([key, label]) => ({ key, label, short: label.slice(0, 3), hours: days[key] ?? [] }));
}
