"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { hourLabels } from "@/app/components/dashboard/agenda-events";

const hourHeight = 84;
const railWidth = 48;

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
        className="max-h-[36rem] overflow-auto rounded-xl border border-brand-200 bg-white focus-visible:outline-2 focus-visible:outline-brand-600">
        <div className="relative flex min-w-[59rem]">
            <div aria-hidden="true" className="sticky left-0 z-30 w-12 shrink-0 border-r border-neutral-200 bg-white">
                <div className="sticky top-0 z-10 flex h-14 items-center justify-center border-b border-neutral-200 bg-white text-[11px] font-medium text-neutral-600">Hora CR</div>
                {Array.from({ length: 24 }, (_, hour) => <div key={hour} className="border-t border-neutral-100 pr-1 pt-1 text-right text-[11px] tracking-tight font-medium whitespace-nowrap text-neutral-500" style={{ height: hourHeight }}>
                    {hourLabels[hour]}
                </div>)}
            </div>
            <div className="grid min-w-[56rem] flex-1 grid-cols-7">{children}</div>
        </div>
    </div>;
}
