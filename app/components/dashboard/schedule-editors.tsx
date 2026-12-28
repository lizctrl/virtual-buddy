import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { apiPost, apiPut } from "@/app/lib/api/client";
import { maxDuration, parseDay } from "@/app/lib/calendar";
import type { AvailabilityEntry, Hours, ScheduleMode, Venue } from "@/app/lib/flexible-schedule";
import type { Service } from "./business-catalogs";
import { panelPrimary, panelSecondary } from "./panel-styles";
import { card, daysOfWeek, field, firstHours, HoursFields, VenuePicker } from "./schedule-controls";
import { groupSessionPreview } from "./group-session-form";
import { weeklyHoursError } from "./weekly-schedule-form";
import { datedRangeSelection, datedSchedulePreview, rangeWeekdays } from "./dated-schedule-form";
import WeeklyHoursGrid, { weeklyColumns } from "./WeeklyHoursGrid";
import DateRangePicker from "@/app/components/calendar/DateRangePicker";

const selectedDate = new Intl.DateTimeFormat("es-CR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export type WeeklyRow = {
    id: number; venueId: number | null; weekDay: string; startTime: string; endTime: string; service: { id: number; name: string };
};
type EditorProps = {
    endpoint: string; venueEndpoint: string; services: Service[]; venues: Venue[];
    onAddVenue: (venue: Venue) => void; onSave: () => void; onClose: () => void;
};

export function weeklyDays(rows: WeeklyRow[]) {
    const result: Record<string, Hours[]> = {};
    for (const row of rows) {
        const day = result[row.weekDay] ?? [];
        if (!day.some(hour => hour.start === row.startTime && hour.end === row.endTime)) day.push({ start: row.startTime, end: row.endTime });
        result[row.weekDay] = day;
    }
    return result;
}

export function WeeklyEditor({ endpoint, venueEndpoint, services, venues, onAddVenue, onSave, onClose, rows, onDraftStateChange }: EditorProps & { rows: WeeklyRow[]; onDraftStateChange?: (state: { dirty: boolean; busy: boolean }) => void }) {
    const initial = weeklyDays(rows);
    const reference = Object.values(initial)[0] ?? firstHours;
    const [days, setDays] = useState(Object.keys(initial).length ? Object.keys(initial) : daysOfWeek.slice(0, 5).map(([day]) => day));
    const [common, setCommon] = useState(reference);
    const [byDay, setByDay] = useState(initial);
    const [personal, setPersonal] = useState(Object.values(initial).some(hours => JSON.stringify(hours) !== JSON.stringify(reference)));
    const [venueId, setVenueId] = useState(rows[0]?.venueId ?? venues.find(venue => venue.state)?.id ?? 0);
    const [serviceIds, setServiceIds] = useState(rows.length ? [...new Set(rows.map(row => row.service.id))] : services.length === 1 ? [services[0].id] : []);
    const [presetConfirmation, setPresetConfirmation] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<{ message: string; source: "hours" | "general" } | null>(null);
    const errorId = useId();
    const errorRef = useRef<HTMLParagraphElement>(null);
    const submitting = useRef(false);
    // Comparamos con el estado inicial para avisar antes de perder cambios sin guardar.
    const weeklyDraft = JSON.stringify({ days, common, byDay, personal, venueId, serviceIds });
    const [initialWeeklyDraft] = useState(weeklyDraft);
    const weeklyDirty = weeklyDraft !== initialWeeklyDraft;
    useEffect(() => { onDraftStateChange?.({ dirty: weeklyDirty, busy }); }, [weeklyDirty, busy, onDraftStateChange]);
    useEffect(() => {
        if (!weeklyDirty && !busy) return;
        const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [weeklyDirty, busy]);
    const selectedServices = services.filter(service => serviceIds.includes(service.id));
    const serviceDuration = Math.max(0, ...selectedServices.map(service => service.durationMinutes));
    const invalidHours = (hours: Hours[]) => error?.source === "hours" && selectedServices.length > 0 &&
        Boolean(weeklyHoursError([{ weekDay: "Monday", hours }], serviceDuration));
    function reportError(message: string, source: "hours" | "general" = "general") {
        setError({ message, source });
        requestAnimationFrame(() => errorRef.current?.focus());
    }

    // El atajo solo prepara el borrador. El lugar y los servicios se conservan; publicar requiere Guardar.
    function applyWeekPreset() {
        setDays(daysOfWeek.slice(0, 5).map(([day]) => day));
        setCommon([{ start: "08:00", end: "17:00" }]); setByDay({}); setPersonal(false); setPresetConfirmation(false);
    }

    async function save(event: FormEvent) {
        event.preventDefault();
        if (submitting.current) return;
        setError(null);
        if (!serviceIds.length || selectedServices.length !== serviceIds.length || !venues.some(venue => venue.id === venueId && venue.state)) {
            reportError("Selecciona al menos un servicio y un lugar activo de este negocio.");
            return;
        }
        const schedule = days.map(weekDay => ({ weekDay, hours: personal ? byDay[weekDay] ?? common : common }));
        const validation = weeklyHoursError(schedule, serviceDuration);
        if (validation) { reportError(validation, "hours"); return; }
        submitting.current = true;
        setBusy(true);
        try {
            const result = await apiPut(endpoint, { venueId, serviceIds, days: schedule });
            if (result.ok) onSave();
            else reportError(result.message);
        } finally {
            submitting.current = false;
            setBusy(false);
        }
    }

    return (
        <form method="post" onSubmit={save} className={card} aria-label="Configurar horario habitual" aria-busy={busy}>
            <fieldset disabled={busy} className="min-w-0 space-y-4">
                <legend className="mb-3 text-lg font-bold">Horario habitual</legend>
                <div className="rounded-xl border border-success-100 bg-success-50/50 p-3"><p className="text-sm text-neutral-700">Empieza con una semana habitual y ajusta los días, descansos y minutos que necesites. El atajo prepara un borrador; no publica horarios.</p><button type="button" className={`${panelSecondary} mt-2 min-h-11`} onClick={() => { if (weeklyDirty || rows.length) setPresetConfirmation(true); else applyWeekPreset(); }}>Usar lunes a viernes, 8 a. m. a 5 p. m.</button>{presetConfirmation && <div role="group" aria-label="Reemplazar horario del borrador" className="mt-3 space-y-2 rounded-lg border border-warning-200 bg-warning-50 p-3"><p className="text-sm text-warning-950">Esto reemplazará los días y horas del borrador por lunes a viernes de 08:00 a 17:00, sin descansos. Los servicios y el lugar se conservan. Aún tendrás que guardar para publicarlo.</p><div className="flex flex-wrap gap-2"><button type="button" className={panelSecondary} onClick={applyWeekPreset}>Reemplazar horas del borrador</button><button type="button" className={panelSecondary} onClick={() => setPresetConfirmation(false)}>Conservar mis horas</button></div></div>}</div>
                <WeeklyHoursGrid columns={weeklyColumns(Object.fromEntries(days.map(day => [day, personal ? byDay[day] ?? common : common])))} onChange={(day, hours) => {
                    const current = Object.fromEntries(days.map(key => [key, personal ? byDay[key] ?? common : common]));
                    setByDay({ ...current, [day]: hours }); setPersonal(true);
                    setDays(hours.length ? [...new Set([...days, day])] : days.filter(value => value !== day));
                }} disabled={busy} />
                <div>
                    <p className="mb-2 text-sm font-semibold">Días de atención</p>
                    <div className="flex flex-wrap gap-1.5">
                        {daysOfWeek.map(([day, label]) => (
                            <button type="button" key={day} aria-label={label} aria-pressed={days.includes(day)}
                                className={`${panelSecondary} w-10 px-0! aria-pressed:border-brand-500 aria-pressed:bg-brand-100`}
                                onClick={() => setDays(days.includes(day) ? days.filter(value => value !== day) : [...days, day])}>{label[0]}</button>
                        ))}
                    </div>
                </div>
                {personal ? daysOfWeek.filter(([day]) => days.includes(day)).map(([day, label]) =>
                    <HoursFields key={day} hours={byDay[day] ?? common} label={label} limit={2} allowEndOfDay
                        invalid={invalidHours(byDay[day] ?? common)} describedBy={invalidHours(byDay[day] ?? common) ? errorId : undefined}
                        onChange={hours => setByDay({ ...byDay, [day]: hours })} />
                ) : <HoursFields hours={common} label="Horario de atención" onChange={setCommon} limit={2} allowEndOfDay
                    invalid={invalidHours(common)} describedBy={invalidHours(common) ? errorId : undefined} />}
                <label className="flex min-h-11 w-fit items-center gap-2 text-sm text-brand-900">
                    <input type="checkbox" className="size-5" checked={personal} onChange={event => setPersonal(event.target.checked)} /> Personalizar horario por día
                </label>
                <fieldset className="min-w-0 space-y-2">
                    <legend className="mb-1 text-sm font-semibold">Servicios</legend>
                    {!services.length && <p className="text-sm text-neutral-600">Agrega un servicio en Catálogos y servicios.</p>}
                    <div className="flex flex-wrap gap-2">
                        {services.map(service => <label key={service.id} className="flex min-w-0 max-w-full items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-sm">
                            <input type="checkbox" checked={serviceIds.includes(service.id)}
                                onChange={event => setServiceIds(event.target.checked ? [...serviceIds, service.id] : serviceIds.filter(id => id !== service.id))} />
                            <span className="min-w-0 break-words">{service.name}</span>
                        </label>)}
                    </div>
                </fieldset>
                <VenuePicker endpoint={venueEndpoint} venues={venues} value={venueId} onChange={setVenueId} onAdd={onAddVenue} />
                {error && <p id={errorId} ref={errorRef} tabIndex={-1} role="alert" className="rounded-lg p-2 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{error.message}</p>}
                <div className="flex flex-wrap gap-2">
                    <button className={panelPrimary} disabled={!days.length || !serviceIds.length || !venues.some(venue => venue.id === venueId && venue.state)}>{busy ? "Guardando…" : "Guardar horario"}</button>
                    <button type="button" className={panelSecondary} onClick={onClose}>Cancelar</button>
                </div>
            </fieldset>
        </form>
    );
}

export function DatedEditor({ endpoint, venueEndpoint, services, venues, onAddVenue, onSave, onClose,
    entry, edit, initialMode, calendar, hasWeekly, onDraftStateChange }: EditorProps & {
    entry?: AvailabilityEntry; edit: boolean; initialMode: ScheduleMode; hasWeekly: boolean;
    calendar: (dates: string[], onDates: (dates: string[]) => void, multiple: boolean) => ReactNode;
    onDraftStateChange?: (state: { dirty: boolean; busy: boolean }) => void;
}) {
    const [mode, setMode] = useState(entry?.mode ?? initialMode);
    const [selectedDates, setDates] = useState(edit && entry ? [entry.date] : []);
    const [useRange, setUseRange] = useState(false);
    const [range, setRange] = useState({ start: "", end: "" });
    const [includedWeekdays, setIncludedWeekdays] = useState(() => rangeWeekdays.map(day => day.value));
    const [excludedDates, setExcludedDates] = useState<string[]>([]);
    const [hours, setHours] = useState(entry?.hours ?? (initialMode === "GROUP" ? [{ start: "15:00" }] : firstHours));
    const [serviceId, setServiceId] = useState(entry?.service.id ?? (services.length === 1 ? services[0].id : 0));
    const [venueId, setVenueId] = useState(entry?.venue.id ?? venues.find(venue => venue.state)?.id ?? 0);
    const [durationMinutes, setDuration] = useState(String(entry?.durationMinutes ?? services.find(service => service.id === serviceId)?.durationMinutes ?? 60));
    const [capacity, setCapacity] = useState(String(entry?.capacity ?? 15));
    const [replace, setReplace] = useState(entry?.replacesWeekly ?? false);
    const [review, setReview] = useState<{
        payload: { id?: number; serviceId: number; venueId: number; dates: string[]; mode: ScheduleMode; hours: Hours[]; durationMinutes: number; capacity: number; replacesWeekly: boolean };
        serviceName: string; venueName: string; turns: number;
    } | null>(null);
    const reviewTitle = useRef<HTMLHeadingElement>(null);
    const saveButton = useRef<HTMLButtonElement>(null);
    const reviewId = useId();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const draft = JSON.stringify({ mode, selectedDates, useRange, range, includedWeekdays, excludedDates,
        hours, serviceId, venueId, durationMinutes, capacity, replace });
    const [initialDraft] = useState(draft);
    const dirty = draft !== initialDraft;
    useEffect(() => { onDraftStateChange?.({ dirty, busy }); }, [dirty, busy, onDraftStateChange]);
    useEffect(() => {
        if (!dirty && !busy) return;
        const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty, busy]);
    const group = mode === "GROUP";
    const rangeActive = useRange && !edit && !group;
    const rangeBase = datedRangeSelection(range.start, range.end, new Date(), includedWeekdays);
    const rangeSelection = datedRangeSelection(range.start, range.end, new Date(), includedWeekdays, excludedDates);
    const excludedCount = rangeBase.dates.length - rangeSelection.dates.length;
    const excludedAll = rangeActive && rangeBase.dates.length > 0 && rangeSelection.dates.length === 0;
    const dateSelectionErrorId = useId();
    const dateSelectionGroup = useRef<HTMLFieldSetElement>(null);
    const dates = rangeActive ? rangeSelection.dates : selectedDates;
    const summaryId = useId();
    const errorId = useId();
    const durationHelpId = useId();
    const capacityHelpId = useId();
    const errorRef = useRef<HTMLParagraphElement>(null);
    const submitting = useRef(false);
    useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
    const occupied = edit ? entry?.slots.reduce((count, slot) => count + slot.appointments.filter(row => ["confirmed", "pending"].includes(row.status)).length, 0) ?? 0 : 0;
    const { validDuration, validCapacity, validStart, validEnd, endTime } = groupSessionPreview(hours[0]?.start ?? "", durationMinutes, capacity);

    const service = services.find(item => item.id === serviceId);
    const venue = venues.find(item => item.id === venueId && item.state);
    const preview = !group ? datedSchedulePreview(dates, mode, hours, service?.durationMinutes ?? 0) : null;
    function reportDatedError(message: string) {
        setError(message);
        requestAnimationFrame(() => errorRef.current?.focus());
    }

    function returnToDraft() {
        if (submitting.current) return;
        setReview(null);
        setError("");
        requestAnimationFrame(() => saveButton.current?.focus());
    }

    async function publish(payload: NonNullable<typeof review>["payload"]) {
        if (submitting.current) return;
        submitting.current = true;
        onDraftStateChange?.({ dirty, busy: true });
        setBusy(true);
        setError("");
        let saved = false;
        try {
            const result = await (edit ? apiPut : apiPost)(endpoint, payload);
            if (result.ok) { saved = true; onSave(); }
            else reportDatedError(result.message);
        } finally {
            submitting.current = false;
            onDraftStateChange?.({ dirty: !saved && dirty, busy: false });
            setBusy(false);
        }
    }

    async function save(event: FormEvent) {
        event.preventDefault();
        if (submitting.current || review) return;
        if (rangeActive && rangeSelection.error) {
            if (excludedAll) {
                setError("");
                requestAnimationFrame(() => dateSelectionGroup.current?.focus());
            } else reportDatedError(rangeSelection.error);
            return;
        }
        if (group && (dates.length !== 1 || !service || !venue)) {
            setError("Selecciona un servicio, un lugar activo y una fecha para la sesión.");
            return;
        }
        if (occupied > 0) {
            reportDatedError("Esta disponibilidad ya tiene reservas. Resuélvelas antes de modificar su configuración.");
            return;
        }
        if (!group && (!service || !venue || preview?.error)) {
            reportDatedError(!service || !venue ? "Selecciona un servicio y un lugar activo de este negocio." : preview!.error);
            return;
        }
        if (group && (!validDuration || !validCapacity || !validEnd)) {
            setError(!validStart ? "Indica una hora de inicio válida." : !validDuration ? "La duración debe ser un número entero de 1 a 480 minutos." :
                !validCapacity ? "La capacidad debe ser un número entero de 1 a 2147483647 personas." : "La sesión debe terminar dentro del mismo día.");
            return;
        }
        setError("");
        const payload = {
            id: entry?.id, serviceId, venueId, dates: [...dates].sort(), mode, hours: hours.map(hour => ({ ...hour })),
            durationMinutes: Number(durationMinutes), capacity: Number(capacity), replacesWeekly: replace
        };
        if (!group && (dates.length > 1 || replace)) {
            setReview({ payload, serviceName: service!.name, venueName: venue!.name, turns: preview!.turns });
            requestAnimationFrame(() => reviewTitle.current?.focus());
            return;
        }
        await publish(payload);
    }

    return (
        <form onSubmit={save} className={card} aria-label="Configurar horario personalizado" aria-busy={busy}
            onKeyDown={event => { if (review && event.key === "Escape") { event.preventDefault(); event.stopPropagation(); returnToDraft(); } }}>
            <fieldset hidden={!!review} disabled={busy || !!review} className="min-w-0 space-y-4">
                <legend className="mb-3 text-lg font-bold">{edit ? "Editar disponibilidad" : entry ? "Duplicar disponibilidad" : group ? "Nuevo evento grupal" : "Agregar fechas"}</legend>
                {group && !services.length && <p role="status" className="text-sm text-neutral-600">Crea un servicio en Catálogos y servicios antes de publicar una sesión grupal.</p>}
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block min-w-0 text-sm font-semibold">Servicio
                        <select required className={field} value={serviceId || ""} onChange={event => {
                            const id = Number(event.target.value);
                            setServiceId(id);
                            setDuration(String(services.find(service => service.id === id)?.durationMinutes ?? 60));
                        }}>
                            <option value="">Selecciona un servicio</option>
                            {services.map(service => <option key={service.id} value={service.id}>{service.name}</option>)}
                        </select>
                        {service && !group && <span className="mt-1 block text-xs font-normal text-neutral-600">{service.durationMinutes} min por cita</span>}
                    </label>
                    <VenuePicker endpoint={venueEndpoint} venues={venues} value={venueId} onChange={setVenueId} onAdd={onAddVenue} />
                </div>
                <div>
                    <p className="mb-2 text-sm font-semibold">{edit || group ? "Elige una fecha" : "Elige una o varias fechas"}</p>
                    {!edit && !group && <div className="mb-3 space-y-2">
                        <div className="flex flex-wrap gap-2" aria-label="Forma de seleccionar fechas">
                            <button type="button" className={`${panelSecondary} aria-pressed:border-brand-600 aria-pressed:bg-brand-100`} aria-pressed={!rangeActive} onClick={() => setUseRange(false)}>Fechas sueltas</button>
                            <button type="button" className={`${panelSecondary} aria-pressed:border-brand-600 aria-pressed:bg-brand-100`} aria-pressed={rangeActive} onClick={() => setUseRange(true)}>Rango de fechas</button>
                        </div>
                        {rangeActive && <p className="text-xs text-neutral-600">Aplica el mismo servicio, lugar y horario a los días que elijas dentro del rango. Hasta 62 días entre la primera y la última fecha; no se repite fuera de ese rango.</p>}
                    </div>}
                    {rangeActive ? <DateRangePicker start={range.start} end={range.end} namePrefix="availability" disabled={busy}
                        onChange={(start, end) => setRange({ start, end })} /> : calendar(dates, setDates, !edit && !group)}
                    {rangeActive && <fieldset className="mt-3 min-w-0 rounded-xl border border-brand-100 p-3">
                        <legend className="px-1 text-sm font-semibold">Días de la semana dentro del rango</legend>
                        <div className="mb-3 flex flex-wrap gap-2">
                            <button type="button" className={panelSecondary} onClick={() => setIncludedWeekdays(rangeWeekdays.map(day => day.value))}>Todos los días</button>
                            <button type="button" className={panelSecondary} onClick={() => setIncludedWeekdays([1, 2, 3, 4, 5])}>Lunes a viernes</button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {rangeWeekdays.map(day => <label key={day.value} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-brand-100 px-3 py-2 text-sm has-checked:border-brand-500 has-checked:bg-brand-50">
                                <input type="checkbox" checked={includedWeekdays.includes(day.value)} onChange={event => setIncludedWeekdays(current => event.target.checked ? [...current, day.value] : current.filter(value => value !== day.value))} />
                                {day.label}
                            </label>)}
                        </div>
                        <p className="mt-2 text-xs text-neutral-600">Esta configuración no agrega ni reemplaza horarios en los días sin marcar. Sus horarios existentes se conservan.</p>
                    </fieldset>}
                    {rangeActive && rangeBase.dates.length > 0 && <fieldset ref={dateSelectionGroup} tabIndex={-1}
                        aria-invalid={excludedAll || undefined} aria-describedby={excludedAll ? dateSelectionErrorId : undefined}
                        className="mt-3 min-w-0 rounded-xl border border-brand-100 p-3 focus-visible:outline-2 focus-visible:outline-brand-600">
                        <legend className="px-1 text-sm font-semibold">Ajustar fechas del rango</legend>
                        <p className="mb-2 text-xs text-neutral-600">Desmarca las fechas en las que no quieres agregar ni reemplazar horarios. Sus horarios y reservas existentes se conservan. Las exclusiones se mantienen al ajustar el rango o los días de la semana.</p>
                        <p role="status" className="mb-2 text-sm font-semibold text-brand-950">{rangeSelection.dates.length} {rangeSelection.dates.length === 1 ? "fecha" : "fechas"} para publicar · {excludedCount} {excludedCount === 1 ? "excluida" : "excluidas"}</p>
                        <div className="grid min-w-0 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {rangeBase.dates.map(day => <label key={day} className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-brand-100 px-3 py-2 text-sm has-checked:border-brand-500 has-checked:bg-brand-50">
                                <input type="checkbox" checked={!excludedDates.includes(day)}
                                    onChange={event => setExcludedDates(current => event.target.checked ? current.filter(value => value !== day) : [...current, day])} />
                                <span className="min-w-0 break-words">{selectedDate.format(parseDay(day)!)}</span>
                            </label>)}
                        </div>
                        <button type="button" className={`${panelSecondary} mt-3`} disabled={excludedCount === 0} onClick={() => setExcludedDates([])}>Restaurar todas las fechas del rango</button>
                        {excludedAll && <p id={dateSelectionErrorId} role="alert" className="mt-2 text-sm font-semibold text-danger-800">{rangeSelection.error}</p>}
                    </fieldset>}
                    {!rangeActive && dates.length > 0 && <ul className="mt-2 flex flex-wrap gap-1" aria-label="Fechas seleccionadas">
                        {[...dates].sort().map(day => <li key={day}>
                            <button type="button" className="rounded-full bg-brand-100 px-2 py-1 text-xs font-medium text-brand-900 hover:bg-brand-200"
                                aria-label={`Quitar ${selectedDate.format(parseDay(day)!)}`}
                                onClick={() => setDates(dates.filter(date => date !== day))}>{selectedDate.format(parseDay(day)!)} ×</button>
                        </li>)}
                    </ul>}
                </div>
                {!group && <label className="flex min-h-11 w-fit items-center gap-2 text-sm text-brand-900">
                    <input type="checkbox" className="size-5" checked={mode === "EXACT"} onChange={event => {
                        setMode(event.target.checked ? "EXACT" : "INTERVALS");
                        setHours(event.target.checked ? [{ start: hours[0]?.start ?? "09:00" }] : firstHours);
                    }} /> Seleccionar horas exactas
                </label>}
                <HoursFields hours={hours} label={group ? "Horario del evento" : mode === "EXACT" ? "Horas de inicio" : "Intervalos de atención"}
                    allowEndOfDay={mode === "INTERVALS"}
                    invalid={group && !validStart} describedBy={group ? summaryId : undefined}
                    exact={mode !== "INTERVALS"} limit={group ? 1 : undefined} onChange={setHours} />
                {group && <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-sm font-semibold">Duración (minutos)
                        <input required type="number" min={1} max={maxDuration} step={1} aria-invalid={!validDuration || undefined}
                            aria-describedby={`${summaryId} ${durationHelpId}`} className={field} value={durationMinutes} onChange={event => setDuration(event.target.value)} />
                        <span id={durationHelpId} className="mt-1 block text-xs font-normal text-neutral-600">De 1 a {maxDuration} minutos, sin decimales.</span>
                    </label>
                    <label className="text-sm font-semibold">Capacidad máxima (personas)
                        <input required type="number" min={1} max={2147483647} step={1} aria-invalid={!validCapacity || undefined}
                            aria-describedby={`${summaryId} ${capacityHelpId}`} className={field} value={capacity} onChange={event => setCapacity(event.target.value)} />
                        <span id={capacityHelpId} className="mt-1 block text-xs font-normal text-neutral-600">Cantidad máxima de personas, sin decimales.</span>
                    </label>
                </div>}
                {group && <section id={summaryId} aria-label="Resumen de la sesión grupal" aria-live="polite" className="min-w-0 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm break-words text-brand-950">
                    <h3 className="font-bold">Resumen de la sesión grupal</h3>
                    <p className="mt-1 font-semibold">{service?.name ?? "Selecciona un servicio"}</p>
                    <p>{venue?.name ?? "Selecciona un lugar activo"}</p>
                    <p className="mt-1">{dates[0] ? selectedDate.format(parseDay(dates[0])!) : "Selecciona una fecha"} · {hours[0]?.start || "Elige una hora"}{endTime && ` a ${endTime}`} · Hora de Costa Rica</p>
                    <p>{validDuration ? `${durationMinutes} minutos` : "Duración de 1 a 480 minutos"} · {validCapacity ? `${capacity} personas como máximo` : "Indica una capacidad entera positiva"}</p>
                    <p className="mt-2">{occupied} plazas ocupadas · {validCapacity ? Math.max(0, Number(capacity) - occupied) : "—"} cupos disponibles{!edit && " al publicar"}</p>
                    <p className="mt-2 text-xs">Cada reserva ocupa una plaza. Los cupos disponibles se calculan automáticamente; no se editan por separado.</p>
                    <p className="mt-1 text-xs">Vista previa. Al guardar revisaremos que no choque con otros horarios o reservas.</p>
                    {!validEnd && <p className="mt-2 font-semibold">La sesión debe tener una duración válida y terminar dentro del mismo día.</p>}
                    {occupied > 0 && <p className="mt-2 font-semibold">Esta sesión ya tiene reservas. No se puede cambiar su configuración hasta resolverlas.</p>}
                </section>}
                {!group && <section aria-label="Resumen de disponibilidad" aria-live="polite" className="min-w-0 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm break-words text-brand-950">
                    <h3 className="font-bold">Resumen de disponibilidad</h3>
                    <p>{service?.name ?? "Selecciona un servicio"} · {venue?.name ?? "Selecciona un lugar activo"}</p>
                    <p>{dates.length} {dates.length === 1 ? "fecha seleccionada" : "fechas seleccionadas"} · {service?.durationMinutes ?? "—"} min por cita · Hora de Costa Rica</p>
                    <p>{excludedAll ? "Selecciona al menos una fecha en Ajustar fechas del rango para continuar." : (rangeActive && rangeSelection.error) || preview?.error || `${preview?.turns ?? 0} ${preview?.turns === 1 ? "turno previsto" : "turnos previstos"} antes de verificar conflictos y reservas.`}</p>
                    <p className="mt-2 text-xs">{replace ? "Reemplaza el horario habitual de todo el negocio en estas fechas. Conserva las reservas y otros horarios personalizados." : "Agrega estos horarios al horario habitual, sin sustituirlo."}</p>
                    {occupied > 0 && <p className="mt-2 font-semibold">No se puede modificar esta disponibilidad mientras tenga reservas activas.</p>}
                </section>}
                {(hasWeekly || replace) && <label className="block text-sm font-semibold">Horario habitual de esas fechas
                    <select className={field} value={replace ? "replace" : "add"} onChange={event => setReplace(event.target.value === "replace")}>
                        <option value="add">Agregar horarios</option>
                        <option value="replace">Reemplazar el horario habitual de esas fechas</option>
                    </select>
                    {replace && <span className="mt-1 block text-xs font-normal text-neutral-600">Se aplica a todo el negocio. Las reservas existentes y los otros horarios personalizados se conservan.</span>}
                </label>}
                <div className="flex flex-wrap gap-2">
                    <button ref={saveButton} className={panelPrimary} disabled={(group && (!validCapacity || !validEnd || occupied > 0)) || !dates.length || !serviceId || !venues.some(venue => venue.id === venueId && venue.state)}>{busy ? "Guardando…" : group ? "Guardar evento" : "Guardar disponibilidad"}</button>
                    <button type="button" className={panelSecondary} onClick={onClose}>Cancelar</button>
                </div>
            </fieldset>
            {review && <section aria-labelledby={reviewId} className="min-w-0 space-y-3 rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm break-words text-brand-950 sm:p-4">
                <h3 id={reviewId} ref={reviewTitle} tabIndex={-1} className="font-bold focus-visible:outline-2 focus-visible:outline-brand-600">Revisa antes de publicar</h3>
                <p className="font-semibold">{review.serviceName} · {review.venueName}</p>
                <p>{review.payload.dates.length} {review.payload.dates.length === 1 ? "fecha" : "fechas"} · {review.turns} turnos previstos · Hora de Costa Rica</p>
                <p>{review.payload.mode === "EXACT" ? "Horas de inicio" : "Intervalos de atención"}: {review.payload.hours.map(hour => hour.end ? `${hour.start} – ${hour.end}` : hour.start).join(" · ")}</p>
                <details>
                    <summary className="min-h-11 cursor-pointer py-3 font-semibold">Ver todas las fechas que se publicarán</summary>
                    <ul className="grid gap-1 sm:grid-cols-2">{review.payload.dates.map(day => <li key={day}>{selectedDate.format(parseDay(day)!)}</li>)}</ul>
                </details>
                <p className={review.payload.replacesWeekly ? "font-semibold text-warning-950" : ""}>{review.payload.replacesWeekly
                    ? "Reemplazará el horario habitual de todo el negocio únicamente en estas fechas. Las reservas y otros horarios personalizados se conservan."
                    : "Agregará estos horarios sin reemplazar el horario habitual."}</p>
                <p>Vista previa, sin publicar todavía. El servidor comprobará permisos, conflictos y reservas al confirmar; los turnos previstos no garantizan cupos libres.</p>
                <div className="flex flex-wrap gap-2">
                    <button type="button" className={panelSecondary} disabled={busy} onClick={returnToDraft}>Volver a editar</button>
                    <button type="button" className={panelPrimary} disabled={busy} onClick={() => publish(review.payload)}>{busy ? "Publicando…" : "Confirmar publicación"}</button>
                </div>
            </section>}
            {error && <p id={errorId} ref={errorRef} tabIndex={-1} role="alert" className="mt-3 rounded-lg border border-danger-200 bg-danger-50 p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{error}</p>}
        </form>
    );
}
