import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import { apiDelete, apiPost, apiPut } from "@/app/lib/api/client";
import { calendarDate, maxDuration, parseDay } from "@/app/lib/calendar";
import type { AvailabilityEntry, Hours, ScheduleMode, Venue } from "@/app/lib/flexible-schedule";
import type { Service } from "./business-catalogs";
import { panelPrimary, panelSecondary } from "./panel-styles";
import { action, daysOfWeek, field, firstHours, HoursFields, IconField, inlineField, ServicePicker, VenuePicker } from "./schedule-controls";
import ConfirmDialog from "./ConfirmDialog";
import { groupSessionPreview } from "./group-session-form";
import { describeWeek, weeklyHoursError } from "./weekly-schedule-form";
import { datedRangeSelection, datedSchedulePreview, periodPresets, rangeWeekdays, shortRange } from "./dated-schedule-form";
import WeeklyHoursGrid, { weeklyColumns } from "./WeeklyHoursGrid";
import { dayRangeText, spokenHours, spokenTime } from "./schedule-block-form";

const selectedDate = new Intl.DateTimeFormat("es-CR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const toMinutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
/** El número se ve siempre: relleno en el paso que se está usando y en blanco en los demás. */
function StepNumber({ children, active }: { children: string; active: boolean }) {
    return <><span className={`mr-2 inline-grid size-7 place-items-center rounded-full align-middle text-sm font-bold ${active ? "bg-brand text-white" : "bg-white text-brand-800 ring-1 ring-inset ring-brand-300"}`}>{children}</span><span className="sr-only">. </span></>;
}
const stepTitle = "shrink-0 rounded font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700";

export const choice = "inline-flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-xl bg-neutral-100 px-4 py-2 text-sm font-semibold text-neutral-800 transition-colors hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 aria-pressed:bg-brand aria-pressed:text-white lg:min-h-10 xl:flex-none";
/** Cada paso tiene su tono; el que se está usando lleva borde grueso y su número relleno. */
const panel = (tone: string, active: boolean, space = "p-3 sm:p-4 xl:p-5") => `relative min-w-0 rounded-2xl max-sm:-mx-2 ${space} ${tone} ${active ? "ring-2 ring-brand" : "ring-1 ring-line/60"}`;
const pressed = "transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700";
const periodChoice = `inline-flex min-h-11 items-center rounded-full border border-line bg-white px-3.5 text-sm font-medium text-neutral-800 hover:border-brand-300 hover:bg-brand-50 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white xl:min-h-9 xl:w-full xl:justify-between xl:gap-2 xl:rounded-none xl:border-0 xl:px-3 ${pressed} xl:focus-visible:-outline-offset-2`;
const wayChoice = `min-h-11 min-w-0 rounded-lg px-1 text-sm font-semibold text-neutral-700 hover:text-ink aria-pressed:bg-white aria-pressed:text-brand-800 aria-pressed:shadow-sm xl:min-h-9 ${pressed}`;
/** Desde y Hasta: la casilla con borde petróleo es la que llena el próximo toque. */
const rangeEnd = (next: boolean) => `flex min-h-14 min-w-0 flex-col justify-center rounded-xl border bg-white px-3 py-1.5 text-left leading-tight disabled:cursor-default ${pressed} ${next ? "border-brand ring-1 ring-brand" : "border-line enabled:hover:border-brand-300"}`;
/** El borde y el fondo los pone el panel de la pestaña. */
const inPanel = "min-w-0 p-4 sm:p-5";
export const saveBar = "sticky bottom-0 z-20 md:-bottom-6 lg:-bottom-8 -mx-4 -mb-4 space-y-3 rounded-b-card border-t border-line bg-white px-4 py-3 shadow-[0_-10px_24px_-18px_rgb(16_40_45/0.35)] sm:-mx-5 sm:-mb-5 sm:px-5";
const weekdayChoice = "h-11 max-w-14 min-w-9 flex-1 rounded-full xl:size-10 xl:flex-none border border-line bg-white text-sm font-semibold text-neutral-500 line-through transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 aria-pressed:border-success-300 aria-pressed:bg-success-100 aria-pressed:text-success-900 aria-pressed:no-underline";

export type WeeklyRow = {
    id: number; venueId: number | null; managed?: boolean; weekDay: string; startTime: string; endTime: string; service: { id: number; name: string };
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

/** La semana calculada, para leer de un vistazo lo que se marca en el calendario. */
function WeekOverview({ week, services, venue }: { week: ReturnType<typeof describeWeek>; services: string; venue?: string }) {
    const icon = "mt-0.5 size-4 shrink-0 text-brand-700";
    return <aside aria-labelledby="week-overview" className="min-w-0 rounded-2xl border border-line bg-white p-4 text-sm text-ink xl:sticky xl:top-4">
        <h3 id="week-overview" className="text-base font-semibold">Resumen semanal</h3>
        <dl className="mt-3 grid grid-cols-2 gap-3 border-b border-line pb-3">
            {[["Horas por semana", week.hours], ["Días abiertos", `${week.openDays} de 7`]].map(([name, value]) => <div key={name} className="flex min-w-0 flex-col-reverse justify-end">
                <dt className="text-xs text-neutral-600">{name}</dt><dd className="text-xl font-bold tracking-tight tabular-nums">{value}</dd></div>)}
        </dl>
        <ul aria-label="Horario de cada día" className="my-2 divide-y divide-line/60">
            {week.days.map(day => <li key={day.key} className="flex items-baseline justify-between gap-3 py-1.5">
                <span className={day.hours ? "font-medium" : "text-neutral-500"}>{day.label}</span>
                {day.hours ? <span className="min-w-0 text-right text-[13px] tabular-nums"><span className="whitespace-nowrap">{day.hours}</span>
                    {day.breaks.map(pause => <span key={pause} className="block text-xs text-neutral-600">Pausa <span className="whitespace-nowrap">{pause}</span></span>)}</span>
                    : <span className="rounded-full bg-neutral-100 px-2 text-xs leading-5 font-medium text-neutral-600">Cerrado</span>}
            </li>)}
        </ul>
        <ul aria-label="Servicio y lugar del horario" className="space-y-2 border-t border-line pt-3 break-words">
            <li className="flex items-start gap-2"><AppIcon name="services" className={icon} /><span className="min-w-0">{services}</span></li>
            <li className="flex items-start gap-2"><AppIcon name="location" className={icon} /><span className="min-w-0">{venue ?? "Sin lugar definido"}</span></li>
        </ul>
    </aside>;
}

export function WeeklyEditor({ endpoint, venueEndpoint, services, venues, onAddVenue, onSave, onClose, onRemove, rows, replaces = false, onDraftStateChange }: EditorProps & { rows: WeeklyRow[]; /** El horario guardado se eliminó. */ onRemove: () => void; /** Al guardar sustituye los horarios por servicio anteriores. */ replaces?: boolean; onDraftStateChange?: (state: { dirty: boolean; busy: boolean }) => void }) {
    const initial = weeklyDays(rows);
    const editing = rows.length > 0 || replaces;
    const [days, setDays] = useState<Record<string, Hours[]>>(Object.keys(initial).length ? initial
        : Object.fromEntries(daysOfWeek.slice(0, 5).map(([day]) => [day, firstHours])));
    const [venueId, setVenueId] = useState(rows[0]?.venueId ?? 0);
    const [serviceIds, setServiceIds] = useState([...new Set(rows.map(row => row.service.id))]);
    const [presetConfirmation, setPresetConfirmation] = useState(false);
    const [removing, setRemoving] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const missingId = useId(), basicsId = useId();
    // Servicio y lugar son opcionales, igual que en «Agregar fechas»: sin elegirlos vale para todos y sin lugar.
    const inactiveVenue = venueId !== 0 && !venues.some(venue => venue.id === venueId && venue.state);
    const [basicsOpen, setBasicsOpen] = useState(inactiveVenue);
    // Todo lo que se lee de la semana sale de aquí.
    const week = describeWeek(days);
    const missing = !week.openDays ? "marca al menos una hora"
        : !services.length ? "agrega un servicio en la sección Servicios"
        : inactiveVenue ? "cambia el lugar, porque está inactivo" : "";
    const errorRef = useRef<HTMLParagraphElement>(null);
    const submitting = useRef(false);
    // Comparamos con el estado inicial para avisar antes de perder cambios sin guardar.
    const weeklyDraft = JSON.stringify({ days: daysOfWeek.map(([day]) => days[day] ?? []), venueId, serviceIds });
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
    const everyService = !selectedServices.length || selectedServices.length === services.length;
    const serviceDuration = everyService ? Math.min(...services.map(service => service.durationMinutes)) : Math.max(...selectedServices.map(service => service.durationMinutes));
    const servicesText = everyService ? "Todos tus servicios" : selectedServices.map(service => service.name).join(", ");
    const venue = venues.find(item => item.id === venueId && item.state);
    function reportError(message: string) {
        setError(message);
        requestAnimationFrame(() => errorRef.current?.focus());
    }

    // El atajo solo prepara el borrador. El lugar y los servicios se conservan; publicar requiere Guardar.
    function applyWeekPreset() {
        setDays(Object.fromEntries(daysOfWeek.slice(0, 5).map(([day]) => [day, [{ start: "08:00", end: "17:00" }]])));
        setPresetConfirmation(false);
    }

    async function save(event: FormEvent) {
        event.preventDefault();
        if (submitting.current) return;
        setError("");
        if (missing) { reportError(`Para guardar, ${missing}.`); return; }
        const schedule = daysOfWeek.filter(([day]) => days[day]?.length).map(([weekDay]) => ({ weekDay, hours: days[weekDay] }));
        const validation = weeklyHoursError(schedule, serviceDuration);
        if (validation) { reportError(validation); return; }
        submitting.current = true;
        setBusy(true);
        try {
            const result = await apiPut(endpoint, { venueId: venueId || null, serviceIds: everyService ? null : selectedServices.map(service => service.id), days: schedule });
            if (result.ok) onSave();
            else reportError(result.message);
        } finally {
            submitting.current = false;
            setBusy(false);
        }
    }

    return (
        <form method="post" onSubmit={save} className={inPanel} aria-label="Configurar horario habitual" aria-busy={busy}>
            <fieldset disabled={busy} className="min-w-0 space-y-3 [&_button]:scroll-mb-32">
                <legend className="mb-2 text-xl font-bold tracking-tight">{editing ? "Editar horario habitual" : "Horario habitual"}</legend>
                <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_17rem]">
                <div className="min-w-0 space-y-4">
                <p className="text-sm text-neutral-600">{editing && "Estás cambiando el horario que ya tienes. "}Se repite todas las semanas, en todos los meses, hasta que lo cambies. Para fechas distintas usa «Agregar fechas»; para vacaciones, «Bloquear tiempo».{replaces && " Al guardar, reemplaza el horario actual de esos servicios."}</p>
                <section aria-labelledby={`${basicsId}-title`} className="rounded-2xl bg-brand-50 px-3 py-1.5 ring-1 ring-line/60 sm:px-4">
                    <div className="flex min-h-11 flex-wrap items-center gap-x-4">
                        <h3 id={`${basicsId}-title`} className="font-semibold max-sm:min-w-0 max-sm:flex-1">Servicio y lugar<span className="text-sm font-normal text-neutral-600 max-sm:sr-only"> (opcional)</span></h3>
                        {!basicsOpen && <p id={basicsId} className="min-w-0 flex-1 text-sm break-words text-neutral-700 max-sm:order-last max-sm:basis-full max-sm:pb-1.5">{servicesText}{venue ? ` · ${venue.name}` : ", sin lugar definido"}</p>}
                        <button type="button" className={`${action} ml-auto min-h-11 lg:min-h-10`} aria-expanded={basicsOpen} aria-label={basicsOpen ? "Cerrar servicio y lugar" : "Cambiar servicio y lugar"} aria-describedby={basicsOpen ? undefined : basicsId} onClick={() => setBasicsOpen(!basicsOpen)}>
                            {!basicsOpen && <AppIcon name="edit" className="size-4 shrink-0" />}{basicsOpen ? "Listo" : "Cambiar"}</button>
                        {basicsOpen && <div className="grid min-w-0 basis-full gap-x-5 gap-y-3 pt-1 pb-2.5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                            <ServicePicker services={services} value={serviceIds} onChange={setServiceIds} />
                            <VenuePicker optional endpoint={venueEndpoint} venues={venues} value={venueId} onChange={setVenueId} onAdd={onAddVenue} />
                        </div>}
                    </div>
                </section>
                {presetConfirmation && <div role="group" aria-label="Reemplazar horario del borrador" className="flex flex-wrap items-center gap-3 rounded-2xl bg-warning-50 p-3">
                    <p className="min-w-0 flex-1 basis-64 text-sm text-warning-950">¿Cambiar las horas marcadas por lunes a viernes, 8:00 am a 5:00 pm? Nada se publica hasta que guardes.</p>
                    <div className="flex flex-wrap gap-2"><button type="button" className={panelSecondary} onClick={() => setPresetConfirmation(false)}>Conservar mis horas</button><button type="button" className={panelPrimary} onClick={applyWeekPreset}>Cambiar horas</button></div>
                </div>}
                <div>
                <WeeklyHoursGrid heading={<h3 className="text-lg font-semibold tracking-tight">Tu semana</h3>} columns={weeklyColumns(days)} maxRanges={2} disabled={busy} onChange={changes => setDays(current => ({ ...current, ...changes }))}
                    actions={<><button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-danger-700 hover:bg-danger-50 focus-visible:outline-2 focus-visible:outline-danger-700 disabled:opacity-50 lg:min-h-10" disabled={!editing && !week.openDays}
                        onClick={() => { setPresetConfirmation(false); if (editing) setRemoving(true); else setDays({}); }}>{editing && <AppIcon name="remove" className="size-4 shrink-0" />}{editing ? "Eliminar horario" : "Limpiar horas"}</button><button type="button" aria-label="Usar lunes a viernes, 8:00 am a 5:00 pm" title="Lunes a viernes, 8:00 am a 5:00 pm" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-semibold text-ink hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50 lg:min-h-10" onClick={() => { if (weeklyDirty || rows.length) setPresetConfirmation(true); else applyWeekPreset(); }}><AppIcon name="calendar" className="size-4 shrink-0 text-brand-700" />Usar lunes a viernes</button></>} />
                </div>
                </div>
                <WeekOverview week={week} venue={venue?.name}
                    services={servicesText} />
                </div>
                <div className={saveBar}>
                    {error && <p ref={errorRef} tabIndex={-1} role="alert" className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{error}</p>}
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                        {/* Alto fijo: no cambia con las horas ni al aparecer el aviso. */}
                        <div className="flex min-h-10 min-w-0 flex-1 basis-60 flex-col justify-center text-sm">
                            <p className="font-semibold text-neutral-900">{week.openDays} {week.openDays === 1 ? "día" : "días"} · {week.hours} por semana</p>
                            <p id={missingId} role="status" className={`text-xs ${missing ? "text-warning-800" : "text-neutral-600"}`}>{missing ? `Para guardar, ${missing}.` : weeklyDirty && <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2 rounded-full bg-warning-400" />Cambios sin guardar</span>}</p>
                        </div>
                        <div className="flex gap-2 max-sm:w-full">
                            <button type="button" className={panelSecondary} onClick={onClose}>Cancelar</button>
                            <button className={`${panelPrimary} max-sm:flex-1`} disabled={Boolean(missing)} aria-describedby={missing ? missingId : undefined}>{!busy && <AppIcon name="success" className="size-4 shrink-0 stroke-[2.5]" />}{busy ? "Guardando…" : "Guardar horario"}</button>
                        </div>
                    </div>
                </div>
            </fieldset>
            {removing && <ConfirmDialog look="warning" title="¿Eliminar tu horario habitual?" icon="remove" action="Eliminar horario" busyAction="Eliminando…" danger
                request={() => apiDelete(endpoint)} onClose={() => setRemoving(false)} onDone={onRemove}>
                <p>Se quitan las horas de todos los días y de todos tus servicios. Tus clientes no podrán reservar en ellas hasta que configures otro horario.</p>
                <p className="text-neutral-600">Tus citas, las fechas que agregaste y los bloqueos se conservan.</p>
            </ConfirmDialog>}
        </form>
    );
}

function ReviewDates({ dates }: { dates: string[] }) {
    return <ul aria-label="Fechas" className="flex flex-wrap justify-center gap-1.5 text-sm">
        {dates.map(day => <li key={day} className="rounded-full border border-line bg-white px-2.5 py-1">{selectedDate.format(parseDay(day)!)}</li>)}
    </ul>;
}

export function DatedEditor({ endpoint, venueEndpoint, services, venues, onAddVenue, onSave, onClose,
    entry, edit, initialMode, calendar, onShowDay, hasWeekly, onDraftStateChange }: EditorProps & {
    entry?: AvailabilityEntry; edit: boolean; initialMode: ScheduleMode; hasWeekly: boolean;
    calendar: (dates: string[], onDay: (day: string) => void) => ReactNode;
    /** Lleva el calendario al mes del período elegido. */ onShowDay?: (day: string) => void;
    onDraftStateChange?: (state: { dirty: boolean; busy: boolean }) => void;
}) {
    const mode = entry?.mode ?? initialMode;
    // Sin servicio, las horas valen para todos; sin lugar, se reservan sin indicarlo.
    const open = mode === "INTERVALS" && !edit;
    const [dates, setDates] = useState<string[]>(edit && entry ? [entry.date] : []);
    // Con un período elegido, los días de la semana se quitan o devuelven en bloque.
    const [period, setPeriod] = useState<{ label: string; start: string; end: string } | null>(null);
    const [closedWeekdays, setClosedWeekdays] = useState<number[]>([]);
    // Primero se ofrece inicio y fin; los días sueltos se tocan uno por uno, como suele repetirse un evento grupal.
    const [way, setWay] = useState<"range" | "loose">(initialMode === "GROUP" ? "loose" : "range");
    const [periodError, setPeriodError] = useState("");
    const [hours, setHours] = useState(entry?.hours ?? (initialMode === "GROUP" ? [{ start: "15:00" }] : firstHours));
    const [serviceId, setServiceId] = useState(entry?.service.id ?? (open ? 0 : services.length === 1 ? services[0].id : 0));
    const [venueId, setVenueId] = useState(entry?.venue.id ?? (open ? 0 : venues.find(venue => venue.state)?.id ?? 0));
    const [durationMinutes, setDuration] = useState(String(entry?.durationMinutes ?? services.find(service => service.id === serviceId)?.durationMinutes ?? 60));
    const [capacity, setCapacity] = useState(String(entry?.capacity ?? 15));
    const [replace, setReplace] = useState(entry?.replacesWeekly ?? false);
    const [review, setReview] = useState<{
        payload: { id?: number; serviceId: number | null; venueId: number | null; dates: string[]; mode: ScheduleMode; hours: Hours[]; durationMinutes: number; capacity: number; replacesWeekly: boolean };
        serviceName: string; venueName: string; /** Sin servicio, cada uno corta sus turnos. */ turns: number | null;
    } | null>(null);
    const saveButton = useRef<HTMLButtonElement>(null);
    const reviewId = useId();
    // En pantallas angostas los días y las horas son dos pasos; en las anchas se ven juntos.
    const [step, setStep] = useState<"days" | "hours">("days");
    // Paso que la persona está usando; hasta que toque uno, el que sigue.
    const [touched, setTouched] = useState<1 | 2 | 3 | null>(null);
    const form = useRef<HTMLFormElement>(null);
    const [basicsOpen, setBasicsOpen] = useState(false);
    const basicsId = useId();
    const daysTitle = useRef<HTMLHeadingElement>(null);
    const hoursTitle = useRef<HTMLHeadingElement>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const draft = JSON.stringify({ mode, dates: [...dates].sort(), hours, serviceId, venueId, durationMinutes, capacity, replace });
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
    // Sin servicio basta con que las horas alcancen para el más corto.
    const shortest = Math.min(...services.map(item => item.durationMinutes));
    const preview = !group ? datedSchedulePreview(dates, mode, hours, service?.durationMinutes ?? (open && services.length ? shortest : 0)) : null;
    // Un evento grupal puede repetirse a la misma hora: cada día tiene sus propios cupos.
    const groupError = group && dates.length && validEnd ? datedSchedulePreview(dates, "EXACT", hours, Number(durationMinutes)).error : "";
    const single = edit;
    const today = calendarDate(new Date());
    const presets = periodPresets(today, datedSchedulePreview([today], mode === "INTERVALS" ? "INTERVALS" : "EXACT", hours, (group ? validEnd && Number(durationMinutes) : service?.durationMinutes) || 30).error !== "");
    const sortedDates = [...dates].sort();
    // Quitar un día de la orilla no cambia el período elegido.
    const rangeStart = period?.start ?? sortedDates[0], rangeLast = period?.end ?? sortedDates.at(-1)!;

    function choosePeriod(next: { label: string; start: string; end: string }) {
        const open = rangeWeekdays.map(day => day.value).filter(day => !closedWeekdays.includes(day));
        const selection = datedRangeSelection(next.start, next.end, new Date(), next.start === next.end ? undefined : open);
        setPeriodError(selection.error);
        if (selection.error) return;
        setWay("range");
        setPeriod(next);
        setDates(selection.dates);
    }

    function pickDay(day: string) {
        setPeriodError("");
        if (single) { setDates([day]); return; }
        if (way === "loose") { setDates(current => current.includes(day) ? current.filter(date => date !== day) : [...current, day]); return; }
        // Un día solo ya vale; el segundo toque lo convierte en un período.
        const first = dates.length === 1 && (!period || period.start === period.end) ? dates[0] : "";
        if (first && first !== day) { choosePeriod({ label: "", start: day < first ? day : first, end: day < first ? first : day }); return; }
        const next = dates.includes(day) ? dates.filter(date => date !== day) : [...dates, day];
        if (next.length) setDates(next);
        else clearDates();
    }

    function chooseWay(next: "range" | "loose") {
        if (next === way) return;
        const kept = dates.length === 1 || next === "loose" ? dates : [];
        clearDates();
        setDates(kept);
        setWay(next);
    }

    /** Conserva el inicio y espera otro último día. */
    function changeEnd() {
        const start = rangeStart;
        setPeriod(null);
        setPeriodError("");
        setDates([start]);
    }

    function toggleWeekday(value: number) {
        if (!period) return;
        const closing = !closedWeekdays.includes(value);
        setClosedWeekdays(closing ? [...closedWeekdays, value] : closedWeekdays.filter(day => day !== value));
        setDates(closing ? dates.filter(day => parseDay(day)!.getUTCDay() !== value)
            : [...new Set([...dates, ...datedRangeSelection(period.start, period.end, new Date(), [value]).dates])]);
    }

    function clearDates() {
        setDates([]);
        setPeriod(null);
        setClosedWeekdays([]);
        setPeriodError("");
    }

    const oneDay = !single && way === "range" && dates.length === 1;
    const daysHelp = single ? "Toca un día del calendario." : way === "loose" ? group ? "Toca uno o varios días. Se repite a la misma hora." : "Toca cada día que quieras abrir."
        : !dates.length ? "Toca el primer día y luego el último." : oneDay ? "Toca el último día, o sigue si es solo ese." : "Toca un día para quitarlo o volver a ponerlo.";
    const daysText = !dates.length ? single ? "Elige una fecha en el calendario." : way === "loose" ? group ? "Toca los días del evento." : "Toca los días que quieras abrir." : "Toca el primer día y luego el último."
        : single ? `${dayRangeText(dates[0], dates[0])[0].toUpperCase()}${dayRangeText(dates[0], dates[0]).slice(1)}`
        : `${dates.length} ${dates.length === 1 ? "día" : "días"}: ${dayRangeText(sortedDates[0], sortedDates.at(-1)!)}`;
    const hoursText = group ? endTime && `${spokenTime(toMinutes(hours[0].start))} a ${spokenTime(toMinutes(endTime))}`
        : hours.filter(hour => hour.start).map(hour => hour.end ? `${spokenTime(toMinutes(hour.start))} a ${spokenTime(toMinutes(hour.end))}` : spokenTime(toMinutes(hour.start))).join(", ").replace(/, ([^,]*)$/, " y $1");
    const basics = !services.length ? "Crea un servicio en Servicios antes de publicar." : open ? "" : !service ? "Falta elegir un servicio." : !venue ? venues.some(item => item.state) ? "Falta elegir un lugar de atención." : "Falta agregar un lugar de atención." : "";
    const detail = occupied > 0 ? "Ya tiene reservas: no se puede cambiar hasta resolverlas." : basics || (!dates.length ? "Falta elegir los días." : group
        ? !validStart ? "Falta la hora de inicio." : !validDuration ? `La duración va de 1 a ${maxDuration} minutos.` : !validEnd ? "La sesión debe terminar el mismo día." : !validCapacity ? "Indica cuántas personas caben."
            : groupError || `${durationMinutes} min · ${capacity} ${Number(capacity) === 1 ? "cupo" : "cupos"}${dates.length > 1 ? " por día" : ""}`
        : preview!.error || (!service ? `Para todos tus servicios${venue ? ` · ${venue.name}` : ""}` : `${preview!.turns} ${preview!.turns === 1 ? "turno previsto" : "turnos previstos"} de ${service.durationMinutes} min`));
    // La barra dice primero lo siguiente que hay que hacer.
    const chosenDays = dates.length > 0;
    const active = touched ?? (basics ? 1 : chosenDays ? 3 : 2);
    // Abrir el formulario enfoca el primer campo: eso no cuenta como entrar en ese paso.
    const stepProps = (number: 1 | 2 | 3) => ({
        "aria-current": active === number ? "step" as const : undefined,
        onPointerDownCapture: () => setTouched(number), onKeyUpCapture: () => setTouched(number)
    });
    const headline = basics && !chosenDays ? basics : daysText;
    const ready = chosenDays && !basics && occupied === 0 && (group ? validStart && validDuration && validEnd && validCapacity && !groupError : !preview?.error);
    const nextStep = occupied > 0 || chosenDays ? `${ready ? "Listo para guardar · " : ""}${detail}` : headline === basics ? "Paso 1 de 3" : basics || (single ? "Falta elegir la fecha." : "Falta elegir los días.");
    const weeklyNote = !group && !basics && dates.length && !preview?.error && !occupied ? replace ? " · Reemplaza tu horario habitual en todo el negocio" : hasWeekly ? " · Se suma a tu horario habitual" : "" : "";

    function showStep(next: "days" | "hours") {
        setStep(next);
        setTouched(next === "hours" ? 3 : 2);
        requestAnimationFrame(() => {
            (next === "hours" ? hoursTitle : daysTitle).current?.focus({ preventScroll: true });
            form.current?.scrollIntoView?.({ block: "start" });
        });
    }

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
        submitting.current = true;
        onDraftStateChange?.({ dirty, busy: true });
        setBusy(true);
        setError("");
        let saved = false;
        try {
            const result = await (edit ? apiPut : apiPost)(endpoint, payload);
            if (result.ok) { saved = true; onSave(); }
            // Con la revisión abierta, el motivo se muestra en esa ventana.
            else if (!review) reportDatedError(result.message);
            return result;
        } finally {
            submitting.current = false;
            onDraftStateChange?.({ dirty: !saved && dirty, busy: false });
            setBusy(false);
        }
    }

    async function save(event: FormEvent) {
        event.preventDefault();
        if (submitting.current || review) return;
        if (group && (!dates.length || !service || !venue)) {
            setError("Selecciona un servicio, un lugar activo y al menos una fecha para el evento.");
            return;
        }
        if (occupied > 0) {
            reportDatedError("Esta disponibilidad ya tiene reservas. Resuélvelas antes de modificar su configuración.");
            return;
        }
        const missing = !open && (!service || !venue);
        if (!group && (missing || preview?.error)) {
            reportDatedError(missing ? "Selecciona un servicio y un lugar activo de este negocio." : preview!.error);
            return;
        }
        if (group && (!validDuration || !validCapacity || !validEnd)) {
            setError(!validStart ? "Indica una hora de inicio válida." : !validDuration ? "La duración debe ser un número entero de 1 a 480 minutos." :
                !validCapacity ? "La capacidad debe ser un número entero de 1 a 2147483647 personas." : "La sesión debe terminar dentro del mismo día.");
            return;
        }
        setError("");
        const payload = {
            id: entry?.id, serviceId: service?.id ?? null, venueId: venue?.id ?? null, dates: [...dates].sort(), mode, hours: hours.map(hour => ({ ...hour })),
            durationMinutes: Number(durationMinutes), capacity: Number(capacity), replacesWeekly: replace
        };
        if (groupError) { reportDatedError(groupError); return; }
        if (dates.length > 1 || (!group && replace)) {
            setReview({ payload, serviceName: service?.name ?? "Todos tus servicios", venueName: venue?.name ?? "Sin lugar definido", turns: preview && service ? preview.turns : null });
            return;
        }
        await publish(payload);
    }

    const errorMessage = <p id={errorId} ref={errorRef} tabIndex={-1} role="alert" className="mt-3 rounded-lg border border-danger-200 bg-danger-50 p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{error}</p>;
    const hoursHeading = <h3 id={`${reviewId}-hours`} ref={hoursTitle} tabIndex={-1} className={stepTitle}><StepNumber active={active === 3}>3</StepNumber>{group ? "Elige la hora y los cupos" : "Marca las horas"}</h3>;
    return (
        <form ref={form} onSubmit={save} className={`${inPanel} scroll-mt-4`} aria-label="Configurar horario personalizado" aria-busy={busy}>
            <fieldset disabled={busy} className="min-w-0 space-y-4 [&_button]:scroll-mb-32 [&_input]:scroll-mb-32">
                {/* Al crear, la pestaña ya dice el título. */}
                <legend className={edit || entry ? "mb-3 text-xl font-bold tracking-tight" : "sr-only"}>{edit ? "Editar disponibilidad" : entry ? "Duplicar disponibilidad" : group ? "Nuevo evento grupal" : "Agregar fechas"}</legend>
                {group && !services.length && <p role="status" className="text-sm text-neutral-600">Crea un servicio en Catálogos y servicios antes de publicar una sesión grupal.</p>}
                <section aria-labelledby={`${reviewId}-basics`} {...stepProps(1)} className={`${panel("bg-brand-50", active === 1, "px-3 py-1.5 sm:px-4 xl:px-5")} ${step === "hours" ? "max-lg:hidden" : ""}`}>
                    <div className={`flex min-h-11 flex-wrap items-center gap-x-4 ${open ? "" : "xl:flex-nowrap"}`}>
                    <h3 id={`${reviewId}-basics`} className={`${stepTitle} max-sm:min-w-0 max-sm:flex-1`}><StepNumber active={active === 1}>1</StepNumber>{open ? "Servicio y lugar" : "Elige servicio y lugar"}{open && <span className="max-sm:sr-only text-sm font-normal tracking-normal text-neutral-600"> (opcional)</span>}</h3>
                    {/* Casi nadie lo cambia: queda en una línea y las listas se abren solo si hacen falta. */}
                    {open && <>{!basicsOpen && <p id={basicsId} className="min-w-0 flex-1 text-sm break-words text-neutral-700 max-sm:order-last max-sm:basis-full max-sm:pb-1.5 max-sm:pl-9">{service ? service.name : "Todos tus servicios"}{venue ? ` · ${venue.name}` : ", sin lugar definido"}</p>}
                        <button type="button" className={`${action} ml-auto min-h-11 lg:min-h-10`} aria-expanded={basicsOpen} aria-label={basicsOpen ? "Cerrar servicio y lugar" : "Cambiar servicio y lugar"} aria-describedby={basicsOpen ? undefined : basicsId} onClick={() => setBasicsOpen(!basicsOpen)}>
                            {!basicsOpen && <AppIcon name="edit" className="size-4 shrink-0" />}{basicsOpen ? "Listo" : "Cambiar"}</button></>}
                    {(!open || basicsOpen) && <div className={`grid min-w-0 basis-full gap-x-6 gap-y-2 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] ${open ? "pt-1 pb-2" : "max-xl:pt-1 max-xl:pb-2 xl:flex-1 xl:basis-0"}`}>
                    <label className={inlineField}><span className="max-sm:w-16">Servicio</span>
                        <IconField icon="services" inline><select required={!open} className={`${field} pl-10`} value={serviceId || ""} onChange={event => {
                            const id = Number(event.target.value);
                            setServiceId(id);
                            setDuration(String(services.find(service => service.id === id)?.durationMinutes ?? 60));
                        }}>
                            <option value="">{open ? "Sin servicio definido" : "Selecciona un servicio"}</option>
                            {services.map(service => <option key={service.id} value={service.id}>{service.name}</option>)}
                        </select></IconField>
                    </label>
                    <VenuePicker inline optional={open} endpoint={venueEndpoint} venues={venues} value={venueId} onChange={setVenueId} onAdd={onAddVenue} />
                    </div>}
                    </div>
                </section>
                <div className={`grid gap-4 lg:grid-cols-2 ${single ? "" : "xl:grid-cols-[minmax(0,8fr)_minmax(0,5fr)]"}`}>
                    <section aria-labelledby={`${reviewId}-days`} {...stepProps(2)} className={`${panel("bg-warning-50/60", active === 2)} ${step === "hours" ? "max-lg:hidden" : ""}`}>
                        <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-0.5 lg:min-h-12">
                            <h3 id={`${reviewId}-days`} ref={daysTitle} tabIndex={-1} className={`${stepTitle} mr-auto`}><StepNumber active={active === 2}>2</StepNumber>{single ? "Elige la fecha" : "Elige los días"}</h3>
                            {!single && chosenDays && <button type="button" className="min-h-11 shrink-0 lg:min-h-7 rounded-lg px-1 text-sm font-semibold text-brand-800 hover:underline focus-visible:outline-2 focus-visible:outline-brand-700" onClick={clearDates}>Empezar de nuevo</button>}
                            <p className="w-full text-sm text-neutral-600">{daysHelp}</p>
                        </div>
                        <div className={single ? "" : "grid gap-3 xl:grid-cols-[14.5rem_minmax(0,1fr)] xl:grid-rows-[auto_1fr] xl:gap-x-4"}>
                            {!single && <div className="min-w-0 space-y-3">
                                <div role="group" aria-label="Cómo elegir los días" className="grid grid-cols-2 gap-1 rounded-xl bg-neutral-200/60 p-1">
                                    <button type="button" className={wayChoice} aria-pressed={way === "range"} onClick={() => chooseWay("range")}>Inicio y fin</button>
                                    <button type="button" className={wayChoice} aria-pressed={way === "loose"} onClick={() => chooseWay("loose")}>Días sueltos</button>
                                </div>
                                {way === "range" && <div role="group" aria-label="Inicio y fin elegidos" className="grid grid-cols-2 gap-2">
                                    <button type="button" className={rangeEnd(!dates.length)} disabled={!dates.length} onClick={clearDates}>
                                        <span className="text-xs text-neutral-600">Desde</span>
                                        <span className="text-sm font-semibold text-ink">{dates.length ? shortRange(rangeStart, rangeStart) : "Primer día"}</span>
                                    </button>
                                    <button type="button" className={rangeEnd(oneDay)} disabled={!dates.length || oneDay} onClick={changeEnd}>
                                        <span className="text-xs text-neutral-600">Hasta</span>
                                        <span className={`text-sm ${dates.length > 1 ? "font-semibold text-ink" : "text-neutral-700"}`}>{dates.length > 1 ? shortRange(rangeLast, rangeLast) : oneDay ? "Solo ese día" : "Último día"}</span>
                                    </button>
                                </div>}
                            </div>}
                            <div className={single ? "min-w-0" : "min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1"}>
                                {calendar(dates, pickDay)}
                                {!single && period && period.start < period.end && <div role="group" aria-label={group ? "Días de la semana del evento" : "Días de la semana que atiendes"} className="mt-3">
                                    <p className="mb-1.5 text-sm text-neutral-700">{group ? "¿Algún día no hay evento?" : "¿Algún día no atiendes?"}</p>
                                    <div className="flex flex-wrap gap-1 xl:justify-between">
                                        {rangeWeekdays.map(day => <button key={day.value} type="button" aria-label={day.label} aria-pressed={!closedWeekdays.includes(day.value)} onClick={() => toggleWeekday(day.value)}
                                            className={weekdayChoice}>{day.label.slice(0, 3)}</button>)}
                                    </div>
                                </div>}
                            </div>
                            {!single && <div role="group" aria-labelledby={`${reviewId}-periods`} className="min-w-0">
                                <p id={`${reviewId}-periods`} className="mb-1.5 text-sm text-neutral-600">O usa un atajo</p>
                                <div className="flex flex-wrap gap-1.5 xl:block xl:divide-y xl:divide-line xl:overflow-hidden xl:rounded-xl xl:border xl:border-line xl:bg-white">
                                    {presets.flatMap(({ periods }) => periods).map((preset, index) => <button key={preset.label} type="button" className={periodChoice} aria-pressed={period?.label === preset.label}
                                        aria-labelledby={`${reviewId}-period-${index}`} aria-describedby={`${reviewId}-range-${index}`} onClick={() => { choosePeriod(preset); onShowDay?.(preset.start); }}>
                                        <span id={`${reviewId}-period-${index}`}>{preset.label}</span>
                                        <span id={`${reviewId}-range-${index}`} className="hidden text-xs font-normal opacity-80 xl:inline">{shortRange(preset.start, preset.end)}</span>
                                    </button>)}
                                </div>
                            </div>}
                        </div>
                        {periodError && <p role="alert" className="mt-3 rounded-lg bg-danger-50 p-3 text-sm text-danger-800">{periodError}</p>}
                    </section>
                    <section aria-labelledby={`${reviewId}-hours`} {...stepProps(3)} className={`${panel("bg-white", active === 3)} flex flex-col ${step === "days" ? "max-lg:hidden" : ""}`}>
                        {mode === "INTERVALS" ? <WeeklyHoursGrid heading={hoursHeading} soft={!chosenDays} shown={step} label="Horario de las fechas elegidas" columns={[{ key: "hours", label: "Fechas elegidas", short: "Atiendes", hours }]}
                            onChange={changes => setHours(changes.hours)} disabled={busy} />
                            : <><div className="mb-3">{hoursHeading}</div><HoursFields hours={hours} label={group ? "Horario del evento" : "Horas de inicio"}
                                invalid={group && !validStart} describedBy={group ? summaryId : undefined} limit={group ? 1 : undefined} onChange={setHours} /></>}
                        {!group && (hasWeekly || replace) && <label className="mt-2 flex min-h-9 cursor-pointer items-center gap-2.5 text-sm text-neutral-800">
                            <input type="checkbox" className="size-4 shrink-0 accent-brand" checked={replace} onChange={event => setReplace(event.target.checked)} />
                            Usar solo estas horas, sin mi horario habitual
                        </label>}
                        {group && <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            <label className="text-sm font-semibold">Duración (minutos)
                                <input required type="number" min={1} max={maxDuration} step={1} aria-invalid={!validDuration || undefined}
                                    aria-describedby={`${summaryId} ${durationHelpId}`} className={`${field} mt-1.5`} value={durationMinutes} onChange={event => setDuration(event.target.value)} />
                                <span id={durationHelpId} className="mt-1 block text-xs font-normal text-neutral-600">De 1 a {maxDuration} minutos.</span>
                            </label>
                            <label className="text-sm font-semibold">Capacidad máxima (personas)
                                <input required type="number" min={1} max={2147483647} step={1} aria-invalid={!validCapacity || undefined}
                                    aria-describedby={`${summaryId} ${capacityHelpId}`} className={`${field} mt-1.5`} value={capacity} onChange={event => setCapacity(event.target.value)} />
                                <span id={capacityHelpId} className="mt-1 block text-xs font-normal text-neutral-600">Cada reserva ocupa un cupo.</span>
                            </label>
                        </div>}
                    </section>
                </div>
                <div className={saveBar}>
                    {error && errorMessage}
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                        <div id={summaryId} role="status" className="min-w-0 flex-1 basis-60 text-sm break-words">
                            <p className="font-semibold text-neutral-900">{headline}{dates.length > 0 && hoursText && <span className={step === "days" ? "max-lg:hidden" : ""}> · {hoursText}</span>}</p>
                            <p className="text-neutral-600">{nextStep}<span className={replace ? "" : "max-sm:hidden"}>{weeklyNote}</span></p>
                        </div>
                        <div className="flex gap-2 max-sm:w-full">
                            <button type="button" className={`${panelSecondary} ${step === "hours" ? "max-lg:hidden" : ""}`} onClick={onClose}>Cancelar</button>
                            {step === "days"
                                ? <button type="button" className={`${panelPrimary} max-sm:flex-1 lg:hidden`} disabled={!dates.length || basics !== ""} onClick={() => showStep("hours")}>Seguir con las horas</button>
                                : <button type="button" className={`${panelSecondary} lg:hidden`} onClick={() => showStep("days")}>Cambiar días</button>}
                            <button ref={saveButton} className={`${panelPrimary} max-sm:flex-1 ${step === "days" ? "max-lg:hidden" : ""}`} disabled={(group && (!validCapacity || !validEnd || occupied > 0)) || !dates.length || basics !== ""}>{busy ? "Guardando…" : group ? dates.length > 1 ? "Guardar eventos" : "Guardar evento" : "Guardar disponibilidad"}</button>
                        </div>
                    </div>
                </div>
            </fieldset>
            {review && <ConfirmDialog role="dialog" look="info" cancel="Volver a editar"
                title={edit ? "¿Guardar los cambios?" : group ? "¿Publicar estos eventos?" : review.payload.dates.length === 1 ? "¿Publicar esta fecha?" : "¿Publicar estas fechas?"}
                action={edit ? "Guardar cambios" : "Publicar"} busyAction={edit ? "Guardando…" : "Publicando…"}
                request={() => publish(review.payload)} onClose={returnToDraft} onDone={() => {}}>
                <div className="space-y-2 rounded-lg bg-neutral-50 p-3 break-words">
                    <p className="font-semibold">{review.payload.mode === "GROUP" ? `Cada día, de ${hoursText}, con ${review.payload.capacity} ${review.payload.capacity === 1 ? "cupo" : "cupos"}` : review.payload.hours.map(hour => spokenHours(hour.start, hour.end)).join(" · ")}</p>
                    <p className="text-sm text-neutral-700">{review.serviceName} · {review.venueName}</p>
                    <p className="text-sm text-neutral-700">{review.payload.dates.length} {review.payload.dates.length === 1 ? "fecha" : "fechas"}{review.turns !== null && ` · ${review.turns} turnos previstos`}</p>
                    {review.payload.dates.length <= 8 ? <ReviewDates dates={review.payload.dates} /> : <details>
                        <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-brand-800">Ver todas las fechas</summary>
                        <ReviewDates dates={review.payload.dates} />
                    </details>}
                </div>
                <p className={`text-sm ${review.payload.replacesWeekly ? "rounded-lg bg-warning-50 p-3 font-semibold text-warning-950" : "text-neutral-600"}`}>{review.payload.replacesWeekly
                    ? "Reemplazará el horario habitual de todo el negocio solo en estas fechas. Tus reservas y otros horarios personalizados se conservan."
                    : review.payload.mode === "GROUP" ? "Será un evento aparte por día, cada uno con sus propios cupos. Si un día no se puede, no se guarda ninguno." : hasWeekly ? "Se suma a tu horario habitual, sin reemplazarlo." : "Tus clientes podrán reservar en estas horas."}</p>
            </ConfirmDialog>}
        </form>
    );
}
