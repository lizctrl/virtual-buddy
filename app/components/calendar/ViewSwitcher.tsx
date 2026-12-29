const views = [["day", "Día"], ["week", "Semana"], ["month", "Mes"], ["list", "Lista"]] as const;
export type CalendarViewKey = (typeof views)[number][0];

/** El mismo cambio de vista en agenda, reservas y disponibilidad. El petróleo sólido queda para acciones. */
export default function ViewSwitcher({ label, value, onChange, list = true }: { label: string; value: CalendarViewKey; onChange: (view: CalendarViewKey) => void; /** False where the list has its own section. */ list?: boolean }) {
    return <SegmentedControl label={label} value={value} onChange={onChange} options={views.filter(([key]) => list || key !== "list")} />;
}

export function SegmentedControl<Key extends string>({ label, value, options, onChange }: { label: string; value: Key; options: readonly (readonly [Key, string])[]; onChange: (value: Key) => void }) {
    return <div aria-label={label} className="grid w-full max-w-full rounded-control bg-brand-soft p-1 sm:inline-grid sm:w-auto" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map(([key, text]) => <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}
            className="min-h-11 rounded-lg px-3 text-sm font-medium text-neutral-700 transition-colors hover:text-brand-strong aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-brand-strong aria-pressed:shadow-sm focus-visible:outline-2 focus-visible:outline-brand-600 sm:min-h-[calc(var(--app-control)-.5rem)]">{text}</button>)}
    </div>;
}
