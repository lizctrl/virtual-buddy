import type { ReactNode } from "react";

export const calendarControl = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-indigo-200 bg-white px-3 text-sm font-semibold text-indigo-900 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-40";

export default function CalendarToolbar({ label, unit = "mes", onMove, onToday, children }: {
    label: string; unit?: string; onMove: (offset: number) => void; onToday: () => void; children?: ReactNode;
}) {
    return <div className="flex flex-wrap items-center justify-between gap-2 p-2 text-slate-900">
        <p aria-live="polite" className="font-bold first-letter:uppercase">{label}</p>
        {children}
        <div className="flex gap-1">
            <button type="button" className={calendarControl} aria-label={`${unit} anterior`} onClick={() => onMove(-1)}>‹</button>
            <button type="button" className={calendarControl} onClick={onToday}>Hoy</button>
            <button type="button" className={calendarControl} aria-label={`${unit} siguiente`} onClick={() => onMove(1)}>›</button>
        </div>
    </div>;
}
