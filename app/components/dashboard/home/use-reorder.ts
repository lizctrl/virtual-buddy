"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

/**
 * Reordenar con mouse, dedo o teclado. Mientras se arrastra solo se marca el destino; el cambio ocurre al soltar,
 * así nada salta debajo del dedo.
 */
export function useReorder(group: string, onMove: (id: string, target: string | number) => void) {
    const [drag, setDrag] = useState<{ id: string; over: string | null; after: boolean } | null>(null);
    // Un clic no es un arrastre: empieza después de unos píxeles.
    const start = useRef<{ id: string; x: number; y: number } | null>(null);
    const under = (event: PointerEvent) => document.elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>(`[data-sort-group="${group}"]`)?.dataset.sortId ?? null;
    /** Al soltar, la tarjeta queda después de la de destino si viene de más arriba. */
    const comesBefore = (id: string, over: string | null) => {
        const order = [...document.querySelectorAll<HTMLElement>(`[data-sort-group="${group}"]`)].map(item => item.dataset.sortId);
        return over !== null && order.indexOf(id) < order.indexOf(over);
    };
    const stop = () => { start.current = null; setDrag(null); };
    const pointer = (id: string) => ({
        onPointerDown: (event: PointerEvent<HTMLElement>) => {
            if (event.button !== 0) return;
            event.currentTarget.setPointerCapture?.(event.pointerId);
            start.current = { id, x: event.clientX, y: event.clientY };
        },
        onPointerMove: (event: PointerEvent) => {
            const from = start.current;
            if (!from || (!drag && Math.hypot(event.clientX - from.x, event.clientY - from.y) < 5)) return;
            const over = under(event);
            if (!drag || over !== drag.over) setDrag({ id, over, after: comesBefore(id, over) });
        },
        onPointerUp: (event: PointerEvent) => {
            const over = drag && under(event);
            stop();
            if (over && over !== id) onMove(id, over);
        },
        onPointerCancel: stop
    });
    return {
        dragging: drag?.id ?? null, over: drag && drag.over !== drag.id ? drag.over : null, after: drag?.after ?? false,
        item: (id: string) => ({ "data-sort-group": group, "data-sort-id": id }),
        /** La tarjeta completa, solo con mouse: con el dedo se necesita para desplazar la página. */
        surface: (id: string) => {
            const { onPointerDown, ...rest } = pointer(id);
            return { ...rest, onPointerDown: (event: PointerEvent<HTMLElement>) => { if (event.pointerType === "mouse") onPointerDown(event); } };
        },
        handle: (id: string) => ({
            ...pointer(id), style: { touchAction: "none" as const },
            onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
                const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key];
                if (!step) return;
                event.preventDefault();
                const button = event.currentTarget;
                onMove(id, step);
                // Mover el elemento en la página puede quitarle el foco.
                requestAnimationFrame(() => { button.focus({ preventScroll: true }); button.scrollIntoView?.({ block: "nearest" }); });
            }
        })
    };
}
