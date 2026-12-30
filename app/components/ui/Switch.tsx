/** Interruptor accesible: el nombre visible va en `label` y el área táctil ocupa 44 px. */
export default function Switch({ label, checked, disabled = false, onChange }: { label: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void }) {
    return <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
        className="group grid min-h-11 min-w-11 shrink-0 lg:pointer-fine:min-h-10 place-items-center rounded-control focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50">
        <span aria-hidden="true" className="flex h-5.5 w-9 items-center rounded-full border border-field bg-neutral-100 p-0.5 transition-colors duration-150 group-aria-checked:border-brand group-aria-checked:bg-brand">
            <span className="size-4 rounded-full bg-field transition-transform duration-150 group-aria-checked:translate-x-3.5 group-aria-checked:bg-surface" />
        </span>
    </button>;
}
