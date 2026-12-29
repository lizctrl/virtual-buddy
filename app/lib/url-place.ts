"use client";

import { useState, useSyncExternalStore } from "react";
import { parseDay } from "./calendar";

/* El lugar donde está la persona (sección, vista, día) vive en la dirección, para que refrescar no la mueva.
   Se reemplaza la entrada del historial en vez de añadir otra: «Atrás» sigue saliendo de la página, sin pasar
   por encima de los avisos de borradores. Aquí nunca van datos privados ni permisos. */

type Options<T extends string> = Record<T, string> | "day";

const subscribe = () => () => {};

/** Un valor vacío retira el parámetro. */
export function writePlace(values: Record<string, string | null>) {
    const url = new URL(window.location.href);
    for (const [name, value] of Object.entries(values)) {
        if (value) url.searchParams.set(name, value);
        else url.searchParams.delete(name);
    }
    if (url.href !== window.location.href) window.history.replaceState(null, "", url);
}

function read<T extends string>(name: string, options: Options<T>): T | null {
    const value = new URLSearchParams(window.location.search).get(name);
    if (!value) return null;
    if (options === "day") return /^\d{4}-\d{2}-\d{2}$/.test(value) && parseDay(value) ? value as T : null;
    return (Object.keys(options) as T[]).find(key => options[key] === value) ?? null;
}

/**
 * Como `useState`, pero recuerda la elección en la dirección. Un valor desconocido se ignora y `fallback` no se escribe.
 * `options` traduce cada valor a su nombre en la dirección, o es "day" para una fecha. Con `name` nulo no usa la dirección.
 */
export function useUrlPlace<T extends string>(name: string | null, options: Options<T>, fallback: T): [T, (value: T) => void] {
    const [chosen, setChosen] = useState<T | null>(null);
    // El servidor no conoce la dirección completa: la primera pintura usa `fallback` y enseguida se corrige.
    const saved = useSyncExternalStore(subscribe, () => name ? read(name, options) : null, () => null);
    return [chosen ?? saved ?? fallback, value => {
        setChosen(value);
        if (name) writePlace({ [name]: value === fallback ? null : options === "day" ? value : options[value] });
    }];
}
