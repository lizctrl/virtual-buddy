import { useState } from "react";
import type { Range } from "@/app/lib/block-ranges";

type History = { past: Range[][]; draft: Range[]; future: Range[][] };
const empty: History = { past: [], draft: [], future: [] };
const same = (a: Range[], b: Range[]) => a.length === b.length && a.every((range, index) => range.start === b[index].start && range.end === b[index].end);

/** La selección sin guardar, con deshacer y rehacer. */
export function useBlockDraft() {
    const [history, setHistory] = useState(empty);
    return {
        draft: history.draft, canUndo: history.past.length > 0, canRedo: history.future.length > 0,
        commit: (next: Range[]) => setHistory(now => same(now.draft, next) ? now : { past: [...now.past.slice(-99), now.draft], draft: next, future: [] }),
        /** Un doble clic abre: la selección vuelve a ser exactamente la de antes del primer clic. */
        cancelClick: (before: Range[]) => setHistory(now => now.past.at(-1) === before ? { past: now.past.slice(0, -1), draft: before, future: [] } : now),
        undo: () => setHistory(now => now.past.length ? { past: now.past.slice(0, -1), draft: now.past.at(-1)!, future: [now.draft, ...now.future] } : now),
        redo: () => setHistory(now => now.future.length ? { past: [...now.past, now.draft], draft: now.future[0], future: now.future.slice(1) } : now),
        reset: () => setHistory(empty)
    };
}
