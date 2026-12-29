import type { CSSProperties } from "react";

/** Orden dentro de una serie: escalona su entrada. */
export const step = (index: number) => ({ "--i": index }) as CSSProperties;
/** La persona pidió menos movimiento, o no se puede saber. */
export const calm = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
