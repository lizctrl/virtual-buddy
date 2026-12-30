"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { t } from "@/app/lib/i18n";
import { hourLabels } from "@/app/components/dashboard/agenda-events";

const hourHeight = 84;
const railWidth = 56;

/** Reveal only the selected column; never scroll the page, time axis or keyboard focus. */
export function revealWeekDay(viewport: HTMLElement, selected: string) {
    const column = [...viewport.querySelectorAll<HTMLElement>("[data-week-day]")].find(item => item.dataset.weekDay === selected);
    if (!column) return;
    const bounds = viewport.getBoundingClientRect();
    const day = column.getBoundingClientRect();
    const left = bounds.left + viewport.clientLeft + railWidth;
    const right = bounds.left + viewport.clientLeft + viewport.clientWidth;
    if (day.left < left) viewport.scrollLeft = Math.max(0, viewport.scrollLeft + day.left - left);
    else if (day.right > right) viewport.scrollLeft += day.right - right;
}

/** Shared scroll geometry for owner, personal and public booking week views. */
export default function WeekViewport({ label, selected, start, children }: {
    label: string; selected: string; start: string; children: ReactNode;
}) {
    const scroll = useRef<HTMLDivElement>(null);
    useEffect(() => { if (scroll.current) scroll.current.scrollTop = 8 * hourHeight; }, [start]);
    useEffect(() => {
        const viewport = scroll.current;
        if (!viewport) return;
        const reveal = () => revealWeekDay(viewport, selected);
        reveal();
        const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(reveal) : null;
        observer?.observe(viewport);
        return () => observer?.disconnect();
    }, [selected, start]);

    return <div ref={scroll} role="region" tabIndex={0} aria-label={label}
        className="max-h-(--week-height,36rem) overflow-auto rounded-xl border border-line bg-surface focus-visible:outline-2 focus-visible:outline-brand-600">
        <div className="relative flex min-w-[59.5rem]">
            <div aria-hidden="true" className="sticky left-0 z-30 w-14 shrink-0 border-r border-line bg-surface">
                <div className="sticky top-0 z-10 flex h-14 items-center justify-center border-b border-line bg-surface text-xs font-medium text-neutral-600">{t("Hora CR")}</div>
                {Array.from({ length: 24 }, (_, hour) => <div key={hour} className="border-t border-line pr-1.5 pt-1 text-right text-xs tracking-tight tabular-nums font-medium whitespace-nowrap text-muted" style={{ height: hourHeight }}>
                    {hourLabels()[hour]}
                </div>)}
            </div>
            <div className="grid min-w-[56rem] flex-1 grid-cols-7">{children}</div>
        </div>
    </div>;
}
