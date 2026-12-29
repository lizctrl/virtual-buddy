"use client";

import { useEffect, useEffectEvent, useId, useRef, useState, type ReactNode } from "react";
import type { Hours } from "@/app/lib/flexible-schedule";
import AppIcon from "@/app/components/ui/AppIcon";
import { atTime, spokenTime } from "./schedule-block-form";
import { daysOfWeek, firstHours } from "./schedule-controls";

export type ScheduleColumn = { key: string; label: string; short?: string; hours: Hours[];
    /** Tramos que se pintan aparte del horario habitual; también van en `hours`. */ special?: (Hours & { tone: "individual" | "group" })[];
    /** Con `id`, el tramo es un bloqueo del negocio y se puede quitar. */ blocks?: (Hours & { id?: number; reason?: string | null })[];
    /** Minuto del día hasta el que ya pasó el tiempo. */ pastUntil?: number };
/** Un día sin horario, al bloquear tiempo. */
export const closedPattern = "bg-neutral-50 bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgb(16_40_45/0.05)_6px_7px)]";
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

const mergeHours = (hours: Hours[]) => hours.length ? paintHours(hours, minute(hours[0].start), minute(hours[0].end), true) : [];
const covers = (hours: Hours[], from: number, to: number) => hours.some(row => minute(row.start) <= from && minute(row.end) >= to);

/** El calendario de horas. Con `onChange` se edita: arrastrar marca un bloque; un toque, una sola celda. */
export default function WeeklyHoursGrid({ columns, onChange, disabled = false, label = "Horario semanal por horas", maxRanges, onSelect, picked, onBlock, heading, actions, shown, soft }: {
    columns: ScheduleColumn[]; onChange?: (changes: Record<string, Hours[]>) => void; disabled?: boolean; label?: string;
    /** El horario habitual admite dos tramos por día: un solo descanso. */ maxRanges?: number;
    /** Elegir un tramo de un solo día, en minutos, sin cambiar el horario. */ onSelect?: (key: string, from: number, to: number) => void;
    /** Lo elegido hasta ahora, en minutos. */ picked?: { key: string; start: number; end: number };
    /** Tocar un bloqueo del negocio. */ onBlock?: (id: number) => void;
    /** Título en la misma línea que la ayuda. */ heading?: ReactNode; actions?: ReactNode; /** Verde suave mientras aún no toca este paso. */ soft?: boolean;
    /** Cambia cuando la tabla vuelve a mostrarse, para abrir de nuevo en la primera hora. */ shown?: string;
}) {
    const hint = useId();
    const [message, setMessage] = useState("");
    const [fullDay, setFullDay] = useState(false);
    const editable = Boolean(onChange);
    const interactive = editable || Boolean(onSelect);
    const [anchor, setAnchor] = useState<Cell | null>(null);
    // Junto al calendario de fechas, la tabla ocupa todo el alto de ese paso y basta la columna de horas: el encabezado queda para lectores de pantalla.
    const days = columns.length > 1;
    const single = Boolean(heading) && !days;
    // Al elegir horas, las medias horas se ven siempre (decisión de la propietaria): sin botón ni interruptor.
    const half = interactive;
    const [drag, setDrag] = useState<{ start: Cell; end: Cell; on: boolean; resize?: boolean } | null>(null);
    const resized = useRef(false);
    const isPicked = (index: number, col: number) => picked !== undefined && columns[col].key === picked.key && index >= 0 && index < rows.length && rows[index] >= picked.start && rows[index] < picked.end;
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
            onSelect?.(column.key, rows[cell.row], rows[cell.row] + step);
            setMessage(`Empieza el ${column.label.replace(",", "")} ${atTime(rows[cell.row])}. Ahora toca la última hora, o ajústala en «Hasta».`);
        }
    }
    const finishDrag = useEffectEvent(() => {
        // Sin movimiento lo resuelve el clic, igual que con teclado o con el dedo.
        if (drag && (drag.resize || drag.start.row !== drag.end.row || drag.start.col !== drag.end.col)) {
            if (drag.resize) resized.current = true;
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
    // En la semana, cada tramo es claro con contorno; con una sola columna, el tono marca si ya toca este paso.
    const outlined = interactive && days;
    const marked = editable && !soft && !days ? "bg-success-200" : "bg-success-100";
    const height = onSelect ? "max-h-[max(18rem,calc(100dvh-21rem))]" : !editable ? "max-h-[32rem]" : single ? "max-h-[max(16rem,calc(100dvh-22rem))] pt-1 lg:max-h-none lg:min-h-[22rem] lg:shrink-0 lg:grow lg:basis-0" : "max-h-[max(18rem,calc(100dvh-26rem))]";

    // La tabla puede desplazarse dentro de su caja en móvil, sin ensanchar toda la página.
    return <section className={`w-full min-w-0 max-w-full overflow-hidden ${single ? "flex grow flex-col gap-2" : "space-y-2"}`} style={{ contain: "inline-size layout paint" }}>
        <div className={`flex items-center justify-between gap-2 ${single ? "lg:min-h-12" : "flex-wrap"}`}>
            <div className={single ? "min-w-0" : "min-w-0 flex-1 basis-72"}>{heading}<p id={hint} className={`max-w-2xl text-sm text-neutral-600 ${heading ? "mt-0.5" : ""}`}>{onSelect ? <>
                Arrastra sobre las horas, o toca la primera y luego la última. Para todo el día, toca su nombre.{columns.some(column => column.blocks?.some(block => block.id !== undefined)) && " Toca un bloque rojo para quitarlo."}
                <span className="sr-only"> Con teclado, las flechas mueven el foco y Espacio elige.</span>
            </> : editable ? <>
                {days ? "Arrastra o toca para marcar tus horas." : "Arrastra o toca para marcarlas."}{days && " Toca el nombre de un día para abrirlo o cerrarlo."}
                <span className="sr-only"> Con teclado, las flechas mueven el foco, Espacio marca o borra, y Mayúsculas con flechas extiende.</span>
            </> : <>Esta vista no indica cupos libres.</>}</p></div>
            <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${single ? "shrink-0" : ""}`}>{actions}{!interactive && <button type="button" disabled={disabled} aria-pressed={fullDay} onClick={() => setFullDay(value => !value)}
                    className="min-h-11 shrink-0 rounded-lg px-1 text-sm font-semibold text-brand-800 hover:underline focus-visible:outline-2 focus-visible:outline-brand-700 lg:min-h-10">{fullDay ? "Ver horas de atención" : "Ver las 24 horas"}</button>}</div>
        </div>
        {message && <p role="status" className={`rounded-lg p-3 text-sm ${anchor ? "bg-brand-50 font-semibold text-brand-900" : "bg-warning-50 text-warning-950"}`}>{message}</p>}
        <div className={`block w-full min-w-0 max-w-full overflow-auto rounded-2xl border border-line bg-white pr-2 pb-1 ${height}`} style={{ contain: "inline-size layout paint" }} tabIndex={0} role="region" aria-label={label} aria-describedby={hint}>
            <table ref={table} className="w-full table-fixed border-collapse text-sm select-none" style={{ minWidth: `${64 + columns.length * 36}px` }}>
                <caption className="sr-only">{label}. Hora de Costa Rica. Horarios configurados; no representa disponibilidad libre para reservar.</caption>
                {single && <colgroup><col className="w-20" /><col /></colgroup>}
                <thead className={single ? "sr-only" : "sticky top-0 z-10 bg-white"}><tr>
                    <th scope="col" className="sticky left-0 z-[2] w-16 bg-white p-2 text-right sm:w-18 text-xs font-medium text-neutral-600">Hora</th>
                    {columns.map(column => <th key={column.key} scope="col" className="px-0.5 py-1.5 text-center font-semibold text-neutral-700">
                        {onSelect ? <button type="button" disabled={disabled || (column.pastUntil ?? 0) >= 1440} aria-label={`Bloquear todo el día, ${column.label}`} title="Bloquear todo el día" onClick={() => { setAnchor(null); setMessage(""); onSelect(column.key, 0, 1440); }}
                            className={`min-h-11 w-full rounded-xl px-1 transition-colors first-letter:uppercase ${column.hours.length ? "bg-success-100 text-success-900" : "bg-neutral-100 text-neutral-700"} hover:bg-blocked-200 hover:text-blocked-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 disabled:bg-transparent disabled:text-neutral-400 max-sm:px-0 max-sm:text-xs lg:min-h-9`}>{column.short ?? column.label}</button>
                            : editable && days ? <button type="button" disabled={disabled} aria-label={column.label} aria-pressed={column.hours.length > 0} title={column.hours.length ? "Cerrar este día" : "Abrir este día"} onClick={() => toggleDay(column)}
                            className="min-h-11 w-full rounded-xl bg-neutral-100 px-1 text-neutral-600 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 aria-pressed:bg-success-100 aria-pressed:text-success-900 max-sm:px-0 max-sm:text-xs lg:min-h-9">{column.short ?? column.label}</button>
                            : <span className="block px-1 py-2"><span className="sr-only">{column.label}</span><span aria-hidden="true" className="block first-letter:uppercase">{column.short ?? column.label}</span></span>}
                    </th>)}
                </tr></thead>
                <tbody>{rows.map((from, row) => <tr key={from} data-minute={from}>
                    <th scope="row" className={`sticky left-0 z-[2] bg-white px-2 pr-3 text-right align-top text-xs whitespace-nowrap max-sm:px-1 ${from % 60 ? "font-normal text-neutral-500" : "font-bold text-neutral-900"}`}>{spokenTime(from)}</th>
                    {columns.map((column, col) => {
                        const to = from + step;
                        const ranges = column.hours.filter(range => minute(range.start) < to && minute(range.end) > from);
                        const block = column.blocks?.find(range => minute(range.start) < to && minute(range.end) > from);
                        const blocked = Boolean(block);
                        const past = Boolean(onSelect) && to <= (column.pastUntil ?? 0);
                        const chosen = isPicked(row, col);
                        const closed = Boolean(onSelect) && !column.hours.length && !column.blocks?.length;
                        // Une los tramos seguidos (por ejemplo, turnos de media hora) para dibujarlos como un solo bloque.
                        const merged = mergeHours(column.hours);
                        // Cada evento grupal queda como su propio bloque, aunque haya otro enseguida.
                        const special = [...(column.special ?? []).filter(range => range.tone === "group"),
                            ...mergeHours((column.special ?? []).filter(range => range.tone === "individual")).map(range => ({ ...range, tone: "individual" as const }))];
                        const specialAt = (index: number) => special.find(range => minute(range.start) < rows[index] + step && minute(range.end) > rows[index]);
                        const own = specialAt(row);
                        const full = covers(merged, from, to);
                        const precise = ranges.map(range => `${range.start}–${range.end}`).join(", ");
                        const state = blocked ? "Bloqueo configurado" : own?.tone === "group" ? "Evento grupal configurado" : ranges.length ? "Horario configurado" : "Sin horario configurado";
                        const cellLabel = `${column.label}, ${clock(from)}–${clock(to)}: ${state}${precise ? ` (${precise})` : ""}`;
                        const preview = drag && within(row, drag.start.row, drag.end.row) && within(col, drag.start.col, drag.end.col);
                        const kind = (index: number) => {
                            if (index < 0 || index >= rows.length) return "";
                            const dragged = drag && within(index, drag.start.row, drag.end.row) && within(col, drag.start.col, drag.end.col);
                            if (onSelect && (dragged || (anchor?.row === index && anchor.col === col))) return "pick";
                            if (dragged) return drag.on ? "on" : "";
                            if (!drag && isPicked(index, col)) return "pick";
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
                            : shown === "pick" ? { fill: "bg-blocked-200", text: "text-blocked-900", icon: "text-blocked-900", name: "block" as const }
                            : { fill: "bg-blocked-100", text: "text-blocked-900", icon: "text-blocked-500", name: "block" as const };
                        // Un tramo con minutos se dibuja a su tamaño real dentro de la celda.
                        const partial = shown === "" && !preview && ranges.map(range => {
                            const top = Math.max(0, minute(range.start) - from) / step * 100;
                            return <span key={range.start} aria-hidden="true" className={`absolute ${days ? "inset-x-0.5" : "inset-x-0"} ${marked}`} style={{ top: `${top}%`, height: `${Math.min(100, (minute(range.end) - from) / step * 100) - top}%` }} />;
                        });
                        return <td key={column.key} className={`relative border-neutral-100 p-0 ${past ? "opacity-45" : ""} ${shown !== "" && !closes ? "" : "border-b"} ${outlined ? "border-l" : ""} ${closed ? closedPattern : outlined && !column.hours.length ? "bg-neutral-50" : ""}`}>
                            {closed && from === 720 && !shown && <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1 hidden text-center text-xs font-medium text-neutral-600 sm:block">Cerrado</span>}
                            {partial}
                            {shown !== "" && <span aria-hidden="true" className={`pointer-events-none absolute inset-y-0 ${days ? "inset-x-0.5" : "inset-x-0"} ${look.fill} ${outlined || shown === "pick" ? `border-x ${shown === "on" ? "border-success-300" : shown === "pick" ? "border-blocked-500" : shown.startsWith("block") ? "border-blocked-200" : "border-transparent"} ${opens ? "border-t" : ""} ${closes ? "border-b" : ""}` : ""} ${opens && begin === from ? "rounded-t-xl" : ""} ${closes && finish === to ? "rounded-b-xl" : ""}`} />}
                            {shown === "pick" && !drag && [opens && "-top-1", closes && "-bottom-1"].filter(Boolean).map(side => <span key={String(side)} aria-hidden="true" className={`pointer-events-none absolute left-1/2 z-[3] hidden size-2.5 -translate-x-1/2 rounded-full border-2 border-blocked-500 bg-white pointer-fine:block ${side}`} />)}
                            {opens && <span aria-hidden="true" className={`pointer-events-none absolute z-[1] flex font-semibold ${days && last > row ? "top-1.5 items-center 2xl:items-start" : "inset-y-0 items-center"} ${days ? "" : "whitespace-nowrap"} ${look.text} ${days ? `inset-x-1 ${outlined ? "2xl:inset-x-2.5" : ""} ${last > row + 1 ? "flex-col 2xl:flex-row" : ""} justify-center gap-1 text-xs xl:text-[11px] 2xl:text-xs` : "left-3 gap-2 text-sm"}`}>
                                <AppIcon name={look.name} className={`shrink-0 stroke-[2.5] ${look.icon} ${days ? "size-3.5" : "size-4"}`} />
                                <span className={days ? `hidden min-w-0 text-center leading-tight ${last > row + 1 ? "xl:inline" : "2xl:inline"}` : ""}>{shown.startsWith("block") ? <span className="line-clamp-2 break-words">{block?.reason || "Bloqueado"}</span> : own && !["on", "pick"].includes(shown) ? `${spokenTime(minute(own.start))} – ${spokenTime(minute(own.end))}` : <><span className="whitespace-nowrap">{spokenTime(begin)} –</span> <span className="whitespace-nowrap">{spokenTime(finish)}</span></>}</span></span>}
                            {!interactive && onBlock && block?.id !== undefined ? <button type="button" aria-label={`Quitar bloqueo. ${cellLabel}`} title="Quitar bloqueo" disabled={disabled}
                                tabIndex={minute(block.start) >= from || row === 0 ? 0 : -1} onClick={() => onBlock(block.id!)}
                                className="relative block min-h-9 w-full hover:bg-neutral-500/15 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600" />
                            : !interactive ? <span title={cellLabel} aria-label={cellLabel} className="relative block min-h-9"><span className="sr-only">{state}</span></span>
                                : <button type="button" data-row={row} data-col={col} aria-label={cellLabel} aria-pressed={onSelect ? chosen : full} aria-disabled={past || undefined} disabled={disabled}
                                    tabIndex={focused.row === row && focused.col === col ? 0 : -1} onFocus={() => setActive({ row, col })}
                                    className={`relative block w-full ${onSelect ? "hover:bg-blocked-500/15" : "hover:bg-brand-600/15"} focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 min-h-11 lg:min-h-7`}
                                    onPointerDown={event => {
                                        resized.current = false;
                                        if (event.pointerType === "touch" || event.button !== 0 || past) return;
                                        // Desde un borde de lo elegido, arrastrar lo alarga o lo acorta.
                                        const top = isPicked(row, col) && !isPicked(row - 1, col), bottom = isPicked(row, col) && !isPicked(row + 1, col);
                                        if (picked && onSelect && !anchor && top !== bottom) {
                                            const other = rows.findIndex(value => top ? value + step >= picked.end : value >= picked.start);
                                            setDrag({ start: { row: other, col }, end: { row, col }, on: true, resize: true });
                                        } else setDrag({ start: { row, col }, end: { row, col }, on: !full });
                                    }}
                                    onPointerEnter={() => { if (drag) setDrag({ ...drag, end: { row, col: onSelect ? drag.start.col : col } }); }}
                                    onClick={event => {
                                        if (onSelect) { if (event.detail === 0 || !resized.current) pick({ row, col }, block?.id); }
                                        else paint({ row, col }, { row, col }, !full);
                                    }}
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
    </section>;
}

export function weeklyColumns(days: Record<string, Hours[]>): ScheduleColumn[] {
    return daysOfWeek.map(([key, label]) => ({ key, label, short: label.slice(0, 3), hours: days[key] ?? [] }));
}
