import type { ReactNode } from "react";

export const calendarControl = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:border-indigo-200 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-40";

export default function CalendarToolbar({ label, unit = "mes", onMove, onToday, children }: {
    label: string; unit?: string; onMove: (offset: number) => void; onToday: () => void; children?: ReactNode;
}) {
    return <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-1 py-4 text-slate-900 sm:px-2">
        <p aria-live="polite" className="min-w-0 text-lg font-semibold tracking-tight first-letter:uppercase sm:text-xl">{label}</p>
        {children}
        <div className="flex gap-1">
            <button type="button" className={calendarControl} aria-label={`${unit} anterior`} onClick={() => onMove(-1)}>‹</button>
            <button type="button" className={calendarControl} onClick={onToday}>Hoy</button>
            <button type="button" className={calendarControl} aria-label={`${unit} siguiente`} onClick={() => onMove(1)}>›</button>
        </div>
    </div>;
}
