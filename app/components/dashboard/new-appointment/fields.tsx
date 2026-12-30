import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";

export const fieldLabel = "mb-1.5 block text-sm font-medium text-ink";
const box = "flex min-h-(--app-control) w-full min-w-0 items-center gap-2.5 rounded-control border px-3 py-2 text-left text-sm";
/** El lector de pantalla recibe la obligatoriedad del propio campo o del texto que dice qué falta. */
export const RequiredMark = () => <span aria-hidden="true" className="text-danger"> *</span>;

export function FieldLabel({ htmlFor, required = false, children }: { htmlFor: string; required?: boolean; children: ReactNode }) {
    return <label htmlFor={htmlFor} className={fieldLabel}>{children}{required && <RequiredMark />}</label>;
}

/** Un campo que abre su selector debajo de la fila, sin mover los demás. */
export function PickerField({ id, label, icon, value, placeholder, open, disabled = false, controls, describedBy, onClick }: {
    id: string; label: string; icon: AppIconName; value?: ReactNode; placeholder: string; open: boolean; disabled?: boolean; controls: string; describedBy?: string; onClick: () => void;
}) {
    return <div className="min-w-0"><span id={`${id}-label`} className={fieldLabel}>{label}<RequiredMark /></span>
        <button id={id} type="button" disabled={disabled} aria-labelledby={`${id}-label ${id}-value`} aria-expanded={open} aria-controls={open ? controls : undefined} aria-describedby={describedBy} onClick={onClick}
            className={`${box} bg-surface focus-visible:outline-2 focus-visible:outline-brand disabled:bg-neutral-50 ${open ? "border-brand" : "border-field hover:border-neutral-500 disabled:border-line"}`}>
            <AppIcon name={icon} className="size-[1.125rem] shrink-0 text-muted" /><span id={`${id}-value`} className={`min-w-0 flex-1 truncate ${value && !disabled ? "text-ink" : "text-muted"}`}>{value || placeholder}</span>
            <ChevronDown aria-hidden="true" className={`size-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} /></button></div>;
}

/** Un dato que se calcula: se ve alineado con los campos, pero no parece editable. */
export function ReadOnlyField({ id, label, icon, children }: { id: string; label: string; icon: AppIconName; children: ReactNode }) {
    return <div className="min-w-0"><span id={id} className={fieldLabel}>{label}</span>
        <p role="status" aria-labelledby={id} className={`${box} border-line bg-neutral-50 text-ink`}><AppIcon name={icon} className="size-[1.125rem] shrink-0 text-muted" />{children}</p></div>;
}
