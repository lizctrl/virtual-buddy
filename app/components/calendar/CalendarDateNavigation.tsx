"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type Ref } from "react";
import DatePicker from "./DatePicker";
import { calendarControl } from "./CalendarToolbar";
import { parseDay } from "@/app/lib/calendar";

/** The period name opens the date picker. */
export function CalendarDateTrigger({ label, open, onToggle, ref }: { label: string; open: boolean; onToggle: () => void; ref: Ref<HTMLButtonElement> }) {
    return <button ref={ref} type="button" aria-expanded={open} onClick={onToggle}
        className="-mx-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-left hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-700">
        <span className="inline-block first-letter:uppercase">{label}</span><span className="sr-only">, ir a otra fecha</span>
        <ChevronDown aria-hidden="true" className={`size-4 shrink-0 text-brand-700 transition-transform ${open ? "rotate-180" : ""}`} />
    </button>;
}

/** Local navigation only: choosing a draft date never writes or fetches data. */
export default function CalendarDateNavigation({ selected, onSelect, onCancel }: {
    selected: string; onSelect: (day: string) => void; onCancel: () => void;
}) {
    const [draft, setDraft] = useState(selected);
    const root = useRef<HTMLFormElement>(null);
    useEffect(() => {
        root.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"][data-calendar-day]')?.focus();
    }, []);
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (parseDay(draft)) onSelect(draft);
    }
    return <form ref={root} aria-label="Elegir fecha del calendario" onSubmit={submit}
        onKeyDown={event => {
            if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onCancel(); }
        }} className="mb-3 max-w-md space-y-3 rounded-xl border border-brand-100 bg-white p-3 text-neutral-900">
        <p className="text-sm text-neutral-600">Elige una fecha o escríbela manualmente. Se conservarán la vista y los filtros actuales.</p>
        <DatePicker label="Fecha de destino" name="calendarDate" value={draft} onChange={setDraft} required />
        <div className="flex flex-wrap gap-2">
            <button className={`${calendarControl} border-brand-200 text-brand-800`} disabled={!parseDay(draft)}>Ver fecha</button>
            <button type="button" className={calendarControl} onClick={onCancel}>Cancelar</button>
        </div>
    </form>;
}
