import { msg, t } from "@/app/lib/i18n";
const views = [["day", msg("Día")], ["week", msg("Semana")], ["month", msg("Mes")], ["list", msg("Lista")]] as const;
export type CalendarViewKey = (typeof views)[number][0];

/** El mismo cambio de vista en agenda, reservas y disponibilidad. El elegido va en menta; el petróleo sólido queda para acciones. */
export default function ViewSwitcher({ label, value, onChange, list = true }: { label: string; value: CalendarViewKey; onChange: (view: CalendarViewKey) => void; /** False where the list has its own section. */ list?: boolean }) {
    return <SegmentedControl label={label} value={value} onChange={onChange} options={views.filter(([key]) => list || key !== "list").map(([key, text]) => [key, t(text)] as const)} />;
}

export function SegmentedControl<Key extends string>({ label, value, options, onChange }: { label: string; value: Key; options: readonly (readonly [Key, string])[]; onChange: (value: Key) => void }) {
    return <div aria-label={label} className="grid w-full max-w-full rounded-control border border-line bg-surface p-[3px] sm:inline-grid sm:w-auto" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map(([key, text]) => <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}
            className="min-h-11 rounded-md px-3 text-sm font-medium text-muted not-aria-pressed:hover:bg-neutral-100 not-aria-pressed:hover:text-ink aria-pressed:bg-brand-soft aria-pressed:font-semibold aria-pressed:text-brand-strong focus-visible:outline-2 focus-visible:outline-brand-600 sm:pointer-fine:min-h-[calc(var(--app-control)-.5rem)]">{text}</button>)}
    </div>;
}
