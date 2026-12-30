"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

/** Un menú pequeño: se cierra al hacer clic o enfocar fuera, y con Escape, que devuelve el foco a su botón. */
export function useDismiss() {
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        if (!open) return;
        const outside = (event: Event) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
        document.addEventListener("pointerdown", outside);
        document.addEventListener("focusin", outside);
        return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("focusin", outside); };
    }, [open]);
    const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== "Escape" || !open) return;
        event.preventDefault(); event.stopPropagation();
        setOpen(false); trigger.current?.focus();
    };
    return { open, setOpen, root, trigger, onKeyDown };
}
