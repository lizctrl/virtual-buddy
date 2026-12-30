import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import TimePicker from "@/app/components/calendar/TimePicker";
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { runRequest, showToast } from "@/app/components/ui/alerts";
import { trapDialogFocus } from "@/app/components/ui/dialog-keyboard";
import { apiPost, apiPut } from "@/app/lib/api/client";
import type { Hours, Venue } from "@/app/lib/flexible-schedule";
import { alertButton, alertSecondary } from "./panel-styles";
export { daysOfWeek } from "./week-days";
import { t } from "@/app/lib/i18n";
import { venueDraftError, type VenueDraft } from "./venue-form";

export const field = "min-h-10 w-full min-w-0 max-w-full rounded-lg border border-neutral-500 bg-surface px-3 py-2 text-sm text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600";
export const card = "min-w-0 rounded-card border border-line bg-surface p-4 shadow-card sm:p-5";
export const action = "inline-flex items-center gap-1.5 rounded px-1.5 py-1 text-sm font-semibold text-brand-800 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600 disabled:opacity-50";
/** Etiqueta y lista en la misma línea. */
export const inlineField = "flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold max-sm:basis-full";
/** Una lista con su icono a la izquierda; usa `pl-10` en la lista. */
export function IconField({ icon, inline = false, children }: { icon: AppIconName; inline?: boolean; children: ReactNode }) {
    return <span className={`relative block min-w-0 ${inline ? "flex-1" : "mt-1.5"}`}><span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-brand-700"><AppIcon name={icon} /></span>{children}</span>;
}
export const firstHours = [{ start: "09:00", end: "17:00" }];

/** Horas de inicio exactas: la de un evento grupal o las de una configuración anterior. */
export function HoursFields({ hours, onChange, label, limit, invalid, describedBy }: {
    hours: Hours[]; onChange: (hours: Hours[]) => void; label: string; limit?: number; invalid?: boolean; describedBy?: string;
}) {
    return (
        <fieldset className="min-w-0 space-y-2" aria-describedby={describedBy}>
            <legend className={limit === 1 ? "sr-only" : "mb-1 text-sm font-semibold"}>{label}</legend>
            {hours.map((hour, index) => <div key={index} className="flex flex-wrap items-end gap-2">
                <TimePicker label={hours.length > 1 ? t("Hora de inicio {number}", { number: index + 1 }) : t("Hora de inicio")} value={hour.start} invalid={invalid} describedBy={describedBy}
                    onChange={start => onChange(hours.map((item, i) => i === index ? { ...item, start } : item))} />
                {hours.length > 1 && <button type="button" className={action} aria-label={t("Quitar hora {index}", { index: index + 1 })}
                    onClick={() => onChange(hours.filter((_, i) => i !== index))}><AppIcon name="remove" className="size-4 shrink-0" />{t("Quitar")}</button>}
            </div>)}
            {(limit === undefined || hours.length < limit) && <button type="button" className={`${action} min-h-11`}
                onClick={() => onChange([...hours, { start: "" }])}>{t("+ Agregar otra hora")}</button>}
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
            const result = await runRequest({ busy: t("Guardando lugar…"), failed: t("No pudimos guardar el lugar"), request: () => (initial ? apiPut : apiPost)<{ venue: Venue }>(endpoint, body) });
            if (!result.ok) return;
            onSave(result.data.venue);
            void showToast(initial ? t("¡Lugar actualizado correctamente!") : t("¡Lugar agregado correctamente!"));
        } finally {
            submitting.current = false;
            setBusy(false);
        }
    }
    return (
        <dialog ref={dialog} aria-labelledby={titleId} aria-describedby={helpId} aria-busy={busy}
            className="detail-in fixed inset-0 m-auto h-fit max-h-[calc(100dvh-24px)] w-[calc(100%-24px)] max-w-md overflow-y-auto rounded-card border-0 bg-raised p-6 text-left text-ink shadow-dialog backdrop:bg-overlay/60"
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
            <h3 id={titleId} className="text-xl font-bold">{initial ? t("Editar lugar") : t("Nuevo lugar")}</h3>
            <p id={helpId} className="mt-1 text-sm text-neutral-600">{t("Tus clientes pueden ver estos datos. No pongas contraseñas ni enlaces privados.")}</p>
            <fieldset disabled={busy} className="mt-4 min-w-0 space-y-4">
            <label className="block text-sm font-semibold">{t("Nombre")}<input ref={nameRef} className={`${field} mt-1.5`} maxLength={100} value={name}
                aria-invalid={error?.field === "name" || undefined} aria-describedby={error?.field === "name" ? errorId : undefined}
                onChange={event => setName(event.target.value)} /></label>
            <label className="block text-sm font-semibold">{t("Dirección")} <span className="font-normal text-neutral-600">{t("(opcional)")}</span>
                <input className={`${field} mt-1.5`} maxLength={500} value={address}
                    aria-invalid={error?.field === "address" || undefined} aria-describedby={error?.field === "address" ? errorId : undefined}
                    onChange={event => setAddress(event.target.value)} />
            </label>
            <label className="block text-sm font-semibold">{t("Información adicional")} <span className="font-normal text-neutral-600">{t("(opcional)")}</span>
                <textarea className={`${field} mt-1.5`} rows={2} maxLength={500} value={information}
                    aria-invalid={error?.field === "information" || undefined} aria-describedby={error?.field === "information" ? errorId : undefined}
                    onChange={event => setInformation(event.target.value)} />
            </label>
            {initial && <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" checked={active} onChange={event => setActive(event.target.checked)} /> {t("Lugar activo")}</label>}
            {error && <p ref={errorRef} id={errorId} tabIndex={-1} role="alert" className="rounded-lg bg-danger-50 p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{error.message}</p>}
            <div className="flex flex-wrap gap-3 pt-1">
                <button type="button" className={alertSecondary} onClick={close}>{t("Cancelar")}</button>
                <button type="button" className={`${alertButton} bg-brand hover:bg-brand-strong focus-visible:outline-brand-700`} onClick={() => void save()}>{busy ? t("Guardando…") : t("Guardar lugar")}</button>
            </div>
            </fieldset>
        </dialog>
    );
}

export function VenuePicker({ endpoint, venues, value, onChange, onAdd, inline = false, optional = false }: {
    endpoint: string; venues: Venue[]; value: number; onChange: (id: number) => void; onAdd: (venue: Venue) => void;
    /** Etiqueta, lista y «Agregar lugar» en una línea. */ inline?: boolean; /** Se puede guardar sin lugar. */ optional?: boolean;
}) {
    const [adding, setAdding] = useState(false);
    const addButton = useRef<HTMLButtonElement>(null);
    const select = useRef<HTMLSelectElement>(null);
    return (
        <div className={inline ? "flex min-w-0 items-center gap-2 max-sm:flex-wrap sm:gap-3" : "flex min-w-0 items-end gap-3 max-sm:flex-wrap"}>
            <label className={inline ? inlineField : "block min-w-0 flex-1 text-sm font-semibold max-sm:basis-full"}>{inline ? <span className="max-sm:w-16">{t("Lugar")}</span> : t("Lugar de atención")}
                <IconField icon="location" inline={inline}><select ref={select} aria-label={inline ? t("Lugar de atención") : undefined} required={!optional} className={`${field} pl-10`} value={value || ""} onChange={event => onChange(Number(event.target.value))}>
                    <option value="">{optional ? t("Sin lugar definido") : t("Selecciona un lugar")}</option>
                    {venues.filter(venue => venue.state || venue.id === value).map(venue =>
                        <option key={venue.id} value={venue.id} disabled={!venue.state}>{venue.name}{!venue.state ? ` ${t("(inactivo)")}` : ""}</option>)}
                </select></IconField>
            </label>
            <button ref={addButton} type="button" className={`${action} min-h-11 shrink-0 rounded-lg border border-line bg-surface px-3 lg:pointer-fine:min-h-10 ${inline ? "max-sm:ml-18" : ""}`} onClick={() => setAdding(true)}>{t("+ Agregar lugar")}</button>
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

/** Varios servicios en una lista que se despliega. Escape o tocar afuera la cierra. */
export function ServicePicker({ services, value, onChange }: { services: { id: number; name: string }[]; value: number[]; onChange: (ids: number[]) => void }) {
    const [open, setOpen] = useState(false);
    const labelId = useId(), valueId = useId(), panelId = useId();
    const button = useRef<HTMLButtonElement>(null);
    const chosen = services.filter(service => value.includes(service.id));
    const all = services.length > 0 && chosen.length === services.length;
    const text = !chosen.length ? t("Sin servicio definido") : all && chosen.length > 1 ? t("Todos los servicios ({count})", { count: chosen.length }) : chosen.map(service => service.name).join(", ");
    const option = "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-brand-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-brand-600";
    return <div className="relative min-w-0" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
        onKeyDown={event => { if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); setOpen(false); button.current?.focus(); } }}>
        <span id={labelId} className="block text-sm font-semibold">{t("Servicios con este horario")}</span>
        <button ref={button} type="button" aria-expanded={open} aria-controls={open ? panelId : undefined} aria-labelledby={`${labelId} ${valueId}`} onClick={() => setOpen(!open)}
            className={`${field} mt-1.5 flex items-center justify-between gap-2 text-left`}>
            <AppIcon name="services" className="size-5 shrink-0 text-brand-700" /><span id={valueId} className="min-w-0 flex-1 truncate">{text}</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`size-4 shrink-0 text-neutral-600 ${open ? "rotate-180" : ""}`}><path d="m6 9 6 6 6-6" /></svg>
        </button>
        {open && <div id={panelId} tabIndex={-1} role="group" aria-labelledby={labelId} className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-xl border border-line bg-raised p-1.5 shadow-popover outline-none">
            {services.length > 1 && <label className={`${option} font-semibold`}>
                <input type="checkbox" className="size-4 shrink-0 accent-brand" checked={all} onChange={() => onChange(all ? [] : services.map(service => service.id))} />{t("Todos los servicios")}</label>}
            {services.map(service => <label key={service.id} className={option}>
                <input type="checkbox" className="size-4 shrink-0 accent-brand" checked={value.includes(service.id)}
                    onChange={event => onChange(event.target.checked ? [...value, service.id] : value.filter(id => id !== service.id))} />
                <span className="min-w-0 break-words">{service.name}</span></label>)}
        </div>}
    </div>;
}
