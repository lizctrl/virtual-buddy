const views = [["day", "Día"], ["week", "Semana"], ["month", "Mes"], ["list", "Lista"]] as const;
export type CalendarViewKey = (typeof views)[number][0];

/** El mismo cambio de vista en agenda, reservas y disponibilidad. El petróleo sólido queda para acciones. */
export default function ViewSwitcher({ label, value, onChange }: { label: string; value: CalendarViewKey; onChange: (view: CalendarViewKey) => void }) {
    return <div aria-label={label} className="grid w-full max-w-full grid-cols-4 rounded-control bg-brand-soft p-1 sm:inline-grid sm:w-auto">
        {views.map(([key, text]) => <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}
            className="min-h-11 rounded-lg px-3 text-sm font-medium text-neutral-700 transition-colors hover:text-brand-strong aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-brand-strong aria-pressed:shadow-sm focus-visible:outline-2 focus-visible:outline-brand-600 sm:min-h-9">{text}</button>)}
    </div>;
}
