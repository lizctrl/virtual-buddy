"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useEffectEvent, useRef, type Ref, type RefObject } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import { t } from "@/app/lib/i18n";
import DatePicker from "./DatePicker";

/** The period name opens the date picker. */
export function CalendarDateTrigger({ label, icon = false, open, onToggle, ref }: { label: string; icon?: boolean; open: boolean; onToggle: () => void; ref: Ref<HTMLButtonElement> }) {
    return <button ref={ref} type="button" aria-expanded={open} onClick={onToggle}
        className={`${icon ? "" : "-mx-2"} inline-flex min-h-(--app-control) items-center gap-1.5 rounded-lg px-2 text-left hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-700`}>
        {icon && <AppIcon name="calendar" className="size-[18px] shrink-0 text-brand-700 max-sm:hidden" />}<span className="inline-block first-letter:uppercase">{label}</span><span className="sr-only">{t(", ir a otra fecha")}</span>
        <ChevronDown aria-hidden="true" className={`size-4 shrink-0 text-brand-700 transition-transform ${open ? "rotate-180" : ""}`} />
    </button>;
}

/** Local navigation only: floats over the calendar and picking a day goes there at once. */
export default function CalendarDateNavigation({ selected, trigger, onSelect, onCancel }: {
    selected: string; trigger: RefObject<HTMLButtonElement | null>; onSelect: (day: string) => void; onCancel: (restoreFocus: boolean) => void;
}) {
    const root = useRef<HTMLDivElement>(null);
    const cancel = useEffectEvent(onCancel);
    useEffect(() => {
        root.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"][data-calendar-day]')?.focus();
        function outside(event: PointerEvent) {
            const target = event.target as Node;
            // The trigger closes it by itself.
            if (!root.current?.contains(target) && !trigger.current?.contains(target)) cancel(false);
        }
        document.addEventListener("pointerdown", outside);
        return () => document.removeEventListener("pointerdown", outside);
    }, [trigger]);
    return <div className="relative"><div ref={root} role="group" aria-label={t("Elegir fecha del calendario")}
        onKeyDown={event => {
            if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onCancel(true); }
        }} className="absolute -top-2 left-0 z-30 w-80 max-w-full rounded-card border border-line bg-raised px-3 pb-3 shadow-popover">
        <DatePicker bare label={t("Ir a otra fecha")} value={selected} onChange={onSelect} />
    </div></div>;
}
