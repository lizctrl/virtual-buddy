"use client";

import type { ReactNode, KeyboardEvent } from "react";

/** Shared geometry and keyboard movement. Consumers retain their authorized data. */
export default function MonthGrid({ children, className = "", label = "Calendario mensual" }: {
    children: ReactNode; className?: string; label?: string;
}) {
    function navigate(event: KeyboardEvent<HTMLDivElement>) {
        const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-calendar-day]");
        if (!button) return;
        const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button[data-calendar-day]")];
        const index = buttons.indexOf(button);
        let target = index;
        if (event.key === "ArrowRight") target++;
        else if (event.key === "ArrowLeft") target--;
        else if (event.key === "ArrowDown") target += 7;
        else if (event.key === "ArrowUp") target -= 7;
        else if (event.key === "Home") target -= index % 7;
        else if (event.key === "End") target += 6 - index % 7;
        else return;
        event.preventDefault();
        // Disabled dates remain unavailable; arrow navigation never selects a date.
        const step = target >= index ? 1 : -1;
        while (target >= 0 && target < buttons.length && buttons[target].disabled) target += step;
        buttons[target]?.focus();
    }
    return <div role="group" aria-label={label} className="min-w-0 text-slate-900">
        <div className="grid grid-cols-7 py-2 text-center text-[10px] font-semibold text-slate-600 sm:text-xs" aria-hidden="true">
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map(day => <span key={day}>{day}</span>)}
        </div>
        <div onKeyDown={navigate} className={`grid grid-cols-7 ${className}`}>{children}</div>
    </div>;
}
