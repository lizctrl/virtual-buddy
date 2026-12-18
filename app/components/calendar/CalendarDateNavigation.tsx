"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import DatePicker from "./DatePicker";
import { calendarControl } from "./CalendarToolbar";
import { parseDay } from "@/app/lib/calendar";

/** Local navigation only: choosing a draft date never writes or fetches data. */
export default function CalendarDateNavigation({ selected, onSelect }: {
    selected: string; onSelect: (day: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const id = useId();
    function close() {
        setOpen(false);
        requestAnimationFrame(() => trigger.current?.focus());
    }
    return <div className="mb-3 min-w-0">
        <button ref={trigger} type="button" className={calendarControl} aria-expanded={open} aria-controls={id}
            onClick={() => open ? close() : setOpen(true)}>Ir a fecha</button>
        {open && <DateNavigationForm key={selected} id={id} selected={selected} onCancel={close} onSelect={day => {
            setOpen(false);
            onSelect(day);
        }} />}
    </div>;
}

function DateNavigationForm({ id, selected, onSelect, onCancel }: {
    id: string; selected: string; onSelect: (day: string) => void; onCancel: () => void;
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
    return <form ref={root} id={id} aria-label="Elegir fecha del calendario" onSubmit={submit}
        onKeyDown={event => {
            if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onCancel(); }
        }} className="mt-2 max-w-md space-y-3 rounded-xl border border-brand-100 bg-white p-3 text-neutral-900">
        <p className="text-sm text-neutral-600">Elige una fecha o escríbela manualmente. Se conservarán la vista y los filtros actuales.</p>
        <DatePicker label="Fecha de destino" name="calendarDate" value={draft} onChange={setDraft} required />
        <div className="flex flex-wrap gap-2">
            <button className={`${calendarControl} border-brand-200 text-brand-800`} disabled={!parseDay(draft)}>Ver fecha</button>
            <button type="button" className={calendarControl} onClick={onCancel}>Cancelar</button>
        </div>
    </form>;
}
