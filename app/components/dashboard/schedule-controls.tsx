import TimePicker, { hourNames } from "@/app/components/calendar/TimePicker";
import { useEffect, useId, useRef, useState } from "react";
import { apiPost, apiPut } from "@/app/lib/api/client";
import type { Hours, Venue } from "@/app/lib/flexible-schedule";
import { panelSecondary } from "./panel-styles";
import { venueDraftError, type VenueDraft } from "./venue-form";

export const field = "min-h-10 w-full min-w-0 max-w-full rounded-lg border border-neutral-500 bg-white px-3 py-2 text-sm text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600";
export const card = "min-w-0 rounded-card border border-line bg-white p-4 shadow-card sm:p-5";
export const action = "rounded px-1.5 py-1 text-sm font-semibold text-brand-800 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600 disabled:opacity-50";
export const daysOfWeek = [
    ["Monday", "Lunes"], ["Tuesday", "Martes"], ["Wednesday", "Miércoles"], ["Thursday", "Jueves"],
    ["Friday", "Viernes"], ["Saturday", "Sábado"], ["Sunday", "Domingo"]
];
export const firstHours = [{ start: "09:00", end: "17:00" }];

const toMinutes = (time = "") => /^\d{2}:\d{2}$/.test(time) ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) : NaN;
const toTime = (value: number) => `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
const spoken = (time: string) => time === "24:00" ? "medianoche" : hourNames[Number(time.slice(0, 2))].replace(" ", time.endsWith(":00") ? " " : `:${time.slice(3)} `);

/** Abre una hora de descanso en el último horario: a mediodía si cabe; si no, a la mitad. */
export function addBreak(hours: Hours[]): Hours[] {
    const last = hours[hours.length - 1];
    const start = toMinutes(last?.start), end = toMinutes(last?.end);
    if (!(end - start >= 180)) return [...hours, { start: "", end: "" }];
    const at = start < 720 && end > 780 ? 720 : Math.round((start + end) / 60) * 30 - 30;
    return [...hours.slice(0, -1), { start: last.start, end: toTime(at) }, { start: toTime(at + 60), end: last.end }];
}

/** Quita el descanso previo a `index` y vuelve a unir ambos lados cuando están completos y en orden. */
export function removeBreak(hours: Hours[], index: number): Hours[] {
    const before = hours[index - 1], after = hours[index];
    const joined = toMinutes(after.start) >= toMinutes(before.end) && toMinutes(after.end) > toMinutes(after.start) ? { start: before.start, end: after.end } : before;
    return [...hours.slice(0, index - 1), joined, ...hours.slice(index + 1)];
}

export function HoursFields({ hours, onChange, exact = false, label, limit, invalid, describedBy, allowEndOfDay = false }: {
    hours: Hours[]; onChange: (hours: Hours[]) => void; exact?: boolean; label: string; limit?: number;
    invalid?: boolean; describedBy?: string; allowEndOfDay?: boolean;
}) {
    const allowed = limit === undefined || hours.length < limit;
    const number = (index: number) => hours.length > 2 ? ` ${index}` : "";
    const name = (index: number, side: string) => index ? `Después del descanso${number(index)}, ${side.toLowerCase()}` : side;
    return (
        <fieldset className="min-w-0 space-y-2" aria-describedby={describedBy}>
            <legend className="mb-1 text-sm font-semibold">{label}</legend>
            {hours.map((hour, index) => {
                const previous = hours[index - 1]?.end ?? "";
                return <div key={index} className="space-y-2">
                    {!exact && index > 0 && <p className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-neutral-100 px-3 py-1 text-sm text-neutral-700">
                        <span>{toMinutes(hour.start) > toMinutes(previous) ? <>Descanso{number(index)}: de {spoken(previous)} a {spoken(hour.start)}</> : "Elige a qué hora vuelves a atender"}</span>
                        <button type="button" className={`${action} min-h-11`} onClick={() => onChange(removeBreak(hours, index))}>Quitar descanso{number(index)}</button>
                    </p>}
                    <div className="flex flex-wrap items-end gap-2">
                        <TimePicker label={exact ? `Hora de inicio${hours.length > 1 ? ` ${index + 1}` : ""}` : name(index, "Desde")} value={hour.start} invalid={invalid} describedBy={describedBy}
                            onChange={start => onChange(hours.map((item, i) => i === index ? { ...item, start } : item))} />
                        {!exact && <TimePicker label={name(index, "Hasta")} value={hour.end ?? ""} invalid={invalid} describedBy={describedBy} allowEndOfDay={allowEndOfDay}
                            onChange={end => onChange(hours.map((item, i) => i === index ? { ...item, end } : item))} />}
                        {exact && hours.length > 1 && <button type="button" className={action} aria-label={`Quitar hora ${index + 1}`}
                            onClick={() => onChange(hours.filter((_, i) => i !== index))}>Quitar</button>}
                    </div>
                </div>;
            })}
            {allowed && <button type="button" className={`${action} min-h-11`}
                onClick={() => onChange(exact ? [...hours, { start: "" }] : addBreak(hours))}>
                + {exact ? "Agregar otra hora" : "Agregar un descanso (por ejemplo, almuerzo)"}
            </button>}
        </fieldset>
    );
}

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
    const errorRef = useRef<HTMLParagraphElement>(null);
    const nameRef = useRef<HTMLInputElement>(null);
    const submitting = useRef(false);
    useEffect(() => { nameRef.current?.focus(); }, []);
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
        <fieldset disabled={busy} aria-busy={busy} aria-describedby={helpId}
            onKeyDown={event => {
                // This editor may live inside a weekly/dated form. Enter must not submit that parent.
                if (event.key === "Enter" && !event.nativeEvent.isComposing && event.target instanceof HTMLInputElement) {
                    event.preventDefault();
                    event.stopPropagation();
                    void save();
                }
            }} className="min-w-0 space-y-3 rounded-lg border border-brand-100 bg-brand-50/50 p-3">
            <legend className="px-1 text-sm font-semibold">{initial ? "Editar lugar" : "Nuevo lugar"}</legend>
            <p id={helpId} className="text-xs text-neutral-600">Estos datos pueden mostrarse a los clientes. No incluyas contraseñas ni enlaces privados.</p>
            <label className="block text-sm">Nombre<input ref={nameRef} className={field} maxLength={100} value={name}
                aria-invalid={error?.field === "name" || undefined} aria-describedby={error?.field === "name" ? errorId : undefined}
                onChange={event => setName(event.target.value)} /></label>
            <label className="block text-sm">Dirección <span className="text-neutral-500">(opcional)</span>
                <input className={field} maxLength={500} value={address}
                    aria-invalid={error?.field === "address" || undefined} aria-describedby={error?.field === "address" ? errorId : undefined}
                    onChange={event => setAddress(event.target.value)} />
            </label>
            <label className="block text-sm">Información adicional <span className="text-neutral-500">(opcional)</span>
                <textarea className={field} rows={2} maxLength={500} value={information}
                    aria-invalid={error?.field === "information" || undefined} aria-describedby={error?.field === "information" ? errorId : undefined}
                    onChange={event => setInformation(event.target.value)} />
            </label>
            {initial && <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={active} onChange={event => setActive(event.target.checked)} /> Lugar activo
            </label>}
            {error && <p ref={errorRef} id={errorId} tabIndex={-1} role="alert" className="rounded-lg p-2 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{error.message}</p>}
            <div className="flex flex-wrap gap-2">
                <button type="button" className={panelSecondary} onClick={save}>{busy ? "Guardando…" : "Guardar lugar"}</button>
                <button type="button" className={action} onClick={onClose}>Cerrar</button>
            </div>
        </fieldset>
    );
}

export function VenuePicker({ endpoint, venues, value, onChange, onAdd }: {
    endpoint: string; venues: Venue[]; value: number; onChange: (id: number) => void; onAdd: (venue: Venue) => void;
}) {
    const [adding, setAdding] = useState(false);
    const addButton = useRef<HTMLButtonElement>(null);
    const select = useRef<HTMLSelectElement>(null);
    return (
        <div className="min-w-0 space-y-2">
            <label className="block min-w-0 text-sm font-semibold">Lugar de atención
                <select ref={select} required className={field} value={value || ""} onChange={event => onChange(Number(event.target.value))}>
                    <option value="">Selecciona un lugar</option>
                    {venues.filter(venue => venue.state || venue.id === value).map(venue =>
                        <option key={venue.id} value={venue.id} disabled={!venue.state}>{venue.name}{!venue.state ? " (inactivo)" : ""}</option>)}
                </select>
            </label>
            {adding ? <VenueEditor endpoint={endpoint} onClose={() => {
                setAdding(false);
                requestAnimationFrame(() => addButton.current?.focus());
            }} onSave={venue => {
                onAdd(venue); onChange(venue.id); setAdding(false);
                requestAnimationFrame(() => select.current?.focus());
            }} /> : <button ref={addButton} type="button" className={action} onClick={() => setAdding(true)}>+ Agregar lugar</button>}
        </div>
    );
}
