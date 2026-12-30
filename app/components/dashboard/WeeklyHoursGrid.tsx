"use client";

import { useEffect, useEffectEvent, useId, useRef, useState, type ReactNode } from "react";
import type { Hours } from "@/app/lib/flexible-schedule";
import AppIcon from "@/app/components/ui/AppIcon";
import { spokenTime } from "./schedule-block-form";
import { daysOfWeek, firstHours } from "./schedule-controls";
import { t } from "@/app/lib/i18n";
import { closedDay } from "./panel-styles";

export type ScheduleColumn = { key: string; label: string; short?: string; hours: Hours[];
    /** Tramos que se pintan aparte del horario habitual; también van en `hours`. */ special?: (Hours & { tone: "individual" | "group" })[];
    blocks?: (Hours & { id?: number; reason?: string | null })[] };
/** Lo elegido en la semana: un día, o uno de sus intervalos por su hora de inicio. */
export type WeekSelection = { day: string; start?: string };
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

export const mergeHours = (hours: Hours[]) => hours.length ? paintHours(hours, minute(hours[0].start), minute(hours[0].end), true) : [];
const covers = (hours: Hours[], from: number, to: number) => hours.some(row => minute(row.start) <= from && minute(row.end) >= to);

const moreHours = "min-h-11 w-full px-3 text-left text-sm font-semibold text-brand-800 hover:bg-brand-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50 lg:pointer-fine:min-h-9";

/** El calendario de horas. Con `onChange` se edita: arrastrar marca un bloque; un toque, una sola celda. */
export default function WeeklyHoursGrid({ columns, onChange, disabled = false, label = t("Horario semanal por horas"), maxRanges, heading, actions, shown, soft, selection, onSelect, describedBy }: {
    columns: ScheduleColumn[]; onChange?: (changes: Record<string, Hours[]>) => void; disabled?: boolean; label?: string;
    /** El horario habitual admite dos tramos por día: un solo descanso. */ maxRanges?: number;
    /** Título en la misma línea que la ayuda. */ heading?: ReactNode; actions?: ReactNode; /** Verde suave mientras aún no toca este paso. */ soft?: boolean;
    /** Con `onSelect`, tocar un bloque o un día lo elige en vez de borrarlo, y la tabla crece con la página en lugar de tener su propio desplazamiento. */
    /** La ayuda está fuera de la tabla. */ describedBy?: string;
    selection?: WeekSelection | null; onSelect?: (selection: WeekSelection | null, /** Tocó algo que ya existía. */ picked?: boolean) => void;
    /** Cambia cuando la tabla vuelve a mostrarse, para abrir de nuevo en la primera hora. */ shown?: string;
}) {
    const ownHint = useId();
    const hint = describedBy ?? ownHint;
    const [message, setMessage] = useState("");
    const [fullDay, setFullDay] = useState(false);
    const editable = Boolean(onChange);
    // Junto al calendario de fechas, la tabla ocupa todo el alto de ese paso y basta la columna de horas: el encabezado queda para lectores de pantalla.
    const days = columns.length > 1;
    const single = Boolean(heading) && !days;
    // Al elegir horas, las medias horas se ven siempre (decisión de la propietaria): sin botón ni interruptor.
    const half = editable;
    const [drag, setDrag] = useState<{ start: Cell; end: Cell; on: boolean } | null>(null);
    const [active, setActive] = useState<Cell | null>(null);
    const closedDays = useRef<Record<string, Hours[]>>({});
    const table = useRef<HTMLTableElement>(null);
    // Al editar se muestran las 24 horas; al consultar, las habituales, y ampliamos la tabla si hay horarios fuera de ese rango.
    // Un día bloqueado completo no obliga a mostrar las 24 horas.
    const bounds = columns.flatMap(column => [...column.hours, ...(column.blocks ?? []).filter(row => row.start !== "00:00" || row.end !== "24:00")].flatMap(row => [minute(row.start) / 60, minute(row.end) / 60])).filter(Number.isFinite);
    // Con selección, abre desde una hora antes de la primera configurada; el resto se muestra con un botón y nunca se oculta lo marcado.
    const [opening] = useState(() => bounds.length ? [Math.max(0, Math.floor(Math.min(...bounds)) - 1), Math.min(24, Math.ceil(Math.max(...bounds)) + 1)] : [8, 18]);
    const [wider, setWider] = useState({ before: false, after: false });
    const allDay = fullDay || editable;
    const start = onSelect ? wider.before ? 0 : Math.floor(Math.min(opening[0], ...bounds)) : allDay ? 0 : Math.max(0, Math.floor(Math.min(8, ...bounds)));
    const end = onSelect ? wider.after ? 24 : Math.ceil(Math.max(opening[1], ...bounds)) : allDay ? 24 : Math.min(24, Math.ceil(Math.max(18, ...bounds)));
    const step = half ? 30 : 60;
    const rows = Array.from({ length: (end - start) * 60 / step }, (_, index) => start * 60 + index * step);
    // Con las 24 horas a la vista, la tabla abre en la primera hora de atención.
    const [firstHour] = useState(() => Math.max(0, Math.floor(Math.min(8, ...bounds)) - 1));
    useEffect(() => {
        const box = table.current?.parentElement;
        const row = table.current?.querySelector<HTMLElement>(`tr[data-minute="${firstHour * 60}"]`);
        if (editable && !onSelect && box && row) box.scrollTop = row.offsetTop - (table.current?.tHead?.offsetHeight ?? 0);
    }, [editable, firstHour, half, onSelect, shown]);

    function paint(from: Cell, to: Cell, on: boolean) {
        const [top, bottom] = [Math.min(from.row, to.row), Math.max(from.row, to.row)];
        const changes: Record<string, Hours[]> = {};
        let refused = false;
        for (let col = Math.min(from.col, to.col); col <= Math.max(from.col, to.col); col++) {
            const next = paintHours(columns[col].hours, rows[top], rows[bottom] + step, on);
            if (maxRanges && next.length > maxRanges) refused = true;
            else changes[columns[col].key] = next;
        }
        setMessage(refused ? t("Cada día admite un solo descanso. Marca las horas que faltan en medio o borra el otro descanso.") : "");
        if (!Object.keys(changes).length) return;
        onChange?.(changes);
        const [day] = Object.keys(changes);
        onSelect?.(from.col !== to.col ? null : { day, start: on ? changes[day].find(range => minute(range.end) > rows[top])?.start : undefined });
    }
    const finishDrag = useEffectEvent(() => {
        // Sin movimiento lo resuelve el clic, igual que con teclado o con el dedo.
        if (drag && (drag.start.row !== drag.end.row || drag.start.col !== drag.end.col)) paint(drag.start, drag.end, drag.on);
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
    const rangeAt = (column: ScheduleColumn, from: number) => mergeHours(column.hours).find(range => minute(range.start) < from + step && minute(range.end) > from);
    const focused = active && active.row < rows.length ? active : { row: onSelect ? 0 : Math.min(rows.length - 1, firstHour * 60 / step), col: 0 };
    // En la semana, cada tramo es claro con contorno; con una sola columna, el tono marca si ya toca este paso.
    const outlined = editable && days;
    const marked = editable && !soft && !days ? "bg-success-200" : "bg-success-100";
    const height = onSelect ? "" : !editable ? "max-h-[32rem]" : single ? "max-h-[max(16rem,calc(100dvh-22rem))] pt-1 lg:max-h-none lg:min-h-[22rem] lg:shrink-0 lg:grow lg:basis-0" : "max-h-[max(18rem,calc(100dvh-26rem))]";

    // Con la tabla a lo largo de la página, el aviso queda a la vista sobre la barra de guardar.
    const notice = message && <p role="status" className={`rounded-lg bg-warning-50 p-3 text-sm text-warning-950 ${onSelect ? "week-notice sticky z-[16] ring-1 ring-warning-400" : ""}`}>{message}</p>;

    // La tabla puede desplazarse dentro de su caja en móvil, sin ensanchar toda la página.
    return <section className={`w-full min-w-0 max-w-full ${onSelect ? "" : "overflow-hidden"} ${single ? "flex grow flex-col gap-2" : "space-y-2"}`} style={onSelect ? undefined : { contain: "inline-size layout paint" }}>
        {!describedBy && <div className={`flex items-center justify-between gap-2 ${single ? "lg:min-h-12" : "flex-wrap"}`}>
            <div className={single ? "min-w-0" : "min-w-0 flex-1 basis-72"}>{heading}<p id={hint} className={`max-w-2xl text-sm text-neutral-600 ${heading ? "mt-0.5" : ""}`}>{editable ? <>
                {days ? t("Arrastra o toca para marcar tus horas.") : t("Arrastra o toca para marcarlas.")}{days && ` ${t("Toca el nombre de un día para abrirlo o cerrarlo.")}`}
                <span className="sr-only"> {t("Con teclado, las flechas mueven el foco, Espacio marca o borra, y Mayúsculas con flechas extiende.")}</span>
            </> : <>{t("Esta vista no indica cupos libres.")}</>}</p></div>
            <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${single ? "shrink-0" : ""}`}>{actions}{!editable && <button type="button" disabled={disabled} aria-pressed={fullDay} onClick={() => setFullDay(value => !value)}
                    className="min-h-11 shrink-0 rounded-lg px-1 text-sm font-semibold text-brand-800 hover:underline focus-visible:outline-2 focus-visible:outline-brand-700 lg:pointer-fine:min-h-10">{fullDay ? t("Ver horas de atención") : t("Ver las 24 horas")}</button>}</div>
        </div>}
        {!onSelect && notice}
        <div className={`block w-full min-w-0 max-w-full rounded-xl border border-line bg-surface ${onSelect ? "overflow-clip" : "overflow-auto pr-2 pb-1"} ${height}`} style={onSelect ? undefined : { contain: "inline-size layout paint" }} tabIndex={onSelect ? undefined : 0} role="region" aria-label={label} aria-describedby={hint}>
            {onSelect && start > 0 && <button type="button" disabled={disabled} className={moreHours} onClick={() => setWider({ ...wider, before: true })}>{t("Ver antes de las")} {spokenTime(start * 60)}</button>}
            <table ref={table} className="w-full table-fixed border-collapse text-sm select-none" style={onSelect ? undefined : { minWidth: `${64 + columns.length * 36}px` }}>
                <caption className="sr-only">{label}{t(". Hora de Costa Rica. Horarios configurados; no representa disponibilidad libre para reservar.")}</caption>
                {single && <colgroup><col className="w-20" /><col /></colgroup>}
                <thead className={single ? "sr-only" : `sticky top-0 z-10 bg-surface ${onSelect ? "md:-top-6" : ""}`}><tr>
                    <th scope="col" className="sticky left-0 z-[2] w-16 bg-surface p-2 text-right sm:w-18 text-xs font-medium text-neutral-600">{t("Hora")}</th>
                    {columns.map(column => <th key={column.key} scope="col" className="px-0.5 py-1.5 text-center font-semibold text-neutral-700">
                        {onSelect ? <button type="button" disabled={disabled} aria-label={`${column.label}, ${column.hours.length ? t("abierto") : t("cerrado")}`} aria-pressed={selection?.day === column.key} onClick={() => { setMessage(""); onSelect({ day: column.key }, true); }}
                            className={`min-h-11 w-full rounded-xl px-1 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 aria-pressed:bg-brand aria-pressed:text-on-brand max-sm:px-0 max-sm:text-xs lg:pointer-fine:min-h-9 ${column.hours.length ? "bg-success-100 text-success-900 hover:bg-success-200" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"}`}>{column.short ?? column.label}</button>
                            : editable && days ? <button type="button" disabled={disabled} aria-label={column.label} aria-pressed={column.hours.length > 0} title={column.hours.length ? t("Cerrar este día") : t("Abrir este día")} onClick={() => toggleDay(column)}
                            className="min-h-11 w-full rounded-xl bg-neutral-100 px-1 text-neutral-600 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 aria-pressed:bg-success-100 aria-pressed:text-success-900 max-sm:px-0 max-sm:text-xs lg:pointer-fine:min-h-9">{column.short ?? column.label}</button>
                            : <span className="block px-1 py-2"><span className="sr-only">{column.label}</span><span aria-hidden="true" className="block first-letter:uppercase">{column.short ?? column.label}</span></span>}
                    </th>)}
                </tr></thead>
                <tbody>{rows.map((from, row) => <tr key={from} data-minute={from}>
                    <th scope="row" className={`sticky left-0 z-[2] bg-surface px-2 pr-3 text-right align-top text-xs whitespace-nowrap max-sm:px-1 ${from % 60 ? "font-normal text-neutral-500" : "font-bold text-neutral-900"}`}>{spokenTime(from)}</th>
                    {columns.map((column, col) => {
                        const to = from + step;
                        const ranges = column.hours.filter(range => minute(range.start) < to && minute(range.end) > from);
                        const block = column.blocks?.find(range => minute(range.start) < to && minute(range.end) > from);
                        const blocked = Boolean(block);
                        // Une los tramos seguidos (por ejemplo, turnos de media hora) para dibujarlos como un solo bloque.
                        const merged = mergeHours(column.hours);
                        // Cada evento grupal queda como su propio bloque, aunque haya otro enseguida.
                        const special = [...(column.special ?? []).filter(range => range.tone === "group"),
                            ...mergeHours((column.special ?? []).filter(range => range.tone === "individual")).map(range => ({ ...range, tone: "individual" as const }))];
                        const specialAt = (index: number) => special.find(range => minute(range.start) < rows[index] + step && minute(range.end) > rows[index]);
                        const own = specialAt(row);
                        const full = covers(merged, from, to);
                        const precise = ranges.map(range => `${range.start}–${range.end}`).join(", ");
                        const state = blocked ? t("Bloqueo configurado") : own?.tone === "group" ? t("Evento grupal configurado") : ranges.length ? t("Horario configurado") : t("Sin horario configurado");
                        const cellLabel = `${column.label}, ${clock(from)}–${clock(to)}: ${state}${precise ? ` (${precise})` : ""}`;
                        const preview = drag && within(row, drag.start.row, drag.end.row) && within(col, drag.start.col, drag.end.col);
                        // El intervalo elegido, o todos los del día elegido.
                        const picked = onSelect && selection?.day === column.key && selection.start !== undefined && rangeAt(column, from)?.start === selection.start;
                        const kind = (index: number) => {
                            if (index < 0 || index >= rows.length) return "";
                            const dragged = drag && within(index, drag.start.row, drag.end.row) && within(col, drag.start.col, drag.end.col);
                            if (dragged) return drag.on ? "on" : "";
                            const covering = column.blocks?.find(range => minute(range.start) < rows[index] + step && minute(range.end) > rows[index]);
                            if (covering) return `block ${covering.id ?? covering.start}`;
                            const other = specialAt(index);
                            return other ? `${other.tone} ${other.start}` : covers(merged, rows[index], rows[index] + step) ? "on" : "";
                        };
                        const shown = kind(row), opens = shown !== "" && kind(row - 1) !== shown, closes = shown !== "" && kind(row + 1) !== shown;
                        let last = row;
                        while (opens && kind(last + 1) === shown) last++;
                        // Los minutos exactos de un tramo se conservan en su texto.
                        const begin = merged.map(range => minute(range.start)).find(value => shown === "on" && value > from - step && value < from) ?? from;
                        const finish = merged.map(range => minute(range.end)).find(value => shown === "on" && value > rows[last] + step && value < rows[last] + 2 * step) ?? rows[last] + step;
                        const look = shown === "on" ? { fill: marked, text: "text-success-900", icon: "text-success-700", name: "success" as const }
                            : shown.startsWith("group") ? { fill: "bg-group-100", text: "text-group-900", icon: "text-group-500", name: "clients" as const }
                            : shown.startsWith("individual") ? { fill: "bg-brand-200", text: "text-brand-950", icon: "text-brand-700", name: "profile" as const }
                            : { fill: "bg-blocked-100", text: "text-blocked-900", icon: "text-blocked-500", name: "block" as const };
                        // Un tramo con minutos se dibuja a su tamaño real dentro de la celda.
                        const partial = shown === "" && !preview && ranges.map(range => {
                            const top = Math.max(0, minute(range.start) - from) / step * 100;
                            return <span key={range.start} aria-hidden="true" className={`absolute ${days ? "inset-x-0.5" : "inset-x-0"} ${marked}`} style={{ top: `${top}%`, height: `${Math.min(100, (minute(range.end) - from) / step * 100) - top}%` }} />;
                        });
                        return <td key={column.key} className={`relative border-neutral-100 p-0 ${shown !== "" && !closes ? "" : "border-b"} ${outlined ? "border-l" : ""} ${outlined && !column.hours.length ? onSelect ? closedDay : "bg-neutral-50" : ""}`}>
                            {partial}
                            {shown !== "" && <span aria-hidden="true" className={`pointer-events-none absolute inset-y-0 ${days ? "inset-x-0.5" : "inset-x-0"} ${picked && shown === "on" ? "bg-success-200" : look.fill} ${outlined ? `${picked ? "border-x-2" : "border-x"} ${picked ? "border-brand" : shown === "on" ? "border-success-300" : shown.startsWith("block") ? "border-blocked-200" : "border-transparent"} ${opens ? picked ? "border-t-2" : "border-t" : ""} ${closes ? picked ? "border-b-2" : "border-b" : ""}` : ""} ${opens && begin === from ? "rounded-t-xl" : ""} ${closes && finish === to ? "rounded-b-xl" : ""}`} />}
                            {opens && <span aria-hidden="true" className={`pointer-events-none absolute z-[1] flex font-semibold ${days && last > row ? "top-1.5 items-center 2xl:items-start" : "inset-y-0 items-center"} ${days ? "" : "whitespace-nowrap"} ${look.text} ${days ? `inset-x-1 ${outlined ? "2xl:inset-x-2.5" : ""} ${last > row + 1 ? "flex-col 2xl:flex-row" : ""} justify-center gap-1 text-xs xl:text-[11px] 2xl:text-xs` : "left-3 gap-2 text-sm"}`}>
                                <AppIcon name={look.name} className={`shrink-0 stroke-[2.5] ${look.icon} ${days ? "size-3.5" : "size-4"}`} />
                                <span className={days ? `hidden min-w-0 text-center leading-tight ${last > row + 1 ? "xl:inline" : "2xl:inline"}` : ""}>{shown.startsWith("block") ? <span className="line-clamp-2 break-words">{block?.reason || t("Bloqueado")}</span> : own && shown !== "on" ? `${spokenTime(minute(own.start))} – ${spokenTime(minute(own.end))}` : <><span className="whitespace-nowrap">{spokenTime(begin)} –</span> <span className="whitespace-nowrap">{spokenTime(finish)}</span></>}</span></span>}
                            {!editable ? <span title={cellLabel} aria-label={cellLabel} className="relative block min-h-9"><span className="sr-only">{state}</span></span>
                                : <button type="button" data-row={row} data-col={col} aria-label={cellLabel} aria-pressed={full} disabled={disabled}
                                    tabIndex={focused.row === row && focused.col === col ? 0 : -1} onFocus={() => setActive({ row, col })}
                                    className="relative block min-h-11 w-full hover:bg-brand-600/15 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 lg:pointer-fine:min-h-7"
                                    onPointerDown={event => {
                                        if (event.pointerType === "touch" || event.button !== 0) return;
                                        setDrag({ start: { row, col }, end: { row, col }, on: !full });
                                    }}
                                    onPointerEnter={() => { if (drag) setDrag({ ...drag, end: { row, col } }); }}
                                    onClick={() => {
                                        const existing = onSelect && rangeAt(column, from);
                                        if (existing) { setMessage(""); onSelect({ day: column.key, start: existing.start }, true); }
                                        else paint({ row, col }, { row, col }, !full);
                                    }}
                                    onKeyDown={event => {
                                        const existing = (event.key === "Delete" || event.key === "Backspace") && onSelect && rangeAt(column, from);
                                        if (existing) {
                                            event.preventDefault();
                                            onChange?.({ [column.key]: paintHours(column.hours, minute(existing.start), minute(existing.end), false) });
                                            onSelect({ day: column.key });
                                            return;
                                        }
                                        if (event.key === "Escape" && onSelect && selection) { event.preventDefault(); onSelect(null); return; }
                                        const directions: Record<string, [number, number]> = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
                                        const direction = directions[event.key]; if (!direction) return;
                                        event.preventDefault();
                                        const next = { row: Math.min(rows.length - 1, Math.max(0, row + direction[0])), col: Math.min(columns.length - 1, Math.max(0, col + direction[1])) };
                                        table.current?.querySelector<HTMLButtonElement>(`button[data-row="${next.row}"][data-col="${next.col}"]`)?.focus();
                                        if (event.shiftKey) paint(next, next, full);
                                    }}><span className="sr-only">{state}</span></button>}
                        </td>;
                    })}
                </tr>)}</tbody>
            </table>
            {onSelect && end < 24 && <button type="button" disabled={disabled} className={moreHours} onClick={() => setWider({ ...wider, after: true })}>{t("Ver después de las")} {spokenTime(end * 60)}</button>}
        </div>
        {onSelect && notice}
    </section>;
}

export function weeklyColumns(days: Record<string, Hours[]>): ScheduleColumn[] {
    return daysOfWeek.map(([key, name]) => { const label = t(name); return { key, label, short: label.slice(0, 3), hours: days[key] ?? [] }; });
}
