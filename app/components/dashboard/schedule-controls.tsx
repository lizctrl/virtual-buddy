import TimePicker from "@/app/components/calendar/TimePicker";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { trapDialogFocus } from "@/app/components/ui/dialog-keyboard";
import { apiPost, apiPut } from "@/app/lib/api/client";
import type { Hours, Venue } from "@/app/lib/flexible-schedule";
import { alertButton, alertSecondary } from "./panel-styles";
import { venueDraftError, type VenueDraft } from "./venue-form";

export const field = "min-h-10 w-full min-w-0 max-w-full rounded-lg border border-neutral-500 bg-white px-3 py-2 text-sm text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600";
export const card = "min-w-0 rounded-card border border-line bg-white p-4 shadow-card sm:p-5";
export const action = "rounded px-1.5 py-1 text-sm font-semibold text-brand-800 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600 disabled:opacity-50";
export const daysOfWeek = [
    ["Monday", "Lunes"], ["Tuesday", "Martes"], ["Wednesday", "Miércoles"], ["Thursday", "Jueves"],
    ["Friday", "Viernes"], ["Saturday", "Sábado"], ["Sunday", "Domingo"]
];
export const firstHours = [{ start: "09:00", end: "17:00" }];

/** Horas de inicio exactas: la de un evento grupal o las de una configuración anterior. */
export function HoursFields({ hours, onChange, label, limit, invalid, describedBy }: {
    hours: Hours[]; onChange: (hours: Hours[]) => void; label: string; limit?: number; invalid?: boolean; describedBy?: string;
}) {
    return (
        <fieldset className="min-w-0 space-y-2" aria-describedby={describedBy}>
            <legend className={limit === 1 ? "sr-only" : "mb-1 text-sm font-semibold"}>{label}</legend>
            {hours.map((hour, index) => <div key={index} className="flex flex-wrap items-end gap-2">
                <TimePicker label={`Hora de inicio${hours.length > 1 ? ` ${index + 1}` : ""}`} value={hour.start} invalid={invalid} describedBy={describedBy}
                    onChange={start => onChange(hours.map((item, i) => i === index ? { ...item, start } : item))} />
                {hours.length > 1 && <button type="button" className={action} aria-label={`Quitar hora ${index + 1}`}
                    onClick={() => onChange(hours.filter((_, i) => i !== index))}>Quitar</button>}
            </div>)}
            {(limit === undefined || hours.length < limit) && <button type="button" className={`${action} min-h-11`}
                onClick={() => onChange([...hours, { start: "" }])}>+ Agregar otra hora</button>}
        </fieldset>
    );
}

/** Alta y edición de un lugar, en una ventana: la pantalla de atrás no se mueve. */
export function VenueEditor({ endpoint, initial, onSave, onClose }: {
    endpoint: string; initial?: Venue; onSave: (venue: Venue) => void; onClose: () => void;
}) {
    const [name, setName] = useState(initial?.name ?? "");
    const [address, setAddress] = useState(initial?.address ?? "");
    const [information, setInformation] = useState(initial?.information ?? "");
    const [active, setActive] = useState(initial?.state ?? true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<{ message: string; field?: keyof VenueDraft } | null>(null);
    const errorId = useId();
    const helpId = useId();
    const titleId = useId();
    const dialog = useRef<HTMLDialogElement>(null);
    const errorRef = useRef<HTMLParagraphElement>(null);
    const nameRef = useRef<HTMLInputElement>(null);
    const submitting = useRef(false);
    // Se cierra antes de retirarse del documento, para que el navegador devuelva el foco.
    useLayoutEffect(() => {
        const panel = dialog.current;
        panel?.showModal();
        nameRef.current?.focus();
        return () => panel?.close();
    }, []);
    const untouched = name === (initial?.name ?? "") && address === (initial?.address ?? "") && information === (initial?.information ?? "") && active === (initial?.state ?? true);
    function close() { if (!submitting.current) onClose(); }
    function reportError(problem: NonNullable<typeof error>) {
        setError(problem);
        requestAnimationFrame(() => errorRef.current?.focus());
    }
    async function save() {
        if (submitting.current) return;
        const validation = venueDraftError({ name, address, information });
        if (validation) { reportError(validation); return; }
        submitting.current = true;
        setBusy(true);
        setError(null);
        try {
            const body = { name: name.trim(), address: address.trim(), information: information.trim(), state: active, id: initial?.id };
            const result = await (initial ? apiPut : apiPost)<{ venue: Venue }>(endpoint, body);
            if (result.ok) onSave(result.data.venue);
            else reportError({ message: result.message });
        } finally {
            submitting.current = false;
            setBusy(false);
        }
    }
    return (
        <dialog ref={dialog} aria-labelledby={titleId} aria-describedby={helpId} aria-busy={busy}
            className="detail-in fixed inset-0 m-auto h-fit max-h-[calc(100dvh-24px)] w-[calc(100%-24px)] max-w-md overflow-y-auto rounded-card border-0 bg-white p-6 text-left text-ink shadow-[0_24px_64px_rgb(16_40_45/0.35)] backdrop:bg-brand-900/60"
            onCancel={event => { event.preventDefault(); event.stopPropagation(); close(); }}
            // Tocar afuera cierra solo si no hay nada escrito que se pueda perder.
            onClick={event => { if (event.target === event.currentTarget && untouched) close(); }}
            onKeyDown={event => {
                trapDialogFocus(event);
                // This editor may live inside a weekly/dated form. Enter must not submit that parent.
                if (event.key === "Enter" && !event.nativeEvent.isComposing && event.target instanceof HTMLInputElement) {
                    event.preventDefault();
                    event.stopPropagation();
                    void save();
                }
            }}>
            <h3 id={titleId} className="text-xl font-bold">{initial ? "Editar lugar" : "Nuevo lugar"}</h3>
            <p id={helpId} className="mt-1 text-sm text-neutral-600">Tus clientes pueden ver estos datos. No pongas contraseñas ni enlaces privados.</p>
            <fieldset disabled={busy} className="mt-4 min-w-0 space-y-4">
            <label className="block text-sm font-semibold">Nombre<input ref={nameRef} className={`${field} mt-1.5`} maxLength={100} value={name}
                aria-invalid={error?.field === "name" || undefined} aria-describedby={error?.field === "name" ? errorId : undefined}
                onChange={event => setName(event.target.value)} /></label>
            <label className="block text-sm font-semibold">Dirección <span className="font-normal text-neutral-600">(opcional)</span>
                <input className={`${field} mt-1.5`} maxLength={500} value={address}
                    aria-invalid={error?.field === "address" || undefined} aria-describedby={error?.field === "address" ? errorId : undefined}
                    onChange={event => setAddress(event.target.value)} />
            </label>
            <label className="block text-sm font-semibold">Información adicional <span className="font-normal text-neutral-600">(opcional)</span>
                <textarea className={`${field} mt-1.5`} rows={2} maxLength={500} value={information}
                    aria-invalid={error?.field === "information" || undefined} aria-describedby={error?.field === "information" ? errorId : undefined}
                    onChange={event => setInformation(event.target.value)} />
            </label>
            {initial && <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" checked={active} onChange={event => setActive(event.target.checked)} /> Lugar activo
            </label>}
            {error && <p ref={errorRef} id={errorId} tabIndex={-1} role="alert" className="rounded-lg bg-danger-50 p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{error.message}</p>}
            <div className="flex flex-wrap gap-3 pt-1">
                <button type="button" className={alertSecondary} onClick={close}>Cancelar</button>
                <button type="button" className={`${alertButton} bg-brand hover:bg-brand-strong focus-visible:outline-brand-700`} onClick={() => void save()}>{busy ? "Guardando…" : "Guardar lugar"}</button>
            </div>
            </fieldset>
        </dialog>
    );
}

export function VenuePicker({ endpoint, venues, value, onChange, onAdd }: {
    endpoint: string; venues: Venue[]; value: number; onChange: (id: number) => void; onAdd: (venue: Venue) => void;
}) {
    const [adding, setAdding] = useState(false);
    const addButton = useRef<HTMLButtonElement>(null);
    const select = useRef<HTMLSelectElement>(null);
    return (
        <div className="relative min-w-0">
            <label className="block min-w-0 text-sm font-semibold">Lugar de atención
                <select ref={select} required className={`${field} mt-1.5`} value={value || ""} onChange={event => onChange(Number(event.target.value))}>
                    <option value="">Selecciona un lugar</option>
                    {venues.filter(venue => venue.state || venue.id === value).map(venue =>
                        <option key={venue.id} value={venue.id} disabled={!venue.state}>{venue.name}{!venue.state ? " (inactivo)" : ""}</option>)}
                </select>
            </label>
            <button ref={addButton} type="button" className={`${action} absolute -top-1.5 right-0`} onClick={() => setAdding(true)}>+ Agregar lugar</button>
            {adding && <VenueEditor endpoint={endpoint} onClose={() => {
                setAdding(false);
                requestAnimationFrame(() => addButton.current?.focus());
            }} onSave={venue => {
                onAdd(venue); onChange(venue.id); setAdding(false);
                requestAnimationFrame(() => select.current?.focus());
            }} />}
        </div>
    );
}
