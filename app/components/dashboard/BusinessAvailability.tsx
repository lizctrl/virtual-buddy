"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import DatePicker from "@/app/components/calendar/DatePicker";
import TimePicker from "@/app/components/calendar/TimePicker";
import Select from "@/app/components/ui/Select";
import { apiDelete, apiPost } from "@/app/lib/api/client";
import { weekDays } from "@/app/lib/calendar";
import ScheduleBlocks from "./ScheduleBlocks";
import { loadCatalogs, type Catalog } from "./business-catalogs";
import { panelPrimary, panelSecondary } from "./panel-styles";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import { loadServiceSchedule, type DatedWindow, type WeeklyWindow } from "./service-schedule";
import Link from "next/link";

const weekdays = [
    ...weekDays.slice(1),
    weekDays[0]
].map((value, index) => ({
    value,
    label: ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"][index]
}));

const dateLabel = new Intl.DateTimeFormat("es-CR", { dateStyle: "medium", timeZone: "UTC" });
const quietAction = "rounded-md px-2 py-1.5 text-xs font-semibold text-danger-700 hover:bg-danger-50 focus-visible:outline-2 focus-visible:outline-danger-600 disabled:opacity-50";

type ScheduleResource = "workingHours" | "availability";

export default function BusinessAvailability({ businessId, onChange, refreshKey = 0 }: { businessId: number; onChange: () => void; refreshKey?: number }) {
    const [catalogs, setCatalogs] = useState<Catalog[] | null>(null);
    const [serviceId, setServiceId] = useState<number | null>(null);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let active = true;
        loadCatalogs(businessId).then(result => {
            if (!active) return;
            if (result.ok) { setCatalogs(result.data); setError(""); }
            else setError(result.message);
        });
        return () => { active = false; };
    }, [businessId, retry, refreshKey]);

    const services = catalogs?.flatMap(catalog => catalog.services.map(service => ({
        value: service.id, label: `${service.name} · ${catalog.name}`
    }))) ?? [];
    const selected = services.find(service => service.value === serviceId) ?? services[0];

    return (
        <div className="space-y-3">
            <ScheduleBlocks businessId={businessId} onChange={onChange} refreshKey={refreshKey} />
            <details className="rounded-xl border border-brand-100 bg-white p-3">
                <summary className="cursor-pointer px-1 py-2 font-semibold text-neutral-900">Horarios por servicio y aperturas puntuales</summary>
                <section aria-labelledby="service-schedule-title" className="min-w-0 rounded-xl border border-brand-100 bg-white">
                    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-neutral-100 px-4 py-4 sm:px-5">
                        <div>
                            <h3 id="service-schedule-title" className="font-bold text-neutral-900">Horarios por servicio</h3>
                            <p className="mt-1 text-sm text-neutral-600">Elige un servicio para ver y ajustar su disponibilidad.</p>
                        </div>
                        {selected && (
                            <div className="w-full min-w-0 sm:w-56">
                                <Select id="availability-service" label="Servicio" value={selected.value} options={services}
                                    onChange={event => setServiceId(Number(event.target.value))}
                                    className="min-h-10 w-full min-w-0 bg-white text-sm" />
                            </div>
                        )}
                    </header>

                    {error ? (
                        <div role="alert" className="flex flex-wrap items-center gap-3 p-4 text-sm text-danger-800">
                            <p>No se pudieron cargar los servicios. {error}</p>
                            <button type="button" className={panelSecondary} onClick={() => { setError(""); setRetry(n => n + 1); }}>Reintentar</button>
                        </div>
                    ) : !catalogs ? (
                        <p role="status" className="p-4 text-sm text-neutral-600">Cargando servicios…</p>
                    ) : selected ? (
                        <ServiceSchedule key={selected.value} serviceId={selected.value} serviceName={selected.label} onChange={onChange} refreshKey={refreshKey} />
                    ) : (
                        <p className="m-4 rounded-xl border border-dashed border-brand-200 bg-neutral-50 px-4 py-6 text-center text-sm text-neutral-600">
                            Agrega un servicio en Catálogos y servicios para configurar su horario.
                        </p>
                    )}
                </section>
            </details>
        </div>
    );
}

function ServiceSchedule({ serviceId, serviceName, onChange, refreshKey }: { serviceId: number; serviceName: string; onChange: () => void; refreshKey: number }) {
    const [weekly, setWeekly] = useState<WeeklyWindow[] | null>(null);
    const [dated, setDated] = useState<DatedWindow[] | null>(null);
    const [editor, setEditor] = useState<ScheduleResource | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [loadError, setLoadError] = useState<{ message: string; status: number } | null>(null);
    const [retry, setRetry] = useState(0);
    const [removal, setRemoval] = useState<DatedWindow | null>(null);
    const [removalError, setRemovalError] = useState("");
    const removing = useRef(false);
    const removalTrigger = useRef<HTMLElement | null>(null);
    const removalHeading = useRef<HTMLHeadingElement>(null);
    const datedHeading = useRef<HTMLHeadingElement>(null);
    const removalErrorRef = useRef<HTMLParagraphElement>(null);
    const removalId = useId();
    useEffect(() => { if (removal) removalHeading.current?.focus(); }, [removal]);
    useEffect(() => { if (removalError) removalErrorRef.current?.focus(); }, [removalError]);

    useEffect(() => {
        let active = true;
        loadServiceSchedule(serviceId, () => active).then(result => {
            if (!active) return;
            if (result.ok) {
                setWeekly(result.data.weekly);
                setDated(result.data.dated);
                setLoadError(null);
            } else setLoadError({ message: result.message, status: result.status });
        });
        return () => { active = false; };
    }, [serviceId, retry, refreshKey]);

    function open(next: ScheduleResource | null) {
        setEditor(next);
        setError("");
        setNotice("");
    }

    async function add(event: FormEvent<HTMLFormElement>, resource: ScheduleResource) {
        event.preventDefault();
        if (saving) return;
        const values = new FormData(event.currentTarget);
        const startTime = String(values.get("startTime"));
        const endTime = String(values.get("endTime"));
        if (endTime <= startTime) {
            setError("La hora final debe ser posterior a la hora inicial.");
            return;
        }
        setSaving(true);
        setError("");
        setNotice("");
        const interval = { serviceId, startTime, endTime };
        if (resource === "workingHours") {
            const result = await apiPost<{ workingHours: WeeklyWindow }>("/api/v1/workingHours", { ...interval, weekDay: values.get("weekDay") });
            if (!result.ok) {
                setError(result.message);
                setSaving(false);
                return;
            }
            setWeekly(previous => [...(previous ?? []), result.data.workingHours]);
        } else {
            const result = await apiPost<{ availability: DatedWindow }>("/api/v1/availability", { ...interval, date: values.get("date") });
            if (!result.ok) {
                setError(result.message);
                setSaving(false);
                return;
            }
            setDated(previous => [...(previous ?? []), result.data.availability]);
        }
        onChange();
        setEditor(null);
        setSaving(false);
        setNotice(resource === "workingHours" ? "Horario semanal agregado." : "Apertura agregada.");
    }

    function askDatedRemoval(window: DatedWindow) {
        if (saving || removing.current) return;
        removalTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setRemoval(window);
        setRemovalError("");
        setNotice("");
    }

    function cancelDatedRemoval() {
        if (removing.current) return;
        setRemoval(null);
        setRemovalError("");
        requestAnimationFrame(() => {
            if (removalTrigger.current?.isConnected) removalTrigger.current.focus();
            else datedHeading.current?.focus();
        });
    }

    async function removeDated() {
        if (!removal || saving || removing.current) return;
        removing.current = true;
        setSaving(true);
        setRemovalError("");
        try {
            const result = await apiDelete(`/api/v1/availability/${removal.id}`);
            if (!result.ok) {
                setRemovalError(result.message);
                return;
            }
            setDated(previous => previous?.filter(window => window.id !== removal.id) ?? null);
            setRemoval(null);
            setNotice("Apertura eliminada.");
            onChange();
            requestAnimationFrame(() => datedHeading.current?.focus());
        } finally {
            removing.current = false;
            setSaving(false);
        }
    }

    async function removeWeekly(id: number) {
        if (saving) return;
        open(null);
        setSaving(true);
        const result = await apiDelete(`/api/v1/workingHours/${id}`);
        if (!result.ok) setError(result.message);
        else {
            setWeekly(previous => previous?.filter(window => window.id !== id) ?? null);
            onChange();
            setNotice("Horario eliminado.");
        }
        setSaving(false);
    }

    const errorMessage = error && <p role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-800">{error}</p>;
    const extraDays = [...new Set((weekly ?? []).map(window => window.weekDay.toLowerCase()))]
        .filter(day => !weekdays.some(weekday => weekday.value.toLowerCase() === day))
        .map(day => ({ value: day, label: day || "Día sin especificar" }));
    const datedSorted = [...(dated ?? [])].sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));

    return (
        <div className="space-y-3 p-3 sm:p-4">
            {(!weekly || !dated || loadError) && <RequestFeedback loading="Cargando el horario completo…"
                error={loadError && `No se pudo cargar el horario completo. ${loadError.message}`} successFocusId={`legacy-schedule-${serviceId}`}
                onRetry={loadError && [401, 403, 404].includes(loadError.status) ? undefined : () => {
                    setWeekly(null); setDated(null); setLoadError(null); setRetry(n => n + 1);
                }} />}
            {loadError?.status === 401 && <Link href="/login?intent=business" className={`${panelSecondary} inline-flex min-h-11 items-center`}>Iniciar sesión para gestionar horarios</Link>}
            {notice && <p role="status" className="rounded-lg bg-success-50 px-3 py-2 text-sm text-success-800">{notice}</p>}
            {!editor && errorMessage}

            {removal && <section aria-labelledby={removalId} aria-busy={saving}
                onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); cancelDatedRemoval(); } }}
                className="space-y-3 rounded-xl border border-danger-200 bg-white p-3 sm:p-4">
                <h4 id={removalId} ref={removalHeading} tabIndex={-1} className="font-bold text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600">¿Eliminar esta apertura puntual?</h4>
                <p className="min-w-0 break-words text-sm font-semibold">{serviceName}</p>
                <p className="text-sm">{dateLabel.format(new Date(removal.date))} · {removal.startTime} – {removal.endTime} · Hora de Costa Rica</p>
                <p className="text-sm text-neutral-600">Se quitará solo esta apertura del servicio seleccionado. Las reservas y los demás horarios se conservan. El servidor comprobará si puede eliminarla.</p>
                {removalError && <p ref={removalErrorRef} tabIndex={-1} role="alert" className="rounded-lg bg-danger-50 p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{removalError}</p>}
                <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={saving} className={`${panelSecondary} min-h-11`} onClick={cancelDatedRemoval}>Conservar apertura</button>
                    <button type="button" disabled={saving} className={`${panelSecondary} min-h-11 text-danger-800`} onClick={() => void removeDated()}>{saving ? "Eliminando…" : "Eliminar apertura"}</button>
                </div>
            </section>}

            <fieldset disabled={!!removal} className="grid min-w-0 items-start gap-3 xl:grid-cols-2">
                <section className="min-w-0 rounded-xl border border-brand-100 bg-neutral-50/70 p-3 sm:p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                            <h4 id={`legacy-schedule-${serviceId}`} tabIndex={-1} className="font-semibold text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600">Horario semanal</h4>
                            <p className="mt-0.5 text-xs text-neutral-600">Se repite cada semana.</p>
                        </div>
                        <button type="button" className={panelSecondary} aria-expanded={editor === "workingHours"} disabled={saving || !weekly}
                            onClick={() => open(editor === "workingHours" ? null : "workingHours")}>
                            <span aria-hidden="true">+</span> Agregar horario
                        </button>
                    </div>
                    {editor === "workingHours" && (
                        <WindowForm resource="workingHours" saving={saving} onSubmit={add} onClose={() => open(null)}>{errorMessage}</WindowForm>
                    )}
                    {weekly ? (
                        <dl className="mt-3 divide-y divide-neutral-100 rounded-lg border border-neutral-200 bg-white">
                            {[...weekdays, ...extraDays].map(day => {
                                const windows = weekly.filter(window => window.weekDay.toLowerCase() === day.value.toLowerCase())
                                    .sort((a, b) => a.startTime.localeCompare(b.startTime));
                                return (
                                    <div key={day.value} className="grid min-h-11 grid-cols-[5.1rem_minmax(0,1fr)] items-start gap-1 px-2.5 py-2 text-sm sm:px-3">
                                        <dt className="pt-1 font-medium text-neutral-800">{day.label}</dt>
                                        <dd className="space-y-1">
                                            {windows.length ? windows.map(window => (
                                                <div key={window.id} className="flex flex-wrap items-center justify-between gap-x-1">
                                                    <span className="rounded-md bg-brand-50 px-2 py-1 text-xs font-semibold tabular-nums text-brand-800">{window.startTime} – {window.endTime}</span>
                                                    <button type="button" disabled={saving} className={quietAction}
                                                        aria-label={`Quitar horario del ${day.label}, ${window.startTime} a ${window.endTime}`}
                                                        onClick={() => removeWeekly(window.id)}>Quitar</button>
                                                </div>
                                            )) : <span className="inline-block pt-1 text-xs text-neutral-500">Sin horario semanal</span>}
                                        </dd>
                                    </div>
                                );
                            })}
                        </dl>
                    ) : null}
                </section>

                <section className="min-w-0 rounded-xl border border-brand-100 bg-neutral-50/70 p-3 sm:p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                            <h4 ref={datedHeading} tabIndex={-1} className="font-semibold text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600">Aperturas puntuales</h4>
                            <p className="mt-0.5 text-xs text-neutral-600">Disponibilidad extra en una fecha específica.</p>
                        </div>
                        <button type="button" className={panelSecondary} aria-expanded={editor === "availability"} disabled={saving || !dated}
                            onClick={() => open(editor === "availability" ? null : "availability")}>
                            <span aria-hidden="true">+</span> Agregar apertura
                        </button>
                    </div>
                    {editor === "availability" && (
                        <WindowForm resource="availability" saving={saving} onSubmit={add} onClose={() => open(null)}>{errorMessage}</WindowForm>
                    )}
                    {datedSorted.length > 0 && (
                        <ul className="mt-3 space-y-2">
                            {datedSorted.map(window => {
                                const date = dateLabel.format(new Date(window.date));
                                return (
                                    <li key={window.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2">
                                        <div>
                                            <p className="text-sm font-semibold text-neutral-900">{date}</p>
                                            <p className="mt-0.5 text-xs tabular-nums text-neutral-600">{window.startTime} – {window.endTime}</p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1">
                                            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${window.status === "available" ? "bg-success-50 text-success-800" : "bg-neutral-100 text-neutral-700"}`}>
                                                {window.status === "available" ? "Disponible" : window.status === "blocked" ? "Bloqueada" : window.status}
                                            </span>
                                            <button type="button" disabled={saving} className={quietAction}
                                                aria-label={`Quitar apertura del ${date}, ${window.startTime} a ${window.endTime}`}
                                                onClick={() => askDatedRemoval(window)}>Quitar</button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                    {dated?.length === 0 && <p className="mt-3 rounded-lg border border-dashed border-brand-200 bg-white px-3 py-4 text-sm text-neutral-600">No hay aperturas puntuales.</p>}
                </section>
            </fieldset>
        </div>
    );
}

function WindowForm({ resource, saving, onSubmit, onClose, children }: {
    resource: ScheduleResource;
    saving: boolean;
    onSubmit: (event: FormEvent<HTMLFormElement>, resource: ScheduleResource) => void;
    onClose: () => void;
    children: React.ReactNode;
}) {
    const [date, setDate] = useState("");
    const [start, setStart] = useState("09:00");
    const [end, setEnd] = useState("17:00");
    return (
        <form onSubmit={event => onSubmit(event, resource)} className="mt-3 space-y-3 rounded-xl border border-brand-100 bg-brand-50/60 p-3">
            {resource === "workingHours" ? (
                <Select id="schedule-weekday" name="weekDay" label="Día de la semana" options={weekdays} autoFocus disabled={saving} className="w-full bg-white text-sm" />
            ) : (
                <DatePicker name="date" label="Fecha" value={date} onChange={setDate} required disabled={saving} />
            )}
            <div className="grid grid-cols-2 gap-2">
                <TimePicker name="startTime" label="Desde" value={start} onChange={setStart} disabled={saving} />
                <TimePicker name="endTime" label="Hasta" value={end} onChange={setEnd} disabled={saving} />
            </div>
            {children}
            <div className="flex flex-wrap gap-2">
                <button type="submit" className={panelPrimary} disabled={saving}>{saving ? "Guardando…" : "Guardar"}</button>
                <button type="button" className={panelSecondary} disabled={saving} onClick={onClose}>Cancelar</button>
            </div>
        </form>
    );
}
