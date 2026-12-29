"use client";

import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import CalendarToolbar from "@/app/components/calendar/CalendarToolbar";
import MonthGrid, { CalendarKeyboardHelp } from "@/app/components/calendar/MonthGrid";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { apiDelete, apiGet } from "@/app/lib/api/client";
import { calendarDate, calendarInstant, dayKey, monthDays, parseDay, weekDays } from "@/app/lib/calendar";
import AppointmentCalendar from "./AppointmentCalendar";
import { isManaged, type AvailabilityEntry, type ScheduleMode, type Venue } from "@/app/lib/flexible-schedule";
import { compactTime, dayLength, type Block } from "./agenda-events";
import LegacyHours from "./LegacyHours";
import BlockDialog, { type BlockRequest } from "./BlockDialog";
import { blockText, spokenHours, scheduleBlockRange } from "./schedule-block-form";
import { loadCatalogs, type Service } from "./business-catalogs";
import { panelSecondary } from "./panel-styles";
import { action, card, daysOfWeek, VenueEditor } from "./schedule-controls";
import { choice, DatedEditor, WeeklyEditor, weeklyDays, type WeeklyRow } from "./schedule-editors";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import WeeklyHoursGrid, { type ScheduleColumn } from "./WeeklyHoursGrid";
import DiscardDraftDialog from "@/app/components/ui/DiscardDraftDialog";

type DatedRow = Omit<WeeklyRow, "weekDay"> & { date: string; status: string; replacesWeekly: boolean };
type CalendarData = { entries: AvailabilityEntry[]; venues: Venue[]; weekly: WeeklyRow[]; dated: DatedRow[]; blocks: Block[] };
type Editor = { kind: "weekly" } | { kind: "dated"; mode: ScheduleMode; entry?: AvailabilityEntry; edit: boolean };
const monthName = new Intl.DateTimeFormat("es-CR", { month: "long", year: "numeric", timeZone: "UTC" });
const dateName = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const weekdayName = {
    format(date: Date) {
        const name = daysOfWeek[(date.getUTCDay() + 6) % 7][1].toLowerCase();
        return name.endsWith("s") ? name : `${name}s`;
    }
};
const removalDateName = new Intl.DateTimeFormat("es-CR", { dateStyle: "full", timeZone: "UTC" });
const columnDate = new Intl.DateTimeFormat("es-CR", { weekday: "short", day: "numeric", timeZone: "UTC" });
const periodDate = new Intl.DateTimeFormat("es-CR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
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

export default function AvailabilityPlanner({ businessId, ownerId, onDraftStateChange: notifyDraftStateChange, onEditingChange }: {
    businessId: number; ownerId: number; onDraftStateChange?: (state: { dirty: boolean; busy: boolean }) => void;
    /** Avisa si se está cambiando algo o solo mirando. */ onEditingChange?: (editing: boolean) => void;
}) {
    const today = calendarDate(new Date());
    const [month, setMonth] = useState(() => parseDay(`${today.slice(0, 7)}-01`)!);
    const [selected, setSelected] = useState(today);
    /** Bloquear unas horas (semana) o varios días (mes). */
    const [blockDays, setBlockDays] = useState(false);
    const [agendaRefresh, setAgendaRefresh] = useState(0);
    const [catalogResult, setCatalogResult] = useState<{ key: string; services?: Service[]; error?: string } | null>(null);
    const [scheduleResult, setScheduleResult] = useState<{ key: string; data?: CalendarData; error?: string } | null>(null);
    const [venues, setVenues] = useState<Venue[]>([]);
    const [reload, setReload] = useState(0);
    const [blocking, setBlocking] = useState(false);
    const [firstDay, setFirstDay] = useState("");
    const [blockRequest, setBlockRequest] = useState<BlockRequest | null>(null);
    const [blockError, setBlockError] = useState("");
    const calendarHeading = useRef<HTMLHeadingElement>(null);
    const [catalogRetry, setCatalogRetry] = useState(0);
    const [notice, setNotice] = useState("");
    const [actionError, setActionError] = useState("");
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
    const [removal, setRemoval] = useState<AvailabilityEntry | null>(null);
    const deleting = useRef(false);
    const removalTrigger = useRef<HTMLElement | null>(null);
    const removalHeading = useRef<HTMLHeadingElement>(null);
    const removalError = useRef<HTMLParagraphElement>(null);
    const removalHeadingId = useId();
    const keyboardHelpId = useId();
    useEffect(() => { if (removal) removalHeading.current?.focus(); }, [removal]);
    useEffect(() => { if (actionError) removalError.current?.focus(); }, [actionError]);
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
            setRemoval(null);
            editorTrigger.current = trigger;
            setNotice("");
            setActionError("");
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
        if (deleting.current) return;
        requestEditorChange(() => {
            onDraftStateChange({ dirty: false, busy: false });
            setEditor(null);
            setRemoval(null);
            setNotice("");
            setBlocking(true);
            setFirstDay("");
            setBlockError("");
            if (selected < today) goToday();
            setBlockDays(false);
            focusCalendar();
        });
    }

    function stopBlocking() {
        setBlocking(false);
        focusCalendar();
    }

    /** Al cambiar de pestaña la pantalla no salta: solo sube si las pestañas quedaron fuera de la vista. */
    function showTabs() {
        const panel = tabs.current, top = panel?.getBoundingClientRect().top ?? 0;
        if (panel && top < 70) panel.scrollIntoView({ block: "start" });
    }

    function showCalendar() {
        if (blocking) stopBlocking();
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

    function askBlock(start: string, end: string, wholeDays: boolean) {
        const range = scheduleBlockRange(start, end, wholeDays);
        setBlockError(range.ok ? "" : range.error);
        if (range.ok) setBlockRequest({ kind: "add", ...range.data });
    }

    function blockHours(day: string, from: number, to: number) {
        setSelected(day);
        if (from === 0 && to === 1440) return askBlock(day, day, true);
        const clock = (value: number) => `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
        const next = dayKey(new Date(+parseDay(day)! + dayLength));
        askBlock(`${day}T${clock(from)}`, to === 1440 ? `${next}T00:00` : `${day}T${clock(to)}`, false);
    }

    function pickBlockDay(day: string) {
        if (!firstDay) { setFirstDay(day); setBlockError(""); return; }
        setFirstDay("");
        askBlock(day < firstDay ? day : firstDay, day < firstDay ? firstDay : day, true);
    }

    function askUnblock(id: number) {
        const block = data?.blocks.find(item => item.id === id);
        if (block) setBlockRequest({ kind: "remove", id, startsAt: block.startsAt, endsAt: block.endsAt });
    }

    function blockSaved(message: string) {
        setBlockRequest(null);
        setBlocking(false);
        setNotice(message);
        changed();
        focusCalendar();
    }

    function changed() {
        setAgendaRefresh(value => value + 1);
        setReload(value => value + 1);
    }

    function legacyRemoved() {
        setNotice("Horario eliminado.");
        changed();
        requestAnimationFrame(() => dayHeadingRef.current?.focus());
    }

    function retryLoading() {
        if (catalogs?.error) setCatalogRetry(value => value + 1);
        changed();
    }

    function saved(message: string) {
        onDraftStateChange({ dirty: false, busy: false });
        closeEditor();
        setNotice(message);
        changed();
    }

    function saveVenue(venue: Venue) {
        setVenues(list => [...list.filter(item => item.id !== venue.id), venue].sort((a, b) => a.name.localeCompare(b.name)));
        setEditingVenue(null);
        changed();
    }

    function askRemoval(entry: AvailabilityEntry) {
        if (deleting.current) return;
        removalTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setEditor(null);
        setRemoval(entry);
        setActionError("");
        setNotice("");
    }

    function cancelRemoval() {
        if (deleting.current) return;
        setRemoval(null);
        setActionError("");
        requestAnimationFrame(() => {
            const target = removalTrigger.current;
            if (target?.isConnected && !(target instanceof HTMLButtonElement && target.disabled)) target.focus();
            else headingRef.current?.focus();
        });
    }

    async function remove() {
        if (!removal || deleting.current) return;
        deleting.current = true;
        setRemoving(removal.id);
        setActionError("");
        try {
            const result = await apiDelete(`${endpoint}&id=${removal.id}`);
            if (result.ok) {
                setRemoval(null);
                setNotice("Disponibilidad eliminada.");
                changed();
                requestAnimationFrame(() => headingRef.current?.focus());
            } else {
                setActionError(result.message);
                if (result.status === 409 || result.status === 404) changed();
            }
        } finally {
            deleting.current = false;
            setRemoving(null);
        }
    }

    function renderCalendar(selection: string[], onSelect: (day: string) => void, picking: "publish" | "block") {
        const seen = new Map<string, Marker["tone"]>();
        return (
            <div className="overflow-hidden rounded-2xl border border-line bg-white">
                <div className="px-3"><CalendarToolbar compact atStart={dayKey(month).slice(0, 7) <= today.slice(0, 7)} label={monthName.format(month)}
                    onMove={offset => setMonth(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + offset, 1)))} onToday={() => setMonth(parseDay(`${today.slice(0, 7)}-01`)!)} /></div>
                <CalendarKeyboardHelp id={keyboardHelpId} hidden />
                <MonthGrid keyboardHelpId={keyboardHelpId} className="gap-0.5 px-2 pb-2">
                    {days.map(date => {
                        const day = dayKey(date);
                        const { entries, recurring, dated, blocks } = itemsFor(day);
                        const markers: Marker[] = [
                            ...entries.map(entry => ({ text: `${entry.venue.name} · ${entry.service.name}`, tone: entry.mode === "GROUP" ? "group" as const : "individual" as const })),
                            ...(recurring.length ? [{ text: "Horario habitual", tone: "weekly" as const }] : []),
                            ...(dated.some(row => row.status === "available") ? [{ text: "Apertura puntual", tone: "individual" as const }] : []),
                            ...(blocks.length || dated.some(row => row.status !== "available") ? [{ text: "Bloqueo", tone: "block" as const }] : [])
                        ];
                        // El horario habitual está en casi todos los días: aquí solo se marca lo especial.
                        const shown = markers.filter(marker => marker.tone !== "weekly");
                        for (const marker of shown) seen.set(marker.tone === "group" ? "Evento grupal" : marker.tone === "individual" && marker.text !== "Apertura puntual" ? "Horario personalizado" : marker.text, marker.tone);
                        return <button key={day} data-calendar-day={day} type="button" aria-pressed={selection.includes(day)} aria-current={day === today ? "date" : undefined}
                            aria-label={`${dateName.format(date)}${markers.length ? `, ${markers.map(marker => marker.text).join(", ")}` : ""}`}
                            disabled={day < today}
                            onClick={() => onSelect(day)}
                            className={`relative flex min-h-11 min-w-0 flex-col items-center justify-center rounded-xl p-1 text-xs focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-brand-600 disabled:opacity-45 lg:min-h-10 ${selection.includes(day) ? picking === "block" ? "bg-blocked-200" : "bg-success-200 hover:bg-success-300" : "bg-white hover:bg-brand-50"} ${date.getUTCMonth() !== month.getUTCMonth() ? "text-neutral-500" : "text-neutral-900"}`}>
                            {selection.includes(day) && <span className={`absolute top-1 right-1 ${picking === "block" ? "text-blocked-900" : "text-success-700"}`}><AppIcon name={picking === "block" ? "block" : "success"} className="size-3 stroke-[3]" /></span>}
                            <span className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full font-semibold ${day === today ? "text-brand-800 ring-1 ring-brand-700 ring-inset" : ""}`}>{date.getUTCDate()}</span>
                            {/* Al elegir fechas, lo que ya hay son puntos, como en el celular. */}
                            <span className="absolute bottom-1 flex gap-0.5">
                                {shown.slice(0, 3).map((marker, i) => <span key={i} title={marker.text} className={`block size-1.5 rounded-full ${dots[marker.tone]}`} />)}
                            </span>
                        </button>;
                    })}
                </MonthGrid>
                {seen.size > 0 && <ul aria-label="Lo que ya tienes" className="flex flex-wrap gap-x-4 gap-y-1 px-4 pb-3 text-xs text-neutral-600">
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
    const weekStart = new Date(+selectedDay - ((selectedDay.getUTCDay() + 6) % 7) * dayLength);
    const visibleDates = Array.from({ length: 7 }, (_, index) => new Date(+weekStart + index * dayLength));
    const now = new Date();
    const [nowHour, nowMinute] = time(now).split(":").map(Number);
    // Horas configuradas y bloqueos, no cupos libres: las reservas se ven en la pestaña Calendario.
    const blockColumns: ScheduleColumn[] = visibleDates.map(date => {
        const day = dayKey(date);
        const items = itemsFor(day);
        // Con su propio color: fechas agregadas y eventos grupales se distinguen del horario habitual.
        const special = [
            ...items.dated.filter(row => row.status === "available").map(row => ({ start: row.startTime, end: row.endTime, tone: "individual" as const })),
            ...items.entries.flatMap(entry => entry.slots.filter(slot => !slot.blocked).map(slot => ({ start: time(slot.startsAt), end: +new Date(slot.endsAt) >= +items.end ? "24:00" : time(slot.endsAt), tone: entry.mode === "GROUP" ? "group" as const : "individual" as const })))
        ];
        const ranges = [...items.recurring.map(row => ({ start: row.startTime, end: row.endTime })), ...special.map(({ start, end }) => ({ start, end }))];
        const blocks = [
            ...items.dated.filter(row => row.status !== "available").map(row => ({ start: row.startTime, end: row.endTime })),
            ...items.blocks.map(block => ({ start: +new Date(block.startsAt) <= +items.begin ? "00:00" : time(block.startsAt), end: +new Date(block.endsAt) >= +items.end ? "24:00" : time(block.endsAt), id: block.id })),
            ...items.entries.flatMap(entry => entry.slots.filter(slot => slot.blocked).map(slot => ({ start: time(slot.startsAt), end: +new Date(slot.endsAt) >= +items.end ? "24:00" : time(slot.endsAt) })))
        ];
        return { key: day, label: dateName.format(date), short: columnDate.format(date), hours: ranges, special, blocks, pastUntil: day < today ? 1440 : day === today ? nowHour * 60 + nowMinute : 0 };
    });
    const activeVenue = venues.find(venue => venue.id === editingVenue);
    const unavailable = !data || !services || removing !== null;
    const editorProps = { venueEndpoint, services: services ?? [], venues, onAddVenue: saveVenue, onClose: closeEditor };

    return (
        <section lang="es" aria-labelledby="availability-heading" className="relative min-w-0 space-y-5 text-neutral-900">
            {pendingEditorChange && <DiscardDraftDialog label="Descartar borrador de disponibilidad"
                question="¿Descartar los cambios de disponibilidad?"
                description="Las fechas y horas que preparaste aún no se han guardado. Si sales, perderás este borrador; los horarios publicados y las reservas se conservan."
                onKeep={keepDraft} onDiscard={() => {
                    const run = pendingEditorChange.run;
                    onDraftStateChange({ dirty: false, busy: false });
                    setPendingEditorChange(null);
                    run();
                }} />}
            <h2 id="availability-heading" ref={headingRef} tabIndex={-1} className="sr-only">Tu disponibilidad</h2>
            {removal && <section aria-labelledby={removalHeadingId} aria-busy={removing !== null}
                onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); cancelRemoval(); } }}
                className={`${card} space-y-3 border-danger-200`}>
                <h3 id={removalHeadingId} ref={removalHeading} tabIndex={-1} className="font-bold text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600">¿Eliminar esta disponibilidad?</h3>
                <p className="text-sm break-words"><strong>{removal.service.name}</strong> · {removal.venue.name}</p>
                <p className="text-sm first-letter:uppercase">{removalDateName.format(parseDay(removal.date)!)} · Hora de Costa Rica</p>
                <p className="text-sm">{removal.hours.map(hour => spokenHours(hour.start, hour.end)).join(", ")} · {removal.mode === "GROUP" ? "Sesión grupal" : "Citas individuales"}</p>
                <p className="text-sm text-neutral-600">Se quitarán estos horarios. Tus otros horarios y reservas no cambian. Si estos horarios tienen reservas activas, no se podrán eliminar.</p>
                {removal.replacesWeekly && <p className="text-sm text-brand-900">Esta configuración dejará de reemplazar el horario habitual. Otros horarios personalizados de la fecha pueden seguir reemplazándolo.</p>}
                {actionError && <p ref={removalError} tabIndex={-1} role="alert" className="rounded-lg bg-danger-50 p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{actionError}</p>}
                <div className="flex flex-wrap gap-2">
                    <button type="button" className={`${panelSecondary} min-h-11 text-danger-800`} disabled={removing !== null} onClick={() => void remove()}>{removing === null && <AppIcon name="remove" className="size-4 shrink-0" />}{removing !== null ? "Eliminando…" : "Eliminar disponibilidad"}</button>
                    <button type="button" className={`${panelSecondary} min-h-11`} disabled={removing !== null} onClick={cancelRemoval}>Conservar disponibilidad</button>
                </div>
            </section>}
            {/* Pestañas sobre una línea: la elegida lleva fondo claro, letra gruesa y subrayado. */}
            <div ref={tabs} className="scroll-mt-4 rounded-card border border-line bg-white shadow-card">
            <div role="group" aria-label="Qué quieres hacer" className="mx-1.5 flex items-stretch gap-0.5 border-b border-line pt-1.5 sm:mx-5 sm:gap-1 sm:pt-3">
                <Tab icon="calendar" name="Calendario" short="Calendario" active={!editing} disabled={removing !== null} onOpen={showCalendar} />
                <Tab icon={managed.length ? "edit" : "hours"} short="Horario" active={editor?.kind === "weekly"} disabled={unavailable} onOpen={() => start({ kind: "weekly" })}
                    name={loadError ? "Horario no disponible" : !data || !services ? "Cargando horario…" : managed.length ? "Editar horario" : "Configurar horario"} />
                <Tab icon="add" name="Agregar fechas" short="Fechas" active={editor?.kind === "dated" && editor.mode !== "GROUP"} disabled={unavailable} onOpen={() => start({ kind: "dated", mode: "INTERVALS", edit: false })} />
                <Tab icon="clients" name="Crear evento grupal" short="Grupal" active={editor?.kind === "dated" && editor.mode === "GROUP"} disabled={unavailable} onOpen={() => start({ kind: "dated", mode: "GROUP", edit: false })} />
                <Tab icon="block" name="Bloquear tiempo" short="Bloquear" active={blocking} disabled={!data || removing !== null} onOpen={startBlocking} />
            </div>
            {(editing ? loadError || !data || !services : loadError) && <div className="p-4 pb-0 sm:p-5 sm:pb-0"><RequestFeedback loading="Cargando disponibilidad…" error={loadError} onRetry={retryLoading} successFocusId="availability-heading" /></div>}
            {notice && <p role="status" className="mx-4 mt-4 flex items-center gap-2 rounded-2xl bg-success-100 px-4 sm:mx-5 py-2.5 text-sm font-semibold text-success-900"><AppIcon name="success" className="size-4 shrink-0 stroke-[2.5]" />{notice}</p>}
            {editor && <div ref={editorAnchor} tabIndex={-1} className="focus:outline-none">
                {editor.kind === "weekly" ? <WeeklyEditor {...editorProps} endpoint={`/api/v1/business-schedule/weekly?businessId=${businessId}`}
                    key={`weekly-${editorVersion}`} replaces={!managed.length && Boolean(data?.weekly.length)} rows={managed.length ? managed : shared} onClose={() => requestEditorChange(closeEditor)} onDraftStateChange={onDraftStateChange} onSave={() => saved("Horario habitual guardado. Se repite todas las semanas, en todos los meses.")} /> :
                    <DatedEditor key={`${editor.mode}-${editor.entry?.id ?? "new"}-${editor.edit}-${editorVersion}`} {...editorProps}
                        onClose={() => requestEditorChange(closeEditor)} onDraftStateChange={onDraftStateChange}
                        endpoint={endpoint} entry={editor.entry} edit={editor.edit} initialMode={editor.mode} hasWeekly={Boolean(data?.weekly.length)}
                        onSave={() => saved("Disponibilidad guardada.")}
                        onShowDay={showDay}
                        calendar={(dates, onDay) => renderCalendar(dates, day => { setSelected(day); onDay(day); }, "publish")} />}
            </div>}
            {blockRequest && <BlockDialog businessId={businessId} request={blockRequest} onClose={() => setBlockRequest(null)} onDone={blockSaved} />}
            {/* La misma Agenda, para que se vea y funcione igual en los dos lugares. */}
            {!editing && <AppointmentCalendar mode="business" bare initialView="day" initialDay={selected} ownerId={ownerId} businessId={businessId}
                refresh={agendaRefresh} onDayChange={showDay} onChange={() => setReload(value => value + 1)} />}
            {blocking && <div className="min-w-0 max-w-full space-y-3 p-4 sm:p-5" aria-busy={!data && !loadError}
                onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); stopBlocking(); } }}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 ref={calendarHeading} tabIndex={-1} className="text-xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-brand-600">¿Qué tiempo quieres bloquear?</h3>
                    <button type="button" className={panelSecondary} onClick={stopBlocking}>Cancelar</button>
                </div>
                <div role="group" aria-label="Qué bloquear" className="flex flex-wrap gap-2">
                    {([[false, "Unas horas o un día"], [true, "Varios días o vacaciones"]] as const).map(([days, label]) => <button key={label} type="button"
                        aria-pressed={blockDays === days} onClick={() => { setBlockDays(days); setFirstDay(""); setBlockError(""); }}
                        className={`${choice} sm:flex-none`}>{label}</button>)}
                </div>
                {blockError && <p role="alert" className="rounded-lg bg-danger-50 p-3 text-sm text-danger-800">{blockError}</p>}
                {!blockDays ? <div>
                    <CalendarToolbar compact label={`${periodDate.format(visibleDates[0])} – ${periodDate.format(visibleDates[6])}`} unit="semana"
                        onMove={offset => showDay(dayKey(new Date(+selectedDay + offset * 7 * dayLength)))} onToday={goToday} />
                    {/* Reserva el alto mientras carga otra semana, para que la página no salte. */}
                    {!data && !loadError && <div className="min-h-[38rem]" />}
                    {data && !loadError && <WeeklyHoursGrid key={`block-${visibleDates[0]}`} columns={blockColumns} label="Elige las horas que quieres bloquear" onSelect={blockHours} onBlock={askUnblock} />}
                </div> : <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-6">
                    <p role="status" className={`rounded-2xl p-4 text-sm lg:order-last ${firstDay ? "bg-blocked-100 font-semibold text-blocked-900" : "bg-neutral-50 text-neutral-700"}`}>
                        {firstDay ? `Desde el ${dateName.format(parseDay(firstDay)!).replace(",", "")}. Ahora toca el último día, o toca el mismo para bloquear solo ese.` : "Toca el primer día que no atiendes y luego el último."}</p>
                    {renderCalendar(firstDay ? [firstDay] : [], pickBlockDay, "block")}
                </div>}
            </div>}
            </div>
            {/* Lo configurado para el día elegido en el calendario: aquí se edita o se quita. */}
            {!editing && !loadError && <details id="schedule-day-detail" className={card} aria-busy={!data}>
                <summary className="cursor-pointer font-semibold">Horarios configurados del <span>{dateName.format(selectedDay).replace(",", "")}</span></summary>
                <div className="mt-3">
                    <h3 id="schedule-day" ref={dayHeadingRef} tabIndex={-1} className="sr-only">{dateName.format(selectedDay)}</h3>
                    {!data && <p className="text-sm text-neutral-600">Cargando…</p>}
                    {view.replaces && <p className="mt-1 text-sm text-brand-800">El horario habitual se reemplazó para este día.</p>}
                    {data && !loadError && !view.recurring.length && !view.entries.length && !view.dated.length && !view.blocks.length && <p className="mt-2 text-sm text-neutral-600">Sin horarios configurados para este día.</p>}
                    <ul className="mt-2 space-y-2">
                        {view.recurring.map(row => !isManaged(row)
                            ? <LegacyHours key={`weekly-${row.id}`} kind="weekly" id={row.id} service={row.service.name} hours={spokenHours(row.startTime, row.endTime)}
                                scope={`todos los ${weekdayName.format(selectedDay)}`} note="Horario habitual" onRemoved={legacyRemoved} />
                            : <li key={`weekly-${row.id}`} className="min-w-0 rounded-lg bg-neutral-50 p-3 text-sm break-words">
                                <strong>{row.service.name}</strong> · {spokenHours(row.startTime, row.endTime)}{row.venueId !== null && ` · ${venues.find(venue => venue.id === row.venueId)?.name ?? ""}`}
                                <span className="block text-xs text-neutral-600">Horario habitual</span>
                            </li>)}
                        {openings.map(({ row, rows }) => <LegacyHours key={`dated-${row.id}`} kind="dated" id={row.id} hours={`${spokenHours(row.startTime, row.endTime)}${row.venueId === null ? "" : ` · ${venues.find(venue => venue.id === row.venueId)?.name ?? ""}`}`}
                            service={rows.length === 1 ? row.service.name : services?.every(service => rows.some(item => item.service.id === service.id)) ? "Todos tus servicios" : rows.map(item => item.service.name).join(", ")}
                            endpoint={rows.length > 1 ? `${endpoint}&openingId=${row.id}` : undefined}
                            scope={dateName.format(selectedDay)} note={row.status === "available" ? "Apertura puntual" : "Bloqueo por servicio"} onRemoved={legacyRemoved} />)}
                        {view.blocks.map(block => <li key={`block-${block.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-blocked-100 p-3 text-sm text-blocked-900">
                            <p className="min-w-0"><Mark tone="block" /><strong>Tiempo bloqueado</strong> · {blockText(block.startsAt, block.endsAt)}</p>
                            <button type="button" className={`${action} min-h-11 bg-white`} aria-label={`Quitar bloqueo, ${blockText(block.startsAt, block.endsAt)}`} onClick={() => askUnblock(block.id)}><AppIcon name="remove" className="size-4 shrink-0" />Quitar bloqueo</button>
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
                                        <p className="text-xs text-neutral-700"><Mark tone={group ? "group" : "individual"} />{group ? "Evento grupal" : "Sesiones individuales"} · {entry.durationMinutes} min</p>
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                        <button type="button" className={action} disabled={reservations.length > 0 || selected < today || removing !== null}
                                            onClick={() => start({ kind: "dated", mode: entry.mode, entry, edit: true })}><AppIcon name="edit" className="size-4 shrink-0" />Editar</button>
                                        <button type="button" className={action} disabled={removing !== null} onClick={() => start({ kind: "dated", mode: entry.mode, entry, edit: false })}>Duplicar</button>
                                        <button type="button" className={`${action} text-danger-800`} disabled={reservations.length > 0 || removing !== null}
                                            onClick={() => askRemoval(entry)}><AppIcon name="remove" className="size-4 shrink-0" />Eliminar</button>
                                    </div>
                                </div>
                                <p className="mt-1 text-sm">{group ? `${reservations.length} / ${entry.capacity} participantes · ${remaining} cupos disponibles` :
                                    `${confirmed} confirmadas · ${remaining} turnos disponibles`}</p>
                                <ul className="mt-2 flex flex-wrap gap-1.5 text-xs">
                                    {entry.slots.map(slot => <li key={slot.id} className="rounded bg-white px-2 py-1">
                                        {spokenHours(time(slot.startsAt), time(slot.endsAt))}{slot.blocked ? " · Bloqueado" : !group && slot.appointments.length ? " · Reservado" : ""}
                                    </li>)}
                                </ul>
                                {reservations.length > 0 && <p className="mt-2 text-xs text-neutral-700">Para editar o eliminar este horario, cancela primero las reservas desde Agenda.</p>}
                            </li>;
                        })}
                    </ul>
                </div>
            </details>}
            <div hidden={!data || !services || Boolean(loadError)} ><details className={card}>
                <summary className="cursor-pointer font-semibold">Lugares de atención</summary>
                <ul className="mt-3 space-y-2">
                    {venues.map(venue => <li key={venue.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-neutral-50 p-3 text-sm">
                        <div className="min-w-0 max-w-full break-words"><strong>{venue.name}</strong> · {venue.state ? "Activo" : "Inactivo"}
                            {venue.address && <p className="break-words text-neutral-600">{venue.address}</p>}</div>
                        <button type="button" className={action} onClick={() => setEditingVenue(venue.id)}><AppIcon name="edit" className="size-4 shrink-0" />Editar lugar</button>
                    </li>)}
                </ul>
                <button type="button" className={`${panelSecondary} mt-2`} onClick={() => setEditingVenue("new")}>+ Agregar lugar</button>
                {editingVenue !== null && <VenueEditor key={editingVenue} endpoint={venueEndpoint}
                    initial={activeVenue} onSave={saveVenue} onClose={() => setEditingVenue(null)} />}
            </details></div>
        </section>
    );
}
