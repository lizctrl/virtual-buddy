import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { PageFooter } from "@/app/components/layout/PageLayout";
import AppIcon from "@/app/components/ui/AppIcon";
import { confirmAction, runRequest } from "@/app/components/ui/alerts";
import { apiDelete, apiPost, apiPut } from "@/app/lib/api/client";
import { calendarDate, maxDuration, parseDay } from "@/app/lib/calendar";
import type { AvailabilityEntry, Hours, ScheduleMode, Venue } from "@/app/lib/flexible-schedule";
import type { Service } from "./business-catalogs";
import { panelPrimary, panelSecondary } from "./panel-styles";
import { action, daysOfWeek, field, firstHours, HoursFields, IconField, inlineField, ServicePicker, VenuePicker } from "./schedule-controls";
import { groupSessionPreview } from "./group-session-form";
import { addRange, describeWeek, intervalError, weeklyHoursError } from "./weekly-schedule-form";
import WeekInspector from "./WeekInspector";
import { datedRangeSelection, datedSchedulePreview, periodPresets, rangeWeekdays, shortRange } from "./dated-schedule-form";
import WeeklyHoursGrid, { mergeHours, weeklyColumns, type WeekSelection } from "./WeeklyHoursGrid";
import { dateFormat, t } from "@/app/lib/i18n";
import { dayRangeText, spokenHours, spokenTime } from "./schedule-block-form";

const selectedDate = dateFormat({ day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const toMinutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
/** El número se ve siempre: relleno en el paso que se está usando y en blanco en los demás. */
function StepNumber({ children, active }: { children: string; active: boolean }) {
    return <><span className={`mr-2 inline-grid size-7 place-items-center rounded-full align-middle text-sm font-bold ${active ? "bg-brand text-on-brand" : "bg-surface text-brand-800 ring-1 ring-inset ring-brand-300"}`}>{children}</span><span className="sr-only">. </span></>;
}
const stepTitle = "shrink-0 rounded font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700";

export const choice = "inline-flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-xl bg-neutral-100 px-4 py-2 text-sm font-semibold text-neutral-800 transition-colors hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 aria-pressed:bg-brand aria-pressed:text-on-brand lg:pointer-fine:min-h-10 xl:flex-none";
/** Cada paso tiene su tono; el que se está usando lleva borde grueso y su número relleno. */
const panel = (tone: string, active: boolean, space = "p-3 sm:p-4 xl:p-5") => `relative min-w-0 rounded-xl max-sm:-mx-2 ${space} ${tone} ${active ? "ring-2 ring-brand" : "ring-1 ring-line/60"}`;
const pressed = "transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700";
const periodChoice = `inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-3.5 text-sm font-medium text-neutral-800 hover:border-brand-300 hover:bg-brand-50 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand xl:min-h-9 xl:w-full xl:justify-between xl:gap-2 xl:rounded-none xl:border-0 xl:px-3 ${pressed} xl:focus-visible:-outline-offset-2`;
const wayChoice = `min-h-11 min-w-0 rounded-lg px-1 text-sm font-semibold text-neutral-700 hover:text-ink aria-pressed:bg-brand-soft aria-pressed:text-brand-strong xl:min-h-9 ${pressed}`;
/** Desde y Hasta: la casilla con borde petróleo es la que llena el próximo toque. */
const rangeEnd = (next: boolean) => `flex min-h-14 min-w-0 flex-col justify-center rounded-xl border bg-surface px-3 py-1.5 text-left leading-tight disabled:cursor-default ${pressed} ${next ? "border-brand ring-1 ring-brand" : "border-line enabled:hover:border-brand-300"}`;
/** El borde y el fondo los pone el panel de la pestaña. */
const inPanel = "min-w-0 p-4 sm:p-5";
const weekdayChoice = "h-11 max-w-14 min-w-9 flex-1 rounded-full xl:size-10 xl:flex-none border border-line bg-surface text-sm font-semibold text-neutral-500 line-through transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 aria-pressed:border-success-300 aria-pressed:bg-success-100 aria-pressed:text-success-900 aria-pressed:no-underline";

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

export function WeeklyEditor({ endpoint, venueEndpoint, services, venues, onAddVenue, onSave, onClose, onRemove, rows, replaces = false, onDraftStateChange }: EditorProps & { rows: WeeklyRow[]; /** El horario guardado se eliminó. */ onRemove: () => void; /** Al guardar sustituye los horarios por servicio anteriores. */ replaces?: boolean; onDraftStateChange?: (state: { dirty: boolean; busy: boolean }) => void }) {
    const initial = weeklyDays(rows);
    const editing = rows.length > 0 || replaces;
    const [days, setDays] = useState<Record<string, Hours[]>>(Object.keys(initial).length ? initial
        : Object.fromEntries(daysOfWeek.slice(0, 5).map(([day]) => [day, firstHours])));
    const [venueId, setVenueId] = useState(rows[0]?.venueId ?? 0);
    const [serviceIds, setServiceIds] = useState([...new Set(rows.map(row => row.service.id))]);
    // Lo elegido en el calendario decide qué muestra el inspector. En pantallas angostas además se despliega.
    const [selection, setSelection] = useState<WeekSelection | null>(null);
    const [pending, setPending] = useState<{ time: Hours; error: string } | null>(null);
    const [inspecting, setInspecting] = useState(false);
    const [gridVersion, setGridVersion] = useState(0);
    const closedHours = useRef<Record<string, Hours[]>>({});
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const missingId = useId(), basicsId = useId(), hintId = useId();
    // Servicio y lugar son opcionales, igual que en «Agregar fechas»: sin elegirlos vale para todos y sin lugar.
    const inactiveVenue = venueId !== 0 && !venues.some(venue => venue.id === venueId && venue.state);
    const [basicsOpen, setBasicsOpen] = useState(inactiveVenue);
    // Todo lo que se lee de la semana sale de aquí.
    const week = describeWeek(days);
    const draft = Object.fromEntries(daysOfWeek.map(([day]) => [day, mergeHours(days[day] ?? [])]));
    const ranges = selection ? draft[selection.day] : [];
    const selected = ranges.find(range => range.start === selection?.start);
    const missing = !week.openDays ? t("marca al menos una hora")
        : pending ? t("corrige las horas del intervalo")
        : !services.length ? t("agrega un servicio en la sección Servicios")
        : inactiveVenue ? t("cambia el lugar, porque está inactivo") : "";
    const errorRef = useRef<HTMLParagraphElement>(null);
    const submitting = useRef(false);
    // Comparamos con el estado inicial para avisar antes de perder cambios sin guardar.
    const weeklyDraft = JSON.stringify({ days: daysOfWeek.map(([day]) => days[day] ?? []), venueId, serviceIds });
    const [initialWeeklyDraft] = useState(weeklyDraft);
    const [start] = useState({ days, venueId, serviceIds });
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
    const servicesText = everyService ? t("Todos tus servicios") : selectedServices.map(service => service.name).join(", ");
    const venue = venues.find(item => item.id === venueId && item.state);
    function reportError(message: string) {
        setError(message);
        requestAnimationFrame(() => errorRef.current?.focus());
    }

    // Todo esto prepara el borrador; publicar requiere Guardar.
    function change(changes: Record<string, Hours[]>, next: WeekSelection | null = selection) {
        setDays(current => ({ ...current, ...changes }));
        select(next);
    }
    function select(next: WeekSelection | null, picked = false) {
        setSelection(next);
        setPending(null);
        if (picked) setInspecting(true);
    }
    /** Corrige el intervalo elegido. Mientras no sea válido, se queda en el inspector y no se puede guardar. */
    function changeTime(time: Hours) {
        const others = ranges.filter(range => range.start !== selected!.start);
        const problem = intervalError(time, others);
        if (problem) { setPending({ time, error: problem }); return; }
        const next = addRange(others, time);
        change({ [selection!.day]: next }, { day: selection!.day, start: next.find(range => range.start <= time.start && range.end! >= time.end!)!.start });
    }
    function toggleDay(day: string) {
        if (days[day]?.length) closedHours.current[day] = days[day];
        change({ [day]: days[day]?.length ? [] : closedHours.current[day] ?? daysOfWeek.map(([key]) => days[key] ?? []).find(hours => hours.length) ?? firstHours }, { day });
    }
    /** Cambia la semana entera y vuelve a abrir el calendario en su primera hora. */
    function replaceWeek(next: Record<string, Hours[]>) {
        setDays(next);
        select(null);
        setGridVersion(version => version + 1);
    }

    async function save(event: FormEvent) {
        event.preventDefault();
        if (submitting.current) return;
        setError("");
        if (missing) { reportError(t("Para guardar, {missing}.", { missing })); return; }
        const schedule = daysOfWeek.filter(([day]) => days[day]?.length).map(([weekDay]) => ({ weekDay, hours: days[weekDay] }));
        const validation = weeklyHoursError(schedule, serviceDuration);
        if (validation) { reportError(validation); return; }
        submitting.current = true;
        setBusy(true);
        try {
            const result = await runRequest({ busy: t("Guardando horario…"), failed: t("No pudimos guardar el horario"), request: () => apiPut(endpoint, { venueId: venueId || null, serviceIds: everyService ? null : selectedServices.map(service => service.id), days: schedule }) });
            if (result.ok) onSave();
        } finally {
            submitting.current = false;
            setBusy(false);
        }
    }

    async function remove() {
        if (submitting.current) return;
        submitting.current = true;
        try {
            const result = await confirmAction({
                title: t("¿Eliminar tu horario habitual?"), danger: true, action: t("Eliminar horario"), busy: t("Eliminando horario…"), failed: t("No pudimos eliminar el horario"),
                text: t("Se quitan las horas de todos los días y de todos tus servicios, y tus clientes no podrán reservar en ellas hasta que configures otro horario. Tus citas, las fechas que agregaste y los bloqueos se conservan."),
                request: () => apiDelete(endpoint)
            });
            if (result?.ok) onRemove();
        } finally { submitting.current = false; }
    }

    return (
        <form method="post" onSubmit={save} className={inPanel} aria-label={t("Configurar horario habitual")} aria-busy={busy}>
            <fieldset disabled={busy} className="min-w-0 space-y-3 [&_button]:scroll-mb-32">
                <legend className="mb-2 text-xl font-bold tracking-tight">{editing ? t("Editar horario habitual") : t("Horario habitual")}</legend>
                <p className="text-sm text-neutral-600">{editing && `${t("Estás cambiando el horario que ya tienes.")} `}{t("Se repite todas las semanas, en todos los meses, hasta que lo cambies. Para fechas distintas usa «Agregar fechas»; para vacaciones, «Bloquear tiempo».")}{replaces && ` ${t("Al guardar, reemplaza el horario actual de esos servicios.")}`}</p>
                <section aria-labelledby={`${basicsId}-title`} className="rounded-xl bg-brand-50 px-3 py-1.5 ring-1 ring-line/60 sm:px-4">
                    <div className="flex min-h-11 flex-wrap items-center gap-x-4">
                        <h3 id={`${basicsId}-title`} className="font-semibold max-sm:min-w-0 max-sm:flex-1">{t("Servicio y lugar")}<span className="text-sm font-normal text-neutral-600 max-sm:sr-only"> {t("(opcional)")}</span></h3>
                        {!basicsOpen && <p id={basicsId} className="min-w-0 flex-1 text-sm break-words text-neutral-700 max-sm:order-last max-sm:basis-full max-sm:pb-1.5">{servicesText}{venue ? ` · ${venue.name}` : t(", sin lugar definido")}</p>}
                        <button type="button" className={`${action} ml-auto min-h-11 lg:pointer-fine:min-h-10`} aria-expanded={basicsOpen} aria-label={basicsOpen ? t("Cerrar servicio y lugar") : t("Cambiar servicio y lugar")} aria-describedby={basicsOpen ? undefined : basicsId} onClick={() => setBasicsOpen(!basicsOpen)}>
                            {!basicsOpen && <AppIcon name="edit" className="size-4 shrink-0" />}{basicsOpen ? t("Listo") : t("Cambiar")}</button>
                        {basicsOpen && <div className="grid min-w-0 basis-full gap-x-5 gap-y-3 pt-1 pb-2.5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                            <ServicePicker services={services} value={serviceIds} onChange={setServiceIds} />
                            <VenuePicker optional endpoint={venueEndpoint} venues={venues} value={venueId} onChange={setVenueId} onAdd={onAddVenue} />
                        </div>}
                    </div>
                </section>
                <div className="pt-2"><h3 className="text-lg font-semibold tracking-tight">{t("Tu semana")}</h3>
                    <p id={hintId} className="text-sm text-neutral-600">{t("Arrastra o toca para marcar horas. Toca un bloque o un día para editarlo.")}<span className="sr-only"> {t("Arrastrar sobre un bloque borra esas horas. Con teclado, las flechas mueven el foco, Espacio marca o elige, Suprimir borra el intervalo y Mayúsculas con flechas extiende.")}</span></p></div>
                <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
                    <WeeklyHoursGrid key={gridVersion} describedBy={hintId} columns={weeklyColumns(draft)} maxRanges={2} disabled={busy} selection={selection} onSelect={select} onChange={changes => setDays(current => ({ ...current, ...changes }))} />
                    <WeekInspector week={week} days={draft} duration={serviceDuration} selection={selection} time={selected ? pending?.time ?? selected : null} timeError={pending?.error ?? ""}
                        dirty={weeklyDirty || Boolean(pending)} saved={editing} open={inspecting} onOpen={setInspecting} onSelect={select} onChange={change} onTime={changeTime} onToggleDay={toggleDay}
                        onTemplate={replaceWeek} onReset={() => { replaceWeek(start.days); setVenueId(start.venueId); setServiceIds(start.serviceIds); }} onRemove={() => void remove()} />
                </div>
                <PageFooter sticky notice={error && <p ref={errorRef} tabIndex={-1} role="alert" className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{error}</p>}
                        /* Alto fijo: solo el estado de los cambios. */
                        status={<p id={missingId} role="status" className={`flex min-h-5 min-w-0 flex-1 basis-60 items-center gap-2 text-sm ${missing ? "text-warning-800" : "text-neutral-600"}`}>{missing ? t("Para guardar, {missing}.", { missing }) : weeklyDirty ? <><span aria-hidden="true" className="size-2 rounded-full bg-warning-400" />{t("Cambios sin guardar")}</> : editing ? t("Sin cambios") : t("Horario sin guardar")}</p>}>
                            <button type="button" className={panelSecondary} onClick={onClose}>{t("Cancelar")}</button>
                            <button className={`${panelPrimary} max-sm:flex-1`} disabled={Boolean(missing)} aria-describedby={missing ? missingId : undefined}>{!busy && <AppIcon name="success" className="size-4 shrink-0 stroke-[2.5]" />}{busy ? t("Guardando…") : t("Guardar horario")}</button>
                </PageFooter>
            </fieldset>
        </form>
    );
}

type Payload = { id?: number; serviceId: number | null; venueId: number | null; dates: string[]; mode: ScheduleMode; hours: Hours[]; durationMinutes: number; capacity: number; replacesWeekly: boolean };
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
    const daysHelp = single ? t("Toca un día del calendario.") : way === "loose" ? group ? t("Toca uno o varios días. Se repite a la misma hora.") : t("Toca cada día que quieras abrir.")
        : !dates.length ? t("Toca el primer día y luego el último.") : oneDay ? t("Toca el último día, o sigue si es solo ese.") : t("Toca un día para quitarlo o volver a ponerlo.");
    const daysText = !dates.length ? single ? t("Elige una fecha en el calendario.") : way === "loose" ? group ? t("Toca los días del evento.") : t("Toca los días que quieras abrir.") : t("Toca el primer día y luego el último.")
        : single ? `${dayRangeText(dates[0], dates[0])[0].toUpperCase()}${dayRangeText(dates[0], dates[0]).slice(1)}`
        : `${dates.length === 1 ? t("1 día") : t("{count} días", { count: dates.length })}: ${dayRangeText(sortedDates[0], sortedDates.at(-1)!)}`;
    const hoursText = group ? endTime && t("{start} a {end}", { start: spokenTime(toMinutes(hours[0].start)), end: spokenTime(toMinutes(endTime)) })
        : hours.filter(hour => hour.start).map(hour => hour.end ? t("{start} a {end}", { start: spokenTime(toMinutes(hour.start)), end: spokenTime(toMinutes(hour.end)) }) : spokenTime(toMinutes(hour.start))).join(", ").replace(/, ([^,]*)$/, `${t(" y ")}$1`);
    const basics = !services.length ? t("Crea un servicio en Servicios antes de publicar.") : open ? "" : !service ? t("Falta elegir un servicio.") : !venue ? venues.some(item => item.state) ? t("Falta elegir un lugar de atención.") : t("Falta agregar un lugar de atención.") : "";
    const detail = occupied > 0 ? t("Ya tiene reservas: no se puede cambiar hasta resolverlas.") : basics || (!dates.length ? t("Falta elegir los días.") : group
        ? !validStart ? t("Falta la hora de inicio.") : !validDuration ? t("La duración va de 1 a {maxDuration} minutos.", { maxDuration }) : !validEnd ? t("La sesión debe terminar el mismo día.") : !validCapacity ? t("Indica cuántas personas caben.")
            : groupError || `${durationMinutes} min · ${capacity} ${Number(capacity) === 1 ? t("cupo") : t("cupos")}${dates.length > 1 ? ` ${t("por día")}` : ""}`
        : preview!.error || (!service ? t("Para todos tus servicios") + (venue ? ` · ${venue.name}` : "") : preview!.turns === 1 ? t("1 turno previsto de {minutes} min", { minutes: service.durationMinutes }) : t("{count} turnos previstos de {minutes} min", { count: preview!.turns, minutes: service.durationMinutes })));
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
    const nextStep = occupied > 0 || chosenDays ? `${ready ? `${t("Listo para guardar ·")} ` : ""}${detail}` : headline === basics ? t("Paso 1 de 3") : basics || (single ? t("Falta elegir la fecha.") : t("Falta elegir los días."));
    const weeklyNote = !group && !basics && dates.length && !preview?.error && !occupied ? replace ? ` · ${t("Reemplaza tu horario habitual en todo el negocio")}` : hasWeekly ? ` · ${t("Se suma a tu horario habitual")}` : "" : "";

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

    async function publish(payload: Payload) {
        onDraftStateChange?.({ dirty, busy: true });
        setBusy(true);
        const result = await (edit ? apiPut : apiPost)(endpoint, payload);
        onDraftStateChange?.({ dirty: !result.ok && dirty, busy: false });
        setBusy(false);
        return result;
    }

    async function save(event: FormEvent) {
        event.preventDefault();
        if (submitting.current) return;
        if (group && (!dates.length || !service || !venue)) {
            setError(t("Selecciona un servicio, un lugar activo y al menos una fecha para el evento."));
            return;
        }
        if (occupied > 0) {
            reportDatedError(t("Esta disponibilidad ya tiene reservas. Resuélvelas antes de modificar su configuración."));
            return;
        }
        const missing = !open && (!service || !venue);
        if (!group && (missing || preview?.error)) {
            reportDatedError(missing ? t("Selecciona un servicio y un lugar activo de este negocio.") : preview!.error);
            return;
        }
        if (group && (!validDuration || !validCapacity || !validEnd)) {
            setError(!validStart ? t("Indica una hora de inicio válida.") : !validDuration ? t("La duración debe ser un número entero de 1 a 480 minutos.") :
                !validCapacity ? t("La capacidad debe ser un número entero de 1 a 2147483647 personas.") : t("La sesión debe terminar dentro del mismo día."));
            return;
        }
        setError("");
        const payload: Payload = {
            id: entry?.id, serviceId: service?.id ?? null, venueId: venue?.id ?? null, dates: [...dates].sort(), mode, hours: hours.map(hour => ({ ...hour })),
            durationMinutes: Number(durationMinutes), capacity: Number(capacity), replacesWeekly: replace
        };
        if (groupError) { reportDatedError(groupError); return; }
        const labels = { busy: edit ? t("Guardando cambios…") : group ? t("Creando evento…") : t("Agregando disponibilidad…"), failed: edit ? t("No pudimos guardar los cambios") : group ? t("No pudimos crear el evento") : t("No pudimos agregar la disponibilidad") };
        const several = dates.length > 1;
        submitting.current = true;
        try {
            // Varias fechas, o reemplazar el horario habitual, se revisan antes.
            const result = !several && (group || !replace) ? await runRequest({ ...labels, request: () => publish(payload) }) : await confirmAction({
                ...labels, icon: payload.replacesWeekly ? "warning" : "question", cancel: t("Volver a editar"),
                title: edit ? t("¿Guardar los cambios?") : group ? t("¿Publicar estos eventos?") : several ? t("¿Publicar estas fechas?") : t("¿Publicar esta fecha?"),
                action: edit ? t("Guardar cambios") : t("Publicar"),
                text: payload.replacesWeekly ? t("Reemplazará el horario habitual de todo el negocio solo en estas fechas. Tus reservas y otros horarios personalizados se conservan.")
                    : group ? t("Será un evento aparte por día, cada uno con sus propios cupos. Si un día no se puede, no se guarda ninguno.")
                    : hasWeekly ? t("Se suma a tu horario habitual, sin reemplazarlo.") : t("Tus clientes podrán reservar en estas horas."),
                details: [[t("Horario"), group ? t("Cada día, de {hoursText}", { hoursText }) : payload.hours.map(hour => spokenHours(hour.start, hour.end)).join(" · ")],
                    [t("Cupos"), group ? t("{capacity} por día", { capacity: payload.capacity }) : undefined], [t("Servicio"), service?.name ?? t("Todos tus servicios")], [t("Lugar"), venue?.name ?? t("Sin lugar definido")],
                    [t("Turnos previstos"), preview && service ? String(preview.turns) : undefined],
                    [several ? t("{count} fechas", { count: dates.length }) : t("Fecha"), payload.dates.map(day => selectedDate.format(parseDay(day)!)).join(", ")]],
                request: () => publish(payload)
            });
            if (result?.ok) onSave();
        } finally { submitting.current = false; }
    }

    const errorMessage = <p id={errorId} ref={errorRef} tabIndex={-1} role="alert" className="mt-3 rounded-lg border border-danger-200 bg-danger-50 p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{error}</p>;
    const hoursHeading = <h3 id={`${reviewId}-hours`} ref={hoursTitle} tabIndex={-1} className={stepTitle}><StepNumber active={active === 3}>3</StepNumber>{group ? t("Elige la hora y los cupos") : t("Marca las horas")}</h3>;
    return (
        <form ref={form} onSubmit={save} className={`${inPanel} scroll-mt-4`} aria-label={t("Configurar horario personalizado")} aria-busy={busy}>
            <fieldset disabled={busy} className="min-w-0 space-y-4 [&_button]:scroll-mb-32 [&_input]:scroll-mb-32">
                {/* Al crear, la pestaña ya dice el título. */}
                <legend className={edit || entry ? "mb-3 text-xl font-bold tracking-tight" : "sr-only"}>{edit ? t("Editar disponibilidad") : entry ? t("Duplicar disponibilidad") : group ? t("Nuevo evento grupal") : t("Agregar fechas")}</legend>
                {group && !services.length && <p role="status" className="text-sm text-neutral-600">{t("Crea un servicio en Catálogos y servicios antes de publicar una sesión grupal.")}</p>}
                <section aria-labelledby={`${reviewId}-basics`} {...stepProps(1)} className={`${panel("bg-brand-50", active === 1, "px-3 py-1.5 sm:px-4 xl:px-5")} ${step === "hours" ? "max-lg:hidden" : ""}`}>
                    <div className={`flex min-h-11 flex-wrap items-center gap-x-4 ${open ? "" : "xl:flex-nowrap"}`}>
                    <h3 id={`${reviewId}-basics`} className={`${stepTitle} max-sm:min-w-0 max-sm:flex-1`}><StepNumber active={active === 1}>1</StepNumber>{open ? t("Servicio y lugar") : t("Elige servicio y lugar")}{open && <span className="max-sm:sr-only text-sm font-normal tracking-normal text-neutral-600"> {t("(opcional)")}</span>}</h3>
                    {/* Casi nadie lo cambia: queda en una línea y las listas se abren solo si hacen falta. */}
                    {open && <>{!basicsOpen && <p id={basicsId} className="min-w-0 flex-1 text-sm break-words text-neutral-700 max-sm:order-last max-sm:basis-full max-sm:pb-1.5 max-sm:pl-9">{service ? service.name : t("Todos tus servicios")}{venue ? ` · ${venue.name}` : t(", sin lugar definido")}</p>}
                        <button type="button" className={`${action} ml-auto min-h-11 lg:pointer-fine:min-h-10`} aria-expanded={basicsOpen} aria-label={basicsOpen ? t("Cerrar servicio y lugar") : t("Cambiar servicio y lugar")} aria-describedby={basicsOpen ? undefined : basicsId} onClick={() => setBasicsOpen(!basicsOpen)}>
                            {!basicsOpen && <AppIcon name="edit" className="size-4 shrink-0" />}{basicsOpen ? t("Listo") : t("Cambiar")}</button></>}
                    {(!open || basicsOpen) && <div className={`grid min-w-0 basis-full gap-x-6 gap-y-2 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] ${open ? "pt-1 pb-2" : "max-xl:pt-1 max-xl:pb-2 xl:flex-1 xl:basis-0"}`}>
                    <label className={inlineField}><span className="max-sm:w-16">{t("Servicio")}</span>
                        <IconField icon="services" inline><select required={!open} className={`${field} pl-10`} value={serviceId || ""} onChange={event => {
                            const id = Number(event.target.value);
                            setServiceId(id);
                            setDuration(String(services.find(service => service.id === id)?.durationMinutes ?? 60));
                        }}>
                            <option value="">{open ? t("Sin servicio definido") : t("Selecciona un servicio")}</option>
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
                            <h3 id={`${reviewId}-days`} ref={daysTitle} tabIndex={-1} className={`${stepTitle} mr-auto`}><StepNumber active={active === 2}>2</StepNumber>{single ? t("Elige la fecha") : t("Elige los días")}</h3>
                            {!single && chosenDays && <button type="button" className="min-h-11 shrink-0 lg:pointer-fine:min-h-7 rounded-lg px-1 text-sm font-semibold text-brand-800 hover:underline focus-visible:outline-2 focus-visible:outline-brand-700" onClick={clearDates}>{t("Empezar de nuevo")}</button>}
                            <p className="w-full text-sm text-neutral-600">{daysHelp}</p>
                        </div>
                        <div className={single ? "" : "grid gap-3 xl:grid-cols-[14.5rem_minmax(0,1fr)] xl:grid-rows-[auto_1fr] xl:gap-x-4"}>
                            {!single && <div className="min-w-0 space-y-3">
                                <div role="group" aria-label={t("Cómo elegir los días")} className="grid grid-cols-2 gap-1 rounded-xl bg-neutral-200/60 p-1">
                                    <button type="button" className={wayChoice} aria-pressed={way === "range"} onClick={() => chooseWay("range")}>{t("Inicio y fin")}</button>
                                    <button type="button" className={wayChoice} aria-pressed={way === "loose"} onClick={() => chooseWay("loose")}>{t("Días sueltos")}</button>
                                </div>
                                {way === "range" && <div role="group" aria-label={t("Inicio y fin elegidos")} className="grid grid-cols-2 gap-2">
                                    <button type="button" className={rangeEnd(!dates.length)} disabled={!dates.length} onClick={clearDates}>
                                        <span className="text-xs text-neutral-600">{t("Desde")}</span>
                                        <span className="text-sm font-semibold text-ink">{dates.length ? shortRange(rangeStart, rangeStart) : t("Primer día")}</span>
                                    </button>
                                    <button type="button" className={rangeEnd(oneDay)} disabled={!dates.length || oneDay} onClick={changeEnd}>
                                        <span className="text-xs text-neutral-600">{t("Hasta")}</span>
                                        <span className={`text-sm ${dates.length > 1 ? "font-semibold text-ink" : "text-neutral-700"}`}>{dates.length > 1 ? shortRange(rangeLast, rangeLast) : oneDay ? t("Solo ese día") : t("Último día")}</span>
                                    </button>
                                </div>}
                            </div>}
                            <div className={single ? "min-w-0" : "min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1"}>
                                {calendar(dates, pickDay)}
                                {!single && period && period.start < period.end && <div role="group" aria-label={group ? t("Días de la semana del evento") : t("Días de la semana que atiendes")} className="mt-3">
                                    <p className="mb-1.5 text-sm text-neutral-700">{group ? t("¿Algún día no hay evento?") : t("¿Algún día no atiendes?")}</p>
                                    <div className="flex flex-wrap gap-1 xl:justify-between">
                                        {rangeWeekdays.map(day => <button key={day.value} type="button" aria-label={day.label} aria-pressed={!closedWeekdays.includes(day.value)} onClick={() => toggleWeekday(day.value)}
                                            className={weekdayChoice}>{day.label.slice(0, 3)}</button>)}
                                    </div>
                                </div>}
                            </div>
                            {!single && <div role="group" aria-labelledby={`${reviewId}-periods`} className="min-w-0">
                                <p id={`${reviewId}-periods`} className="mb-1.5 text-sm text-neutral-600">{t("O usa un atajo")}</p>
                                <div className="flex flex-wrap gap-1.5 xl:block xl:divide-y xl:divide-line xl:overflow-hidden xl:rounded-xl xl:border xl:border-line xl:bg-surface">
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
                    <section aria-labelledby={`${reviewId}-hours`} {...stepProps(3)} className={`${panel("bg-surface", active === 3)} flex flex-col ${step === "days" ? "max-lg:hidden" : ""}`}>
                        {mode === "INTERVALS" ? <WeeklyHoursGrid heading={hoursHeading} soft={!chosenDays} shown={step} label={t("Horario de las fechas elegidas")} columns={[{ key: "hours", label: t("Fechas elegidas"), short: t("Atiendes"), hours }]}
                            onChange={changes => setHours(changes.hours)} disabled={busy} />
                            : <><div className="mb-3">{hoursHeading}</div><HoursFields hours={hours} label={group ? t("Horario del evento") : t("Horas de inicio")}
                                invalid={group && !validStart} describedBy={group ? summaryId : undefined} limit={group ? 1 : undefined} onChange={setHours} /></>}
                        {!group && (hasWeekly || replace) && <label className="mt-2 flex min-h-9 cursor-pointer items-center gap-2.5 text-sm text-neutral-800">
                            <input type="checkbox" className="size-4 shrink-0 accent-brand" checked={replace} onChange={event => setReplace(event.target.checked)} />{t("Usar solo estas horas, sin mi horario habitual")}</label>}
                        {group && <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            <label className="text-sm font-semibold">{t("Duración (minutos)")}<input required type="number" min={1} max={maxDuration} step={1} aria-invalid={!validDuration || undefined}
                                    aria-describedby={`${summaryId} ${durationHelpId}`} className={`${field} mt-1.5`} value={durationMinutes} onChange={event => setDuration(event.target.value)} />
                                <span id={durationHelpId} className="mt-1 block text-xs font-normal text-neutral-600">{t("De 1 a {count} minutos.", { count: maxDuration })}</span>
                            </label>
                            <label className="text-sm font-semibold">{t("Capacidad máxima (personas)")}<input required type="number" min={1} max={2147483647} step={1} aria-invalid={!validCapacity || undefined}
                                    aria-describedby={`${summaryId} ${capacityHelpId}`} className={`${field} mt-1.5`} value={capacity} onChange={event => setCapacity(event.target.value)} />
                                <span id={capacityHelpId} className="mt-1 block text-xs font-normal text-neutral-600">{t("Cada reserva ocupa un cupo.")}</span>
                            </label>
                        </div>}
                    </section>
                </div>
                <PageFooter sticky notice={error && errorMessage}
                        status={<div id={summaryId} role="status" className="min-w-0 flex-1 basis-60 text-sm break-words">
                            <p className="font-semibold text-neutral-900">{headline}{dates.length > 0 && hoursText && <span className={step === "days" ? "max-lg:hidden" : ""}> · {hoursText}</span>}</p>
                            <p className="text-neutral-600">{nextStep}<span className={replace ? "" : "max-sm:hidden"}>{weeklyNote}</span></p>
                        </div>}>
                            <button type="button" className={`${panelSecondary} ${step === "hours" ? "max-lg:hidden" : ""}`} onClick={onClose}>{t("Cancelar")}</button>
                            {step === "days"
                                ? <button type="button" className={`${panelPrimary} max-sm:flex-1 lg:hidden`} disabled={!dates.length || basics !== ""} onClick={() => showStep("hours")}>{t("Seguir con las horas")}</button>
                                : <button type="button" className={`${panelSecondary} lg:hidden`} onClick={() => showStep("days")}>{t("Cambiar días")}</button>}
                            <button className={`${panelPrimary} max-sm:flex-1 ${step === "days" ? "max-lg:hidden" : ""}`} disabled={(group && (!validCapacity || !validEnd || occupied > 0)) || !dates.length || basics !== ""}>{busy ? t("Guardando…") : group ? dates.length > 1 ? t("Guardar eventos") : t("Guardar evento") : t("Guardar disponibilidad")}</button>
                </PageFooter>
            </fieldset>
        </form>
    );
}
