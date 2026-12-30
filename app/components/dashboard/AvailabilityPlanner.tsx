"use client";

import { PageToolbar } from "@/app/components/layout/PageLayout";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import CalendarToolbar from "@/app/components/calendar/CalendarToolbar";
import MonthGrid, { CalendarKeyboardHelp } from "@/app/components/calendar/MonthGrid";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { apiDelete, apiGet } from "@/app/lib/api/client";
import { calendarDate, calendarInstant, dayKey, monthDays, parseDay, weekDays } from "@/app/lib/calendar";
import type { CreateAt } from "@/app/components/calendar/CreateLayer";
import AppointmentCalendar from "./AppointmentCalendar";
import { isManaged, type AvailabilityEntry, type ScheduleMode, type Venue } from "@/app/lib/flexible-schedule";
import { compactTime, dayLength, type Block } from "./agenda-events";
import LegacyHours from "./LegacyHours";
import BlockEditor from "./BlockEditor";
import { blockRemoved, removeBlock } from "./remove-block";
import { confirmAction, showSuccess, type Message } from "@/app/components/ui/alerts";
import { blockText, spokenHours } from "./schedule-block-form";
import { loadCatalogs, type Service } from "./business-catalogs";
import { panelSecondary } from "./panel-styles";
import { action, card, daysOfWeek, VenueEditor } from "./schedule-controls";
import { dayWord } from "./week-days";
import { DatedEditor, WeeklyEditor, weeklyDays, type WeeklyRow } from "./schedule-editors";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import { currentLocale, dateFormat, t } from "@/app/lib/i18n";
import DiscardDraftDialog from "@/app/components/ui/DiscardDraftDialog";

type DatedRow = Omit<WeeklyRow, "weekDay"> & { date: string; status: string; replacesWeekly: boolean };
type CalendarData = { entries: AvailabilityEntry[]; venues: Venue[]; weekly: WeeklyRow[]; dated: DatedRow[]; blocks: Block[] };
type Editor = { kind: "weekly" } | { kind: "dated"; mode: ScheduleMode; entry?: AvailabilityEntry; edit: boolean };
const monthName = dateFormat({ month: "long", year: "numeric", timeZone: "UTC" });
const dateName = dateFormat({ weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const weekdayName = {
    format(date: Date) {
        const name = dayWord(t(daysOfWeek[(date.getUTCDay() + 6) % 7][1]));
        return currentLocale() === "en" || name.endsWith("s") ? name : `${name}s`;
    }
};
const removalDateName = dateFormat({ dateStyle: "full", timeZone: "UTC" });
const dots = { individual: "bg-brand-500", group: "bg-group-500", weekly: "bg-success-500", block: "bg-blocked-500" };
const marks = { individual: "profile", group: "clients", block: "block" } as const;
function Mark({ tone }: { tone: keyof typeof marks }) {
    return <AppIcon name={marks[tone]} className="mr-1 inline size-3 shrink-0 stroke-[3] align-[-1px]" />;
}
/** Una pestaña. En pantallas angostas, el icono va arriba y el nombre es corto; el completo queda como nombre accesible. */
function Tab({ icon, name, short, active, disabled, onOpen }: { icon: AppIconName; name: string; short: string; active: boolean; disabled: boolean; onOpen: () => void }) {
    return <button type="button" aria-label={name} aria-pressed={active} disabled={disabled} onClick={onOpen}
        className="relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-t-xl px-0.5 py-2 text-center text-[11px] leading-tight font-medium text-ink transition-colors after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:rounded-full hover:bg-brand-50 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand-700 disabled:opacity-60 aria-pressed:bg-brand-100 aria-pressed:font-bold aria-pressed:text-brand-800 aria-pressed:after:bg-brand max-[22rem]:text-[10px] sm:px-2 sm:text-sm xl:flex-row xl:gap-2.5">
        <AppIcon name={icon} className="size-5 shrink-0" /><span className="sm:hidden">{short}</span><span className="hidden sm:inline">{name}</span></button>;
}
type Marker = { text: string; tone: keyof typeof dots };

function time(value: string | Date) {
    return compactTime.format(new Date(value));
}

export default function AvailabilityPlanner({ businessId, ownerId, onDraftStateChange: notifyDraftStateChange, onEditingChange, initialAction, onCreate, refresh = 0 }: {
    businessId: number; ownerId: number; /** Abre directo un editor, desde una acción rápida de Inicio. */ initialAction?: "block" | "group"; onDraftStateChange?: (state: { dirty: boolean; busy: boolean }) => void;
    /** Empieza una cita desde el calendario. */ onCreate?: CreateAt; /** Cambia cuando se agendó una cita. */ refresh?: number;
    /** Avisa si se está cambiando algo o solo mirando. */ onEditingChange?: (editing: boolean) => void;
}) {
    const today = calendarDate(new Date());
    const [month, setMonth] = useState(() => parseDay(`${today.slice(0, 7)}-01`)!);
    const [selected, setSelected] = useState(today);
    const [agendaRefresh, setAgendaRefresh] = useState(0);
    const [catalogResult, setCatalogResult] = useState<{ key: string; services?: Service[]; error?: string } | null>(null);
    const [scheduleResult, setScheduleResult] = useState<{ key: string; data?: CalendarData; error?: string } | null>(null);
    const [venues, setVenues] = useState<Venue[]>([]);
    const [reload, setReload] = useState(0);
    const [blocking, setBlocking] = useState(initialAction === "block");
    const calendarHeading = useRef<HTMLHeadingElement>(null);
    const [catalogRetry, setCatalogRetry] = useState(0);
    const [editor, setEditor] = useState<Editor | null>(null);
    const [editorVersion, setEditorVersion] = useState(0);
    const editing = Boolean(editor) || blocking;
    useEffect(() => { onEditingChange?.(editing); }, [editing, onEditingChange]);
    useEffect(() => () => onEditingChange?.(false), [onEditingChange]);
    const draftState = useRef({ dirty: false, busy: false });
    const onDraftStateChange = useCallback((state: { dirty: boolean; busy: boolean }) => {
        draftState.current = state;
        notifyDraftStateChange?.(state);
    }, [notifyDraftStateChange]);
    useEffect(() => () => notifyDraftStateChange?.({ dirty: false, busy: false }), [notifyDraftStateChange]);
    const [pendingEditorChange, setPendingEditorChange] = useState<{ run: () => void; trigger: HTMLElement | null } | null>(null);
    const [editingVenue, setEditingVenue] = useState<number | "new" | null>(null);
    const [removing, setRemoving] = useState<number | null>(null);
    const deleting = useRef(false);
    const keyboardHelpId = useId();
    const tabs = useRef<HTMLDivElement>(null);
    const editorAnchor = useRef<HTMLDivElement>(null);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const dayHeadingRef = useRef<HTMLHeadingElement>(null);
    const editorTrigger = useRef<HTMLElement | null>(null);
    const pendingEditorFocus = useRef(false);
    function requestEditorChange(run: () => void) {
        if (draftState.current.busy) return;
        if (draftState.current.dirty) {
            setPendingEditorChange({ run, trigger: document.activeElement instanceof HTMLElement ? document.activeElement : null });
        } else run();
    }
    function keepDraft() {
        const trigger = pendingEditorChange?.trigger;
        setPendingEditorChange(null);
        requestAnimationFrame(() => { if (trigger?.isConnected) trigger.focus(); });
    }
    function closeEditor() {
        pendingEditorFocus.current = true;
        setEditor(null);
    }
    const endpoint = `/api/v1/business-schedule?businessId=${businessId}`;
    const venueEndpoint = `/api/v1/business-schedule/venues?businessId=${businessId}`;
    const days = monthDays(month);
    const from = dayKey(days[0]);
    const to = dayKey(new Date(+days[days.length - 1] + dayLength));
    // Schedule/venue mutations do not change catalogs. Invalidating both made
    // mounted editors receive [] and reject a selected service during refresh.
    const catalogKey = `${businessId}:${catalogRetry}`;
    const scheduleKey = `${endpoint}:${from}:${to}:${reload}`;
    const catalogs = catalogResult?.key === catalogKey ? catalogResult : null;
    const schedule = scheduleResult?.key === scheduleKey ? scheduleResult : null;
    const services = catalogs?.services ?? null;
    const data = schedule?.data ?? null;
    const loadError = schedule?.error || catalogs?.error;
    // El editor grupal necesita los servicios y lugares: se abre cuando ya llegaron.
    const [waitingGroup, setWaitingGroup] = useState(initialAction === "group");
    if (waitingGroup && services && data) {
        setWaitingGroup(false);
        if (!editor && !blocking) setEditor({ kind: "dated", mode: "GROUP", edit: false });
    }

    useEffect(() => {
        // Tras guardar, el botón queda deshabilitado mientras se recarga el calendario.
        // Esperamos a que termine para devolver el foco a un elemento que sí pueda recibirlo.
        if (!pendingEditorFocus.current || editor || (!data && !loadError)) return;
        const trigger = editorTrigger.current;
        const target = trigger?.isConnected && !trigger.matches(":disabled") ? trigger : headingRef.current;
        target?.focus();
        pendingEditorFocus.current = false;
    }, [editor, data, loadError]);

    useEffect(() => {
        let active = true;
        loadCatalogs(businessId).then(result => {
            if (!active) return;
            if (result.ok) setCatalogResult({ key: catalogKey, services: result.data.flatMap(catalog => catalog.services) });
            else setCatalogResult({ key: catalogKey, error: result.message });
        });
        return () => { active = false; };
    }, [businessId, catalogKey]);

    useEffect(() => {
        let active = true;
        apiGet<CalendarData>(`${endpoint}&from=${from}&to=${to}`).then(result => {
            if (!active) return;
            if (result.ok) {
                setScheduleResult({ key: scheduleKey, data: result.data }); setVenues(result.data.venues);
            } else setScheduleResult({ key: scheduleKey, error: result.message });
        });
        return () => { active = false; };
    }, [endpoint, from, to, scheduleKey]);

    const managed = data?.weekly.filter(isManaged) ?? [];
    const managedServices = new Set(managed.map(row => row.service.id));
    const weekly = data?.weekly.filter(row => !isManaged(row) ? !managedServices.has(row.service.id) :
        row.venueId === null || venues.some(venue => venue.id === row.venueId && venue.state)) ?? [];
    // El calendario parte del horario que ya rige cuando todos los servicios comparten el mismo.
    const shared = (() => {
        const rows = (data?.weekly ?? []).filter(row => services?.some(service => service.id === row.service.id))
            .map(row => ({ ...row, weekDay: weekDays.find(day => day.toLowerCase() === row.weekDay.toLowerCase()) ?? row.weekDay }));
        const byService = [...new Set(rows.map(row => row.service.id))].map(id => weeklyDays(rows.filter(row => row.service.id === id)));
        const same = byService.every(value => daysOfWeek.every(([day]) => JSON.stringify(value[day]) === JSON.stringify(byService[0][day])));
        return same && byService.length && Object.values(byService[0]).every(hours => hours.length <= 2) ? rows : [];
    })();

    function itemsFor(day: string) {
        const date = parseDay(day)!;
        const entries = data?.entries.filter(entry => entry.date === day) ?? [];
        const replaces = entries.some(entry => entry.replacesWeekly && venues.some(venue => venue.id === entry.venue.id && venue.state)) ||
            (data?.dated ?? []).some(row => row.date === day && row.replacesWeekly && row.status === "available" && (row.venueId === null || venues.some(venue => venue.id === row.venueId && venue.state)));
        const recurring = replaces ? [] : weekly.filter(row => row.weekDay.toLowerCase() === weekDays[date.getUTCDay()].toLowerCase());
        const dated = data?.dated.filter(row => row.date === day) ?? [];
        const begin = calendarInstant(day, "00:00");
        const end = new Date(+begin + dayLength);
        const blocks = data?.blocks.filter(block => +new Date(block.startsAt) < +end && +new Date(block.endsAt) > +begin) ?? [];
        return { entries, recurring, dated, blocks, replaces, begin, end };
    }

    function showDay(day: string) {
        setSelected(day);
        setMonth(parseDay(`${day.slice(0, 7)}-01`)!);
    }

    function start(next: Editor) {
        if (deleting.current) return;
        const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        requestEditorChange(() => {
            onDraftStateChange({ dirty: false, busy: false });
            editorTrigger.current = trigger;
            setEditorVersion(value => value + 1);
            setEditor(next);
            setBlocking(false);
            requestAnimationFrame(() => {
                editorAnchor.current?.querySelector<HTMLElement>("select, input, button")?.focus({ preventScroll: true });
                showTabs();
            });
        });
    }

    function startBlocking() {
        if (deleting.current || blocking) return;
        requestEditorChange(() => {
            onDraftStateChange({ dirty: false, busy: false });
            setEditor(null);
            setBlocking(true);
            if (selected < today) goToday();
            focusCalendar();
        });
    }

    function stopBlocking() {
        onDraftStateChange({ dirty: false, busy: false });
        setBlocking(false);
        focusCalendar();
    }

    /** Al cambiar de pestaña la pantalla no salta: solo sube si las pestañas quedaron fuera de la vista. */
    function showTabs() {
        const panel = tabs.current, top = panel?.getBoundingClientRect().top ?? 0;
        if (panel && top < 70) panel.scrollIntoView({ block: "start" });
    }

    function showCalendar() {
        if (blocking) requestEditorChange(stopBlocking);
        else if (editor) {
            const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            requestEditorChange(() => { editorTrigger.current = trigger; closeEditor(); });
        }
    }

    function focusCalendar() {
        requestAnimationFrame(() => {
            (calendarHeading.current ?? headingRef.current)?.focus({ preventScroll: true });
            showTabs();
        });
    }

    function goToday() {
        setSelected(today);
        setMonth(parseDay(`${today.slice(0, 7)}-01`)!);
    }

    async function unblock(block: Block) {
        if (deleting.current) return;
        deleting.current = true;
        try {
            if (!await removeBlock(businessId, block)) return;
            changed();
            await showSuccess(blockRemoved);
            focusCalendar();
        } finally { deleting.current = false; }
    }

    function changed() {
        setAgendaRefresh(value => value + 1);
        setReload(value => value + 1);
    }

    async function legacyRemoved() {
        changed();
        await showSuccess({ title: t("¡Horario eliminado correctamente!"), text: t("Tus clientes ya no verán esas horas.") });
        dayHeadingRef.current?.focus();
    }

    function retryLoading() {
        if (catalogs?.error) setCatalogRetry(value => value + 1);
        changed();
    }

    /** El editor se cierra y el calendario se actualiza detrás del aviso. */
    function saved(message: Message) {
        onDraftStateChange({ dirty: false, busy: false });
        setEditor(null);
        changed();
        // El foco vuelve al calendario cuando la persona cierra el aviso.
        void showSuccess(message).then(() => (editorTrigger.current?.isConnected && !editorTrigger.current.matches(":disabled") ? editorTrigger.current : headingRef.current)?.focus());
    }

    function saveVenue(venue: Venue) {
        setVenues(list => [...list.filter(item => item.id !== venue.id), venue].sort((a, b) => a.name.localeCompare(b.name)));
        setEditingVenue(null);
        changed();
    }

    async function remove(entry: AvailabilityEntry) {
        if (deleting.current) return;
        deleting.current = true;
        setEditor(null);
        setRemoving(entry.id);
        try {
            const group = entry.mode === "GROUP";
            const result = await confirmAction({
                title: group ? t("¿Eliminar este evento grupal?") : t("¿Eliminar esta disponibilidad?"), danger: true,
                action: t("Sí, eliminar"), busy: t("Eliminando…"), failed: group ? t("No pudimos eliminar el evento") : t("No pudimos eliminar la disponibilidad"),
                text: t("Tus otros horarios y reservas no cambian.") + (entry.replacesWeekly ? ` ${t("Este día dejará de reemplazar tu horario habitual.")}` : ""),
                details: [[t("Servicio"), entry.service.name], [t("Lugar"), entry.venue.name], [t("Fecha"), removalDateName.format(parseDay(entry.date)!)], [t("Horario"), entry.hours.map(hour => spokenHours(hour.start, hour.end)).join(", ")]],
                request: () => apiDelete(`${endpoint}&id=${entry.id}`)
            });
            if (!result) return;
            if (result.ok || result.status === 409 || result.status === 404) changed();
            if (!result.ok) return;
            await showSuccess({ title: group ? t("¡Evento grupal eliminado correctamente!") : t("¡Disponibilidad eliminada correctamente!"), text: t("Tus clientes ya no podrán reservar en esas horas.") });
            headingRef.current?.focus();
        } finally {
            deleting.current = false;
            setRemoving(null);
        }
    }

    function renderCalendar(selection: string[], onSelect: (day: string) => void) {
        const seen = new Map<string, Marker["tone"]>();
        return (
            <div className="overflow-hidden rounded-xl border border-line bg-surface">
                <div className="px-3"><CalendarToolbar compact atStart={dayKey(month).slice(0, 7) <= today.slice(0, 7)} label={monthName.format(month)}
                    onMove={offset => setMonth(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + offset, 1)))} onToday={() => setMonth(parseDay(`${today.slice(0, 7)}-01`)!)} /></div>
                <CalendarKeyboardHelp id={keyboardHelpId} hidden />
                <MonthGrid keyboardHelpId={keyboardHelpId} className="gap-0.5 px-2 pb-2">
                    {days.map(date => {
                        const day = dayKey(date);
                        const { entries, recurring, dated, blocks } = itemsFor(day);
                        const markers: Marker[] = [
                            ...entries.map(entry => ({ text: `${entry.venue.name} · ${entry.service.name}`, tone: entry.mode === "GROUP" ? "group" as const : "individual" as const })),
                            ...(recurring.length ? [{ text: t("Horario habitual"), tone: "weekly" as const }] : []),
                            ...(dated.some(row => row.status === "available") ? [{ text: t("Apertura puntual"), tone: "individual" as const }] : []),
                            ...(blocks.length || dated.some(row => row.status !== "available") ? [{ text: t("Bloqueo"), tone: "block" as const }] : [])
                        ];
                        // El horario habitual está en casi todos los días: aquí solo se marca lo especial.
                        const shown = markers.filter(marker => marker.tone !== "weekly");
                        for (const marker of shown) seen.set(marker.tone === "group" ? t("Evento grupal") : marker.tone === "individual" && marker.text !== t("Apertura puntual") ? t("Horario personalizado") : marker.text, marker.tone);
                        return <button key={day} data-calendar-day={day} type="button" aria-pressed={selection.includes(day)} aria-current={day === today ? "date" : undefined}
                            aria-label={`${dateName.format(date)}${markers.length ? `, ${markers.map(marker => marker.text).join(", ")}` : ""}`}
                            disabled={day < today}
                            onClick={() => onSelect(day)}
                            className={`relative flex min-h-11 min-w-0 flex-col items-center justify-center rounded-xl p-1 text-xs focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-brand-600 disabled:opacity-45 lg:pointer-fine:min-h-10 ${selection.includes(day) ? "bg-success-200 hover:bg-success-300" : "bg-surface hover:bg-brand-50"} ${date.getUTCMonth() !== month.getUTCMonth() ? "text-neutral-500" : "text-neutral-900"}`}>
                            {selection.includes(day) && <span className="absolute top-1 right-1 text-success-700"><AppIcon name="success" className="size-3 stroke-[3]" /></span>}
                            <span className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full font-semibold ${day === today ? "text-brand-800 ring-1 ring-brand-700 ring-inset" : ""}`}>{date.getUTCDate()}</span>
                            {/* Al elegir fechas, lo que ya hay son puntos, como en el celular. */}
                            <span className="absolute bottom-1 flex gap-0.5">
                                {shown.slice(0, 3).map((marker, i) => <span key={i} title={marker.text} className={`block size-1.5 rounded-full ${dots[marker.tone]}`} />)}
                            </span>
                        </button>;
                    })}
                </MonthGrid>
                {seen.size > 0 && <ul aria-label={t("Lo que ya tienes")} className="flex flex-wrap gap-x-4 gap-y-1 px-4 pb-3 text-xs text-neutral-600">
                    {[...seen].map(([text, tone]) => <li key={text} className="flex items-center gap-1.5"><span aria-hidden="true" className={`size-1.5 rounded-full ${dots[tone]}`} />{text}</li>)}
                </ul>}
            </div>
        );
    }

    const view = itemsFor(selected);
    // Una apertura para todos los servicios es una fila por servicio: aquí se ve y se quita como una sola.
    const openings: { row: DatedRow; rows: DatedRow[] }[] = [];
    for (const row of view.dated) {
        const same = row.status === "available" && openings.find(({ row: first }) => first.status === row.status && first.startTime === row.startTime &&
            first.endTime === row.endTime && first.venueId === row.venueId && first.replacesWeekly === row.replacesWeekly);
        if (same) same.rows.push(row);
        else openings.push({ row, rows: [row] });
    }
    const selectedDay = parseDay(selected)!;
    const activeVenue = venues.find(venue => venue.id === editingVenue);
    const unavailable = !data || !services || removing !== null;
    const editorProps = { venueEndpoint, services: services ?? [], venues, onAddVenue: saveVenue, onClose: closeEditor };

    return (
        <section aria-labelledby="availability-heading" className="relative min-w-0 space-y-5 text-neutral-900">
            {pendingEditorChange && <DiscardDraftDialog
                question={t("¿Descartar los cambios de disponibilidad?")}
                description={t("Las fechas y horas que preparaste aún no se han guardado. Si sales, perderás este borrador; los horarios publicados y las reservas se conservan.")}
                onKeep={keepDraft} onDiscard={() => {
                    const run = pendingEditorChange.run;
                    onDraftStateChange({ dirty: false, busy: false });
                    setPendingEditorChange(null);
                    run();
                }} />}
            <h2 id="availability-heading" ref={headingRef} tabIndex={-1} className="sr-only">{t("Tu disponibilidad")}</h2>
            {/* Pestañas sobre una línea: la elegida lleva fondo claro, letra gruesa y subrayado. */}
            <div ref={tabs} className="scroll-mt-4 rounded-card border border-line bg-surface shadow-card">
            <PageToolbar attached label={t("Qué quieres hacer")} className="mx-1.5 pt-1.5 sm:mx-5 sm:pt-3 [&>div]:w-full [&>div]:flex-nowrap [&>div]:items-stretch [&>div]:gap-0.5 sm:[&>div]:gap-1" center={<>
                <Tab icon="calendar" name={t("Calendario")} short={t("Calendario")} active={!editing} disabled={removing !== null} onOpen={showCalendar} />
                <Tab icon={managed.length ? "edit" : "hours"} short={t("Horario")} active={editor?.kind === "weekly"} disabled={unavailable} onOpen={() => start({ kind: "weekly" })}
                    name={loadError ? t("Horario no disponible") : !data || !services ? t("Cargando horario…") : managed.length ? t("Editar horario") : t("Configurar horario")} />
                <Tab icon="add" name={t("Agregar fechas")} short={t("Fechas")} active={editor?.kind === "dated" && editor.mode !== "GROUP"} disabled={unavailable} onOpen={() => start({ kind: "dated", mode: "INTERVALS", edit: false })} />
                <Tab icon="clients" name={t("Crear evento grupal")} short={t("Grupal")} active={editor?.kind === "dated" && editor.mode === "GROUP"} disabled={unavailable} onOpen={() => start({ kind: "dated", mode: "GROUP", edit: false })} />
                <Tab icon="block" name={t("Bloquear tiempo")} short={t("Bloquear")} active={blocking} disabled={!data || removing !== null} onOpen={startBlocking} />
            </>} />
            {/* «Bloquear tiempo» carga y avisa por su cuenta. */}
            {(editor ? loadError || !data || !services : loadError && !blocking) && <div className="p-4 pb-0 sm:p-5 sm:pb-0"><RequestFeedback loading={t("Cargando disponibilidad…")} error={loadError} onRetry={retryLoading} successFocusId="availability-heading" /></div>}
            {editor && <div ref={editorAnchor} tabIndex={-1} className="focus:outline-none">
                {editor.kind === "weekly" ? <WeeklyEditor {...editorProps} endpoint={`/api/v1/business-schedule/weekly?businessId=${businessId}`}
                    key={`weekly-${editorVersion}`} replaces={!managed.length && Boolean(data?.weekly.length)} rows={managed.length ? managed : shared} onClose={() => requestEditorChange(closeEditor)} onDraftStateChange={onDraftStateChange} onRemove={() => saved({ title: t("¡Horario eliminado correctamente!"), text: t("Tus citas, las fechas que agregaste y los bloqueos se conservan.") })} onSave={() => saved({ title: managed.length ? t("¡Horario actualizado correctamente!") : t("¡Horario guardado correctamente!"), text: t("Se repite todas las semanas, en todos los meses.") })} /> :
                    <DatedEditor key={`${editor.mode}-${editor.entry?.id ?? "new"}-${editor.edit}-${editorVersion}`} {...editorProps}
                        onClose={() => requestEditorChange(closeEditor)} onDraftStateChange={onDraftStateChange}
                        endpoint={endpoint} entry={editor.entry} edit={editor.edit} initialMode={editor.mode} hasWeekly={Boolean(data?.weekly.length)}
                        onSave={() => saved(editor.edit ? { title: t("¡Disponibilidad actualizada correctamente!"), text: t("Tus clientes ya ven los cambios.") }
                            : editor.mode === "GROUP" ? { title: t("¡Evento grupal creado correctamente!"), text: t("Tus clientes ya pueden reservar su cupo.") }
                            : { title: t("¡Disponibilidad agregada correctamente!"), text: t("Tus clientes ya pueden reservar en esas fechas.") })}
                        onShowDay={showDay}
                        calendar={(dates, onDay) => renderCalendar(dates, day => { setSelected(day); onDay(day); })} />}
            </div>}
            {/* La misma Agenda, para que se vea y funcione igual en los dos lugares. */}
            {!editing && <AppointmentCalendar mode="business" bare initialView="day" initialDay={selected} ownerId={ownerId} businessId={businessId}
                refresh={agendaRefresh + refresh} onCreate={onCreate} onDayChange={showDay} onChange={() => setReload(value => value + 1)} />}
            {blocking && <BlockEditor businessId={businessId} ownerId={ownerId} today={today} day={selected} headingRef={calendarHeading}
                onShowDay={showDay} onDraftStateChange={onDraftStateChange} onClose={() => requestEditorChange(stopBlocking)} onChange={changed} />}
            </div>
            {/* Lo configurado para el día elegido en el calendario: aquí se edita o se quita. */}
            {!editing && !loadError && <details id="schedule-day-detail" className={card} aria-busy={!data}>
                <summary className="-my-2.5 cursor-pointer py-2.5 font-semibold">{t("Horarios configurados del")} <span>{dateName.format(selectedDay).replace(",", "")}</span></summary>
                <div className="mt-3">
                    <h3 id="schedule-day" ref={dayHeadingRef} tabIndex={-1} className="sr-only">{dateName.format(selectedDay)}</h3>
                    {!data && <p className="text-sm text-neutral-600">{t("Cargando…")}</p>}
                    {view.replaces && <p className="mt-1 text-sm text-brand-800">{t("El horario habitual se reemplazó para este día.")}</p>}
                    {data && !loadError && !view.recurring.length && !view.entries.length && !view.dated.length && !view.blocks.length && <p className="mt-2 text-sm text-neutral-600">{t("Sin horarios configurados para este día.")}</p>}
                    <ul className="mt-2 space-y-2">
                        {view.recurring.map(row => !isManaged(row)
                            ? <LegacyHours key={`weekly-${row.id}`} kind="weekly" id={row.id} service={row.service.name} hours={spokenHours(row.startTime, row.endTime)}
                                scope={t("todos los {day}", { day: weekdayName.format(selectedDay) })} note={t("Horario habitual")} onRemoved={() => void legacyRemoved()} />
                            : <li key={`weekly-${row.id}`} className="min-w-0 rounded-lg bg-neutral-50 p-3 text-sm break-words">
                                <strong>{row.service.name}</strong> · {spokenHours(row.startTime, row.endTime)}{row.venueId !== null && ` · ${venues.find(venue => venue.id === row.venueId)?.name ?? ""}`}
                                <span className="block text-xs text-neutral-600">{t("Horario habitual")}</span>
                            </li>)}
                        {openings.map(({ row, rows }) => <LegacyHours key={`dated-${row.id}`} kind="dated" id={row.id} hours={`${spokenHours(row.startTime, row.endTime)}${row.venueId === null ? "" : ` · ${venues.find(venue => venue.id === row.venueId)?.name ?? ""}`}`}
                            service={rows.length === 1 ? row.service.name : services?.every(service => rows.some(item => item.service.id === service.id)) ? t("Todos tus servicios") : rows.map(item => item.service.name).join(", ")}
                            endpoint={rows.length > 1 ? `${endpoint}&openingId=${row.id}` : undefined}
                            scope={dateName.format(selectedDay)} note={row.status === "available" ? t("Apertura puntual") : t("Bloqueo por servicio")} onRemoved={() => void legacyRemoved()} />)}
                        {view.blocks.map(block => <li key={`block-${block.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-blocked-100 p-3 text-sm text-blocked-900">
                            <p className="min-w-0"><Mark tone="block" /><strong>{block.reason || t("Tiempo bloqueado")}</strong> · {blockText(block.startsAt, block.endsAt)}</p>
                            <button type="button" className={`${action} min-h-11 bg-surface`} aria-label={t("Quitar bloqueo, {startsAt}", { startsAt: blockText(block.startsAt, block.endsAt) })} onClick={() => void unblock(block)}><AppIcon name="remove" className="size-4 shrink-0" />{t("Quitar bloqueo")}</button>
                        </li>)}
                        {view.entries.map(entry => {
                            const reservations = entry.slots.flatMap(slot => slot.appointments);
                            const confirmed = reservations.filter(item => item.status === "confirmed").length;
                            const group = entry.mode === "GROUP";
                            const remaining = entry.slots.reduce((total, slot) => total +
                                (slot.blocked || +new Date(slot.startsAt) <= Date.now() ? 0 : entry.capacity - slot.appointments.length), 0);
                            return <li key={entry.id} className={`min-w-0 rounded-lg p-3 break-words ${group ? "bg-brand-50" : "bg-brand-50"}`}>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="min-w-0 text-sm">
                                        <strong>{entry.service.name}</strong> · {entry.venue.name}
                                        <p className="text-xs text-neutral-700"><Mark tone={group ? "group" : "individual"} />{group ? t("Evento grupal") : t("Sesiones individuales")} · {entry.durationMinutes} {t("min")}</p>
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                        <button type="button" className={action} disabled={reservations.length > 0 || selected < today || removing !== null}
                                            onClick={() => start({ kind: "dated", mode: entry.mode, entry, edit: true })}><AppIcon name="edit" className="size-4 shrink-0" />{t("Editar")}</button>
                                        <button type="button" className={action} disabled={removing !== null} onClick={() => start({ kind: "dated", mode: entry.mode, entry, edit: false })}>{t("Duplicar")}</button>
                                        <button type="button" className={`${action} text-danger-800`} disabled={reservations.length > 0 || removing !== null}
                                            onClick={() => void remove(entry)}><AppIcon name="remove" className="size-4 shrink-0" />{t("Eliminar")}</button>
                                    </div>
                                </div>
                                <p className="mt-1 text-sm">{group ? t("{count} / {capacity} participantes · {remaining} cupos disponibles", { count: reservations.length, capacity: entry.capacity, remaining }) :
                                    t("{confirmed} confirmadas · {remaining} turnos disponibles", { confirmed, remaining })}</p>
                                <ul className="mt-2 flex flex-wrap gap-1.5 text-xs">
                                    {entry.slots.map(slot => <li key={slot.id} className="rounded bg-surface px-2 py-1">
                                        {spokenHours(time(slot.startsAt), time(slot.endsAt))}{slot.blocked ? ` ${t("· Bloqueado")}` : !group && slot.appointments.length ? ` ${t("· Reservado")}` : ""}
                                    </li>)}
                                </ul>
                                {reservations.length > 0 && <p className="mt-2 text-xs text-neutral-700">{t("Para editar o eliminar este horario, cancela primero las reservas desde Agenda.")}</p>}
                            </li>;
                        })}
                    </ul>
                </div>
            </details>}
            <div hidden={!data || !services || Boolean(loadError)} ><details className={card}>
                <summary className="-my-2.5 cursor-pointer py-2.5 font-semibold">{t("Lugares de atención")}</summary>
                <ul className="mt-3 space-y-2">
                    {venues.map(venue => <li key={venue.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-neutral-50 p-3 text-sm">
                        <div className="min-w-0 max-w-full break-words"><strong>{venue.name}</strong> · {venue.state ? t("Activo") : t("Inactivo")}
                            {venue.address && <p className="break-words text-neutral-600">{venue.address}</p>}</div>
                        <button type="button" className={action} onClick={() => setEditingVenue(venue.id)}><AppIcon name="edit" className="size-4 shrink-0" />{t("Editar lugar")}</button>
                    </li>)}
                </ul>
                <button type="button" className={`${panelSecondary} mt-2`} onClick={() => setEditingVenue("new")}>{t("+ Agregar lugar")}</button>
                {editingVenue !== null && <VenueEditor key={editingVenue} endpoint={venueEndpoint}
                    initial={activeVenue} onSave={saveVenue} onClose={() => setEditingVenue(null)} />}
            </details></div>
        </section>
    );
}
