"use client";

import { useRef, useState, type PointerEvent } from "react";
import { clockTime, type Block } from "@/app/components/dashboard/agenda-events";
import { t } from "@/app/lib/i18n";
import { calendarInstant } from "@/app/lib/calendar";

const stepMinutes = 30;
export type CreateAt = (day: string, start: number, end?: number) => void;

/** Tocar una hora vacía de la agenda, o arrastrar un período con el ratón, empieza una cita. Va debajo de las citas, así que
 *  nunca las mueve ni las cambia. Con teclado se usa el botón «Nueva cita». */
export default function CreateLayer({ day, minuteHeight, blocks, onCreate }: { day: string; minuteHeight: number; blocks: Block[]; onCreate: CreateAt }) {
    const [range, setRange] = useState<{ from: number; to: number } | null>(null);
    const drag = useRef<{ from: number; y: number; mouse: boolean } | null>(null);
    const midnight = +calendarInstant(day, "00:00");
    const free = (minute: number) => {
        const from = midnight + minute * 60_000, to = from + stepMinutes * 60_000;
        return to > Date.now() && !blocks.some(block => +new Date(block.startsAt) < to && +new Date(block.endsAt) > from);
    };
    const minuteAt = (event: PointerEvent<HTMLElement>) =>
        Math.max(0, Math.min(1440 - stepMinutes, Math.floor((event.clientY - event.currentTarget.getBoundingClientRect().top) / minuteHeight / stepMinutes) * stepMinutes));
    const show = (from: number, to: number) => setRange(current => current?.from === from && current.to === to ? current : { from, to });

    function move(event: PointerEvent<HTMLElement>) {
        if (event.pointerType !== "mouse") return;
        const at = minuteAt(event), start = drag.current;
        if (!start) return free(at) ? show(at, at + stepMinutes) : setRange(null);
        // El período se detiene antes de un bloqueo.
        const down = at >= start.from;
        let edge = start.from;
        while (edge !== at && free(edge + (down ? stepMinutes : -stepMinutes))) edge += down ? stepMinutes : -stepMinutes;
        show(Math.min(start.from, edge), Math.max(start.from, edge) + stepMinutes);
    }
    function release(event: PointerEvent<HTMLElement>) {
        const start = drag.current;
        drag.current = null;
        if (!start || !range) return;
        const moved = Math.abs(event.clientY - start.y) > 6 && range.to - range.from > stepMinutes;
        setRange(null);
        if (moved) onCreate(day, range.from, range.to);
        else onCreate(day, start.from);
    }
    const text = (minute: number) => clockTime.format(midnight + minute * 60_000);

    return <div aria-hidden="true" data-create-layer className="pointer-events-auto absolute inset-0 touch-pan-y select-none"
        onPointerDown={event => {
            const from = minuteAt(event);
            if (event.pointerType !== "mouse" || event.button !== 0 || !free(from)) return;
            drag.current = { from, y: event.clientY, mouse: true };
            event.currentTarget.setPointerCapture?.(event.pointerId);
            show(from, from + stepMinutes);
        }}
        onPointerMove={move} onPointerUp={release} onPointerCancel={() => { drag.current = null; setRange(null); }} onPointerLeave={() => { if (!drag.current) setRange(null); }}
        // El dedo no arrastra, para poder deslizar la agenda: un toque basta.
        onClick={event => {
            if ((event.nativeEvent as unknown as { pointerType?: string }).pointerType === "mouse") return;
            const at = minuteAt(event as unknown as PointerEvent<HTMLElement>);
            if (free(at)) onCreate(day, at);
        }}>
        {range && <div className="pointer-events-none absolute right-0.5 left-0.5 overflow-hidden rounded-md border border-dashed border-brand bg-brand-100/80 px-2 py-1 text-xs font-semibold text-brand-900"
            style={{ top: range.from * minuteHeight, height: (range.to - range.from) * minuteHeight }}>
            <span className="block truncate">{t("Nueva cita")}</span><span className="block truncate font-normal tabular-nums">{text(range.from)}{range.to - range.from > stepMinutes && ` – ${text(range.to)}`}</span></div>}
    </div>;
}
