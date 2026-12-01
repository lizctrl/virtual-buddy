import { useState } from "react";
import { apiPost, apiPut } from "@/app/lib/api/client";
import type { Hours, Venue } from "@/app/lib/flexible-schedule";
import { panelSecondary } from "./panel-styles";

export const field = "min-h-10 w-full min-w-0 rounded-lg border border-slate-500 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-600";
export const card = "min-w-0 rounded-xl border border-indigo-100 bg-white p-4 sm:p-5";
export const action = "rounded px-1.5 py-1 text-sm font-semibold text-indigo-800 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-50";
export const daysOfWeek = [
    ["Monday", "Lunes"], ["Tuesday", "Martes"], ["Wednesday", "Miércoles"], ["Thursday", "Jueves"],
    ["Friday", "Viernes"], ["Saturday", "Sábado"], ["Sunday", "Domingo"]
];
export const firstHours = [{ start: "09:00", end: "17:00" }];

export function HoursFields({ hours, onChange, exact = false, label, limit, invalid, describedBy }: {
    hours: Hours[]; onChange: (hours: Hours[]) => void; exact?: boolean; label: string; limit?: number;
    invalid?: boolean; describedBy?: string;
}) {
    const allowed = limit === undefined || hours.length < limit;
    return (
        <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-semibold">{label}</legend>
            {hours.map((hour, index) => (
                <div key={index} className="flex flex-wrap items-end gap-2">
                    <label className="min-w-24 flex-1 text-xs font-medium text-slate-600">
                        {exact ? "Hora de inicio" : "Desde"}
                        <input required type="time" className={field} value={hour.start}
                            aria-invalid={invalid || undefined} aria-describedby={describedBy}
                            onChange={event => onChange(hours.map((item, i) => i === index ? { ...item, start: event.target.value } : item))} />
                    </label>
                    {!exact && <label className="min-w-24 flex-1 text-xs font-medium text-slate-600">Hasta
                        <input required type="time" className={field} value={hour.end ?? ""}
                            onChange={event => onChange(hours.map((item, i) => i === index ? { ...item, end: event.target.value } : item))} />
                    </label>}
                    {hours.length > 1 && <button type="button" className={action}
                        aria-label={`Quitar ${exact ? "hora" : "intervalo"} ${index + 1}`}
                        onClick={() => onChange(hours.filter((_, i) => i !== index))}>Quitar</button>}
                </div>
            ))}
            {allowed && <button type="button" className={action}
                onClick={() => onChange([...hours, exact ? { start: "" } : { start: "", end: "" }])}>
                + {exact ? "Agregar otra hora" : "Agregar otro intervalo"}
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
    const [error, setError] = useState("");
    async function save() {
        setBusy(true);
        setError("");
        const body = { name, address, information, state: active, id: initial?.id };
        const result = await (initial ? apiPut : apiPost)<{ venue: Venue }>(endpoint, body);
        if (result.ok) onSave(result.data.venue);
        else setError(result.message);
        setBusy(false);
    }
    return (
        <fieldset disabled={busy} className="space-y-3 rounded-lg border border-indigo-100 bg-indigo-50/50 p-3">
            <legend className="px-1 text-sm font-semibold">{initial ? "Editar lugar" : "Nuevo lugar"}</legend>
            <label className="block text-sm">Nombre<input className={field} maxLength={100} value={name} onChange={event => setName(event.target.value)} /></label>
            <label className="block text-sm">Dirección <span className="text-slate-500">(opcional)</span>
                <input className={field} maxLength={500} value={address} onChange={event => setAddress(event.target.value)} />
            </label>
            <label className="block text-sm">Información adicional <span className="text-slate-500">(opcional)</span>
                <textarea className={field} rows={2} maxLength={500} value={information} onChange={event => setInformation(event.target.value)} />
            </label>
            {initial && <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={active} onChange={event => setActive(event.target.checked)} /> Lugar activo
            </label>}
            {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
            <div className="flex flex-wrap gap-2">
                <button type="button" className={panelSecondary} disabled={!name.trim()} onClick={save}>{busy ? "Guardando…" : "Guardar lugar"}</button>
                <button type="button" className={action} onClick={onClose}>Cerrar</button>
            </div>
        </fieldset>
    );
}

export function VenuePicker({ endpoint, venues, value, onChange, onAdd }: {
    endpoint: string; venues: Venue[]; value: number; onChange: (id: number) => void; onAdd: (venue: Venue) => void;
}) {
    const [adding, setAdding] = useState(false);
    return (
        <div className="space-y-2">
            <label className="block text-sm font-semibold">Lugar de atención
                <select required className={field} value={value || ""} onChange={event => onChange(Number(event.target.value))}>
                    <option value="">Selecciona un lugar</option>
                    {venues.filter(venue => venue.state || venue.id === value).map(venue =>
                        <option key={venue.id} value={venue.id} disabled={!venue.state}>{venue.name}{!venue.state ? " (inactivo)" : ""}</option>)}
                </select>
            </label>
            {adding ? <VenueEditor endpoint={endpoint} onClose={() => setAdding(false)} onSave={venue => {
                onAdd(venue); onChange(venue.id); setAdding(false);
            }} /> : <button type="button" className={action} onClick={() => setAdding(true)}>+ Agregar lugar</button>}
        </div>
    );
}
