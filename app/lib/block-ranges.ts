/** Un tramo [start, end) en una misma escala: instantes en el servidor, minutos de reloj en el calendario. */
export interface Range { start: number; end: number }

/** Ordena, quita los vacíos y une los que se tocan o se cruzan. */
export function mergeRanges(ranges: readonly Range[]): Range[] {
    const merged: Range[] = [];
    for (const range of [...ranges].filter(item => item.end > item.start).sort((a, b) => a.start - b.start)) {
        const last = merged.at(-1);
        if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
        else merged.push({ ...range });
    }
    return merged;
}

/** Lo que queda de `ranges` al quitarle `removed`. */
export function subtractRanges(ranges: readonly Range[], removed: readonly Range[]): Range[] {
    let left = mergeRanges(ranges);
    for (const cut of removed) {
        left = left.flatMap(range => cut.end <= range.start || cut.start >= range.end ? [range]
            : [{ start: range.start, end: cut.start }, { start: cut.end, end: range.end }].filter(item => item.end > item.start));
    }
    return left;
}

export const clipRanges = (ranges: readonly Range[], { start, end }: Range) => ranges
    .map(range => ({ start: Math.max(start, range.start), end: Math.min(end, range.end) })).filter(range => range.end > range.start);
/** `ranges` ya unidos con `mergeRanges`. */
export const coversRange = (ranges: readonly Range[], { start, end }: Range) => end > start && ranges.some(range => range.start <= start && range.end >= end);
export const totalLength = (ranges: readonly Range[]) => mergeRanges(ranges).reduce((total, range) => total + range.end - range.start, 0);
