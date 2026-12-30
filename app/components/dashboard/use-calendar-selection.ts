import { useEffect, useEffectEvent, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from "react";
import { clipRanges, coversRange, mergeRanges, type Range } from "@/app/lib/block-ranges";
import { applyDrag, dayOf, dayRange, isWholeDay, minuteOf, segmentAt, slotMinutes, toggleRange, wallOf, type Drag } from "./block-selection";

export type CellKind = "month" | "week" | "day" | "head" | "slot";
export type Cell = Range & { kind: CellKind };
/** Atributos de cualquier parte del calendario que se puede elegir. */
export const cellProps = (kind: CellKind, { start, end }: Range) => ({ "data-kind": kind, "data-start": start, "data-end": end });

function cellFrom(target: EventTarget | null): Cell | null {
    const element = target instanceof Element ? target.closest<HTMLElement>("[data-start]") : null;
    if (!element || element.matches(":disabled")) return null;
    return { kind: element.dataset.kind as CellKind, start: Number(element.dataset.start), end: Number(element.dataset.end) };
}
const longPress = 400;

/**
 * Clic, doble clic, arrastre, Mayúsculas y pulsación prolongada, iguales en las cuatro vistas.
 * Los eventos se escuchan una sola vez en `surface`; cada celda solo lleva `cellProps`.
 */
export function useCalendarSelection({ surface, draft, saved, limit, disabled, commit, cancelClick, onTouch, onOpen }: {
    surface: RefObject<HTMLElement | null>; draft: Range[]; saved: Range[]; limit: number; disabled: boolean;
    commit: (next: Range[]) => void; cancelClick: (before: Range[]) => void;
    /** Lo último que se tocó; `blocked` si ya estaba bloqueado y no hay nada que elegir. */ onTouch: (cell: Cell, blocked: boolean) => void; onOpen: (cell: Cell) => void;
}) {
    const [drag, setDrag] = useState<(Drag & { kind: CellKind; moved: boolean }) | null>(null);
    const press = useRef<number | undefined>(undefined);
    const dragged = useRef(false);
    const anchor = useRef<Cell | null>(null);
    const before = useRef<Range[] | null>(null);
    const dragging = drag !== null;

    // Los días se eligen enteros, también hoy; las horas, desde la actual.
    const preview = (value: Drag & { kind: CellKind }) => applyDrag(draft, value, value.kind === "slot" ? limit : wallOf(dayOf(limit)));
    const clip = (range: Range) => ({ start: Math.max(range.start, wallOf(dayOf(limit))), end: range.end });

    function begin(cell: Cell, moved: boolean) {
        const segment = cell.kind === "slot" ? segmentAt(draft, cell.start) ?? clipRanges(draft, cell)[0] : undefined;
        const whole = segment && dayRange(dayOf(segment.start));
        const range = segment && whole ? clipRanges(draft, whole).find(item => item.start <= segment.start && item.end >= segment.end) : undefined;
        let op: Drag["op"] = "add";
        if (cell.kind !== "slot") op = coversRange(draft, clip(cell)) ? "remove" : "add";
        else if (range) {
            if (isWholeDay(range)) op = "remove";
            else if (range.end - range.start > slotMinutes) op = cell.start <= range.start ? "start" : cell.end >= range.end ? "end" : "move";
        }
        setDrag({ op, from: cell, to: cell, segment: range, kind: cell.kind, moved });
    }

    const finish = useEffectEvent(() => {
        window.clearTimeout(press.current);
        if (drag?.moved) {
            dragged.current = true;
            anchor.current = { ...drag.to, kind: drag.kind };
            commit(preview(drag));
            onTouch({ ...drag.to, kind: drag.kind }, false);
        }
        setDrag(null);
    });
    useEffect(() => {
        if (!dragging) return;
        const up = () => finish(), cancel = () => setDrag(null);
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", cancel);
        return () => { window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", cancel); };
    }, [dragging]);
    // Con el dedo, después de la pulsación prolongada se elige en vez de desplazar la página.
    const holdPage = useEffectEvent((event: TouchEvent) => { if (drag && event.cancelable) event.preventDefault(); });
    useEffect(() => {
        const area = surface.current, hold = (event: TouchEvent) => holdPage(event);
        area?.addEventListener("touchmove", hold, { passive: false });
        return () => area?.removeEventListener("touchmove", hold);
    }, [surface]);
    useEffect(() => () => window.clearTimeout(press.current), []);

    return {
        shown: drag?.moved ? preview(drag) : draft, dragging: Boolean(drag?.moved),
        cancelDrag: () => { window.clearTimeout(press.current); setDrag(null); },
        /** Abre un día dejando sin efecto el toque que lo eligió: ahí se marcan solo unas horas. */
        openDay: (cell: Cell) => { if (before.current) cancelClick(before.current); before.current = null; onOpen(cell); },
        handlers: {
            onContextMenu(event: MouseEvent) { if (cellFrom(event.target) && window.matchMedia?.("(pointer: coarse)").matches) event.preventDefault(); },
            onPointerDown(event: PointerEvent) {
                dragged.current = false;
                window.clearTimeout(press.current);
                const cell = cellFrom(event.target);
                if (disabled || event.button !== 0 || event.shiftKey || !cell || cell.kind === "week" || cell.kind === "head") return;
                if (event.pointerType !== "touch") begin(cell, false);
                else press.current = window.setTimeout(() => { navigator.vibrate?.(10); begin(cell, true); }, longPress);
            },
            onPointerMove(event: PointerEvent) {
                if (!drag) { if (event.pointerType === "touch" && Math.abs(event.movementX) + Math.abs(event.movementY) > 6) window.clearTimeout(press.current); return; }
                const over = cellFrom(document.elementFromPoint?.(event.clientX, event.clientY) ?? event.target);
                const box = surface.current?.querySelector<HTMLElement>("[data-scroll]")?.getBoundingClientRect();
                // Cerca del borde, las horas siguen avanzando.
                if (box && drag.kind === "slot") {
                    const step = event.clientY > box.bottom - 24 ? 14 : event.clientY < box.top + 64 ? -14 : 0;
                    if (step) surface.current!.querySelector<HTMLElement>("[data-scroll]")!.scrollTop += step;
                }
                if (!over || over.kind !== drag.kind) return;
                let to: Range = over;
                // Cada tramo de horas pertenece a un día; solo mover un bloque lo cambia de día.
                if (drag.kind === "slot" && drag.op !== "move") {
                    const start = wallOf(dayOf(drag.from.start), minuteOf(over.start));
                    to = { start, end: start + slotMinutes };
                }
                if (to.start !== drag.to.start) setDrag({ ...drag, to, moved: true });
            },
            onPointerUp() { window.clearTimeout(press.current); },
            onPointerCancel() { window.clearTimeout(press.current); },
            onClick(event: MouseEvent) {
                const cell = cellFrom(event.target);
                if (!cell || disabled) return;
                // El clic que cierra un arrastre y el segundo de un doble clic no eligen nada.
                if (event.detail !== 0 && dragged.current) { dragged.current = false; return; }
                if (event.detail > 1) return;
                before.current = draft;
                const range = cell.kind === "slot" ? cell : clip(cell);
                const last = anchor.current;
                if (coversRange(saved, range)) { anchor.current = cell; onTouch(cell, true); return; }
                if (event.shiftKey && last?.kind === cell.kind && (cell.kind !== "slot" || dayOf(last.start) === dayOf(cell.start))) {
                    commit(applyDrag(draft, { op: "add", from: clip(last), to: range }, cell.kind === "slot" ? limit : wallOf(dayOf(limit))));
                } else if (cell.kind === "slot") {
                    const segment = clipRanges(draft, dayRange(dayOf(cell.start))).find(item => item.start < cell.end && item.end > cell.start);
                    // Dentro de un día completo se excluye esa media hora; un bloque de horas se quita entero.
                    commit(toggleRange(segment && !isWholeDay(segment) ? mergeRanges([...draft, segment]) : draft, segment && !isWholeDay(segment) ? [] : saved, segment && !isWholeDay(segment) ? segment : range));
                } else commit(toggleRange(draft, saved, range));
                anchor.current = cell;
                onTouch(cell, false);
            },
            onDoubleClick(event: MouseEvent) {
                const cell = cellFrom(event.target);
                if (!cell || disabled || cell.kind === "slot" || cell.kind === "week") return;
                if (before.current) cancelClick(before.current);
                onOpen(cell);
            }
        }
    };
}
