"use client";

import AppIcon from "@/app/components/ui/AppIcon";
import ViewSwitcher, { type CalendarViewKey } from "@/app/components/calendar/ViewSwitcher";
import CalendarToolbar from "@/app/components/calendar/CalendarToolbar";
import MonthGrid, { CalendarKeyboardHelp } from "@/app/components/calendar/MonthGrid";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { apiDelete, apiGet } from "@/app/lib/api/client";
import { calendarDate, calendarInstant, dayKey, monthDays, parseDay, weekDays } from "@/app/lib/calendar";
import type { AvailabilityEntry, ScheduleMode, Venue } from "@/app/lib/flexible-schedule";
import { compactTime, dayLength, type Block } from "./agenda-events";
import LegacyHours from "./LegacyHours";
import BlockDialog, { type BlockRequest } from "./BlockDialog";
import { blockText, scheduleBlockRange } from "./schedule-block-form";
import { loadCatalogs, type Service } from "./business-catalogs";
import { panelPrimary, panelSecondary } from "./panel-styles";
import { action, card, daysOfWeek, VenueEditor } from "./schedule-controls";
import { DatedEditor, WeeklyEditor, weeklyDays, type WeeklyRow } from "./schedule-editors";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import WeeklyHoursGrid, { type ScheduleColumn } from "./WeeklyHoursGrid";
import DiscardDraftDialog from "@/app/components/ui/DiscardDraftDialog";

type DatedRow = Omit<WeeklyRow, "weekDay" | "venueId"> & { date: string; status: string };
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
const color = {
    individual: "bg-brand-100 text-brand-950",
    group: "bg-brand-100 text-brand-950",
    weekly: "bg-success-100 text-success-900",
    block: "bg-danger-100 text-danger-800"
};
const dots = {
    individual: "max-sm:bg-brand-500", group: "max-sm:bg-brand-600",
    weekly: "max-sm:bg-success-500", block: "max-sm:bg-danger-500"
};
const tab = "min-h-11 min-w-0 flex-1 rounded-xl px-3 py-2 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50 aria-pressed:bg-brand-100 aria-pressed:text-brand-800";
const compactDot = { individual: "bg-brand-500", group: "bg-brand-600", weekly: "bg-neutral-500", block: "bg-danger-500" };
const marks: Partial<Record<keyof typeof color, "success" | "close">> = { weekly: "success", block: "close" };
function Mark({ tone }: { tone: keyof typeof color }) {
    return marks[tone] ? <AppIcon name={marks[tone]} className="mr-1 inline size-3 shrink-0 stroke-[3] align-[-1px]" /> : null;
}
type Marker = { text: string; tone: keyof typeof color };

function time(value: string | Date) {
    return compactTime.format(new Date(value));
}

export default function AvailabilityPlanner({ businessId, onDraftStateChange: notifyDraftStateChange, onViewAgenda }: {
    businessId: number; onDraftStateChange?: (state: { dirty: boolean; busy: boolean }) => void; onViewAgenda?: () => void;
}) {
    const today = calendarDate(new Date());
    const [month, setMonth] = useState(() => parseDay(`${today.slice(0, 7)}-01`)!);
    const [selected, setSelected] = useState(today);
    const [calendarView, setCalendarView] = useState<CalendarViewKey>("week");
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

    const managed = data?.weekly.filter(row => row.venueId !== null) ?? [];
    const managedServices = new Set(managed.map(row => row.service.id));
    const weekly = data?.weekly.filter(row => row.venueId === null ? !managedServices.has(row.service.id) :
        venues.some(venue => venue.id === row.venueId && venue.state)) ?? [];
    const habitual = weeklyDays(managed);
    const common = Object.values(habitual)[0];
    // El calendario parte del horario que ya rige cuando todos los servicios comparten el mismo.
    const shared = (() => {
        const rows = (data?.weekly ?? []).filter(row => services?.some(service => service.id === row.service.id))
            .map(row => ({ ...row, weekDay: weekDays.find(day => day.toLowerCase() === row.weekDay.toLowerCase()) ?? row.weekDay }));
        const byService = [...new Set(rows.map(row => row.service.id))].map(id => weeklyDays(rows.filter(row => row.service.id === id)));
        const same = byService.every(value => daysOfWeek.every(([day]) => JSON.stringify(value[day]) === JSON.stringify(byService[0][day])));
        return same && byService.length && Object.values(byService[0]).every(hours => hours.length <= 2) ? rows : [];
    })();
    const commonHours = common && Object.values(habitual).every(hours => JSON.stringify(hours) === JSON.stringify(common));
    const weekdays = daysOfWeek.filter(([key]) => habitual[key]).map(([, label]) => label.toLowerCase());
    const summary = managed.length
        ? `${weekdays.length === 5 && weekdays[0] === "lunes" && weekdays[4] === "viernes" ? "Lunes a viernes" : weekdays.join(", ")} · ${commonHours ? common.map(hour => `${hour.start} a ${hour.end}`).join(" y ") : "horarios por día"}`
        : data?.weekly.length ? "Ya tienes horarios semanales por servicio." : "";

    function itemsFor(day: string) {
        const date = parseDay(day)!;
        const entries = data?.entries.filter(entry => entry.date === day) ?? [];
        const replaces = entries.some(entry => entry.replacesWeekly && venues.some(venue => venue.id === entry.venue.id && venue.state));
        const recurring = replaces ? [] : weekly.filter(row => row.weekDay.toLowerCase() === weekDays[date.getUTCDay()].toLowerCase());
        const dated = data?.dated.filter(row => row.date === day) ?? [];
        const begin = calendarInstant(day, "00:00");
        const end = new Date(+begin + dayLength);
        const blocks = data?.blocks.filter(block => +new Date(block.startsAt) < +end && +new Date(block.endsAt) > +begin) ?? [];
        return { entries, recurring, dated, blocks, replaces, begin, end };
    }

    function changeMonth(offset: number, selecting: boolean) {
        const next = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + offset, 1));
        setMonth(next);
        if (!selecting) setSelected(dayKey(next));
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
                editorAnchor.current?.scrollIntoView({ block: "start" });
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
            if (calendarView === "month") setCalendarView("week");
            focusCalendar();
        });
    }

    function stopBlocking() {
        setBlocking(false);
        focusCalendar();
    }

    function focusCalendar() {
        requestAnimationFrame(() => {
            calendarHeading.current?.focus({ preventScroll: true });
            calendarHeading.current?.scrollIntoView({ block: "start" });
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

    function renderCalendar(selection: string[], onSelect: (day: string) => void, picking?: "publish" | "block") {
        const selecting = Boolean(picking);
        // Junto a las horas el calendario es pequeño: las etiquetas pasan a puntos, como en el celular.
        const compact = picking === "publish";
        const seen = new Map<string, Marker["tone"]>();
        return (
            <div className={`overflow-hidden border border-line bg-white ${compact ? "rounded-2xl" : "rounded-card"}`}>
                <div className={compact ? "px-3" : "px-3 sm:px-5"}><CalendarToolbar compact={compact} label={monthName.format(month)} onMove={offset => changeMonth(offset, selecting)} onToday={() => {
                    setMonth(parseDay(`${today.slice(0, 7)}-01`)!);
                    if (!selecting) setSelected(today);
                }} /></div>
                <CalendarKeyboardHelp id={keyboardHelpId} hidden />
                <MonthGrid keyboardHelpId={keyboardHelpId} className={compact ? "gap-0.5 px-2 pb-2" : "gap-px bg-brand-100"}>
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
                        const shown = compact ? markers.filter(marker => marker.tone !== "weekly") : markers;
                        if (compact) for (const marker of shown) seen.set(marker.tone === "group" || entries.length && marker.tone === "individual" && marker.text !== "Apertura puntual" ? "Horario personalizado" : marker.text, marker.tone);
                        return <button key={day} data-calendar-day={day} type="button" aria-pressed={selection.includes(day)} aria-current={day === today ? "date" : undefined}
                            aria-label={`${dateName.format(date)}${markers.length ? `, ${markers.map(marker => marker.text).join(", ")}` : ""}`}
                            disabled={selecting && day < today}
                            onClick={() => onSelect(day)}
                            className={`relative min-w-0 p-1 text-xs focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-brand-600 disabled:opacity-45 ${compact ? "flex min-h-11 flex-col items-center justify-center rounded-xl lg:min-h-10" : "min-h-12 text-left align-top sm:min-h-22 sm:p-1.5"} ${picking && selection.includes(day) ? picking === "block" ? "bg-danger-100 hover:bg-danger-200" : "bg-success-200 hover:bg-success-300" : "bg-white hover:bg-brand-50"} ${picking ? "" : "aria-pressed:bg-brand-50 aria-pressed:ring-2 aria-pressed:ring-brand-500 aria-pressed:ring-inset"} ${date.getUTCMonth() !== month.getUTCMonth() ? "text-neutral-500" : "text-neutral-900"}`}>
                            {picking && selection.includes(day) && <span className={`absolute ${compact ? "top-1 right-1" : "top-1.5 right-1 max-[22rem]:top-1 max-[22rem]:right-0.5 sm:right-1.5"} ${picking === "block" ? "text-danger-600" : "text-success-700"}`}><AppIcon name={picking === "block" ? "close" : "success"} className={compact ? "size-3 stroke-[3]" : "size-4 stroke-[2.5] max-[22rem]:size-3"} /></span>}
                            <span className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full font-semibold ${day === today ? "bg-brand-700 text-white" : ""}`}>{date.getUTCDate()}</span>
                            <span className={compact ? "absolute bottom-1 flex gap-0.5" : "mt-0.5 flex flex-wrap gap-0.5 sm:block sm:space-y-0.5"}>
                                {shown.slice(0, 3).map((marker, i) => <span key={i} title={marker.text} className={`block size-1.5 rounded-full ${compact ? compactDot[marker.tone] : `sm:h-auto sm:w-full sm:rounded sm:px-1 sm:break-words ${color[marker.tone]} ${dots[marker.tone]}`}`}>
                                    {!compact && <span className="hidden sm:inline"><Mark tone={marker.tone} />{marker.text}</span>}
                                </span>)}
                                {!compact && markers.length > 3 && <span className="hidden px-1 text-[10px] sm:block">+{markers.length - 3}</span>}
                            </span>
                        </button>;
                    })}
                </MonthGrid>
                {compact && seen.size > 0 && <ul aria-label="Lo que ya tienes" className="flex flex-wrap gap-x-4 gap-y-1 px-4 pb-3 text-xs text-neutral-600">
                    {[...seen].map(([text, tone]) => <li key={text} className="flex items-center gap-1.5"><span aria-hidden="true" className={`size-1.5 rounded-full ${compactDot[tone]}`} />{text}</li>)}
                </ul>}
            </div>
        );
    }

    const view = itemsFor(selected);
    const selectedDay = parseDay(selected)!;
    const weekStart = new Date(+selectedDay - ((selectedDay.getUTCDay() + 6) % 7) * dayLength);
    const visibleDates = calendarView === "day" ? [selectedDay] : Array.from({ length: 7 }, (_, index) => new Date(+weekStart + index * dayLength));
    // Esta cuadrícula muestra horas configuradas y bloqueos, no cupos libres.
    // Las reservas reales se consultan en Agenda y el servidor calcula qué turnos aún se pueden reservar.
    const hourColumns: ScheduleColumn[] = visibleDates.map(date => {
        const day = dayKey(date);
        const items = itemsFor(day);
        const ranges = [
            ...items.recurring.map(row => ({ start: row.startTime, end: row.endTime })),
            ...items.dated.filter(row => row.status === "available").map(row => ({ start: row.startTime, end: row.endTime })),
            ...items.entries.flatMap(entry => entry.slots.filter(slot => !slot.blocked).map(slot => ({ start: time(slot.startsAt), end: +new Date(slot.endsAt) >= +items.end ? "24:00" : time(slot.endsAt) })))
        ];
        const blocks = [
            ...items.dated.filter(row => row.status !== "available").map(row => ({ start: row.startTime, end: row.endTime })),
            ...items.blocks.map(block => ({ start: +new Date(block.startsAt) <= +items.begin ? "00:00" : time(block.startsAt), end: +new Date(block.endsAt) >= +items.end ? "24:00" : time(block.endsAt), id: block.id })),
            ...items.entries.flatMap(entry => entry.slots.filter(slot => slot.blocked).map(slot => ({ start: time(slot.startsAt), end: +new Date(slot.endsAt) >= +items.end ? "24:00" : time(slot.endsAt) })))
        ];
        return { key: day, label: dateName.format(date), short: columnDate.format(date), hours: ranges, blocks,
            detail: [...new Set([...items.recurring.map(row => `${row.service.name} ${row.startTime}–${row.endTime}`), ...items.entries.map(entry => `${entry.service.name} · ${entry.mode === "GROUP" ? "grupal" : "individual"}`)])].join(" · ") };
    });
    function moveHours(offset: number) {
        const day = dayKey(new Date(+selectedDay + offset * (calendarView === "week" ? 7 : 1) * dayLength));
        setSelected(day); setMonth(parseDay(`${day.slice(0, 7)}-01`)!);
    }
    const now = new Date();
    const [nowHour, nowMinute] = time(now).split(":").map(Number);
    const blockColumns = hourColumns.map(column => ({ ...column, detail: undefined, pastUntil: column.key < today ? 1440 : column.key === today ? nowHour * 60 + nowMinute : 0 }));
    const activeVenue = venues.find(venue => venue.id === editingVenue);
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
                <p className="text-sm">{removal.hours.map(hour => `${hour.start}${hour.end ? `–${hour.end}` : ""}`).join(", ")} · {removal.mode === "GROUP" ? "Sesión grupal" : "Citas individuales"}</p>
                <p className="text-sm text-neutral-600">Se quitarán estos horarios. Tus otros horarios y reservas no cambian. Si estos horarios tienen reservas activas, no se podrán eliminar.</p>
                {removal.replacesWeekly && <p className="text-sm text-brand-900">Esta configuración dejará de reemplazar el horario habitual. Otros horarios personalizados de la fecha pueden seguir reemplazándolo.</p>}
                {actionError && <p ref={removalError} tabIndex={-1} role="alert" className="rounded-lg bg-danger-50 p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{actionError}</p>}
                <div className="flex flex-wrap gap-2">
                    <button type="button" className={`${panelSecondary} min-h-11 text-danger-800`} disabled={removing !== null} onClick={() => void remove()}>{removing !== null ? "Eliminando…" : "Eliminar disponibilidad"}</button>
                    <button type="button" className={`${panelSecondary} min-h-11`} disabled={removing !== null} onClick={cancelRemoval}>Conservar disponibilidad</button>
                </div>
            </section>}
            {/* Con un editor abierto, las tarjetas se reducen a una barra con los mismos botones. */}
            <div className={editor ? "grid grid-cols-2 gap-1 rounded-card border border-line bg-white p-1.5 lg:flex" : "grid gap-4 md:grid-cols-2 xl:grid-cols-3"}>
                <div className={editor ? "contents" : `${card} flex flex-col items-start`}>
                    <h3 hidden={Boolean(editor)} className="text-lg font-semibold">Horario habitual</h3>
                    <p hidden={Boolean(editor)} className="mt-1 text-sm text-neutral-600">Configura los días y horas en los que atiendes normalmente.</p>
                    {summary && !loadError && !editor && <p className="mt-2 mb-3 text-sm font-semibold first-letter:uppercase">{summary}</p>}
                    <button type="button" className={editor ? tab : `${panelPrimary} mt-auto max-md:mt-3`} aria-pressed={editor ? editor.kind === "weekly" : undefined} disabled={!data || !services || removing !== null} onClick={() => start({ kind: "weekly" })}>
                        {loadError ? "Horario no disponible" : !data || !services ? "Cargando horario…" : managed.length ? editor ? "Editar horario" : "Editar" : "Configurar horario"}
                    </button>
                </div>
                <div className={editor ? "contents" : `${card} flex flex-col items-start`}>
                    <h3 hidden={Boolean(editor)} className="text-lg font-semibold">Horario personalizado</h3>
                    <p hidden={Boolean(editor)} className="mt-1 text-sm text-neutral-600">Agrega fechas y horarios especiales cuando los necesites.</p>
                    <div className={editor ? "contents" : "mt-auto flex flex-wrap gap-2 pt-3"}>
                        <button type="button" className={editor ? tab : panelSecondary} aria-pressed={editor ? editor.kind === "dated" && editor.mode !== "GROUP" : undefined} disabled={!data || !services || removing !== null} onClick={() => start({ kind: "dated", mode: "INTERVALS", edit: false })}>Agregar fechas</button>
                        <button type="button" className={editor ? tab : panelSecondary} aria-pressed={editor ? editor.kind === "dated" && editor.mode === "GROUP" : undefined} disabled={!data || !services || removing !== null} onClick={() => start({ kind: "dated", mode: "GROUP", edit: false })}>Crear evento grupal</button>
                    </div>
                </div>
                <div className={editor ? "contents" : `${card} flex flex-col items-start md:max-xl:col-span-2`}>
                    <h3 hidden={Boolean(editor)} className="text-lg font-semibold">Tiempo libre</h3>
                    <p hidden={Boolean(editor)} className="mt-1 text-sm text-neutral-600">Cierra unas horas, un feriado o tus vacaciones.</p>
                    <button type="button" className={editor ? tab : `${panelSecondary} mt-auto max-xl:mt-3`} aria-pressed={blocking} disabled={!data || removing !== null} onClick={startBlocking}>Bloquear tiempo</button>
                </div>
            </div>
            {(loadError || !data || !services) && <RequestFeedback loading="Cargando disponibilidad…" error={loadError} onRetry={retryLoading} successFocusId="availability-heading" />}
            {notice && <p role="status" className="text-sm font-semibold text-success-800">{notice}</p>}
            {editor && <div ref={editorAnchor} tabIndex={-1} className="scroll-mt-4 focus:outline-none">
                {editor.kind === "weekly" && !managed.length && Boolean(data?.weekly.length) && <p className="mb-3 rounded-lg border border-warning-200 bg-warning-50 p-3 text-sm text-warning-950">Al guardar, este horario reemplazará el horario semanal de los servicios que elijas. Hasta entonces, sigue vigente el actual. Revisa el calendario, los servicios y el lugar.</p>}
                {editor.kind === "weekly" ? <WeeklyEditor {...editorProps} endpoint={`/api/v1/business-schedule/weekly?businessId=${businessId}`}
                    key={`weekly-${editorVersion}`} rows={managed.length ? managed : shared} onClose={() => requestEditorChange(closeEditor)} onDraftStateChange={onDraftStateChange} onSave={() => saved("Horario habitual guardado.")} /> :
                    <DatedEditor key={`${editor.mode}-${editor.entry?.id ?? "new"}-${editor.edit}-${editorVersion}`} {...editorProps}
                        onClose={() => requestEditorChange(closeEditor)} onDraftStateChange={onDraftStateChange}
                        endpoint={endpoint} entry={editor.entry} edit={editor.edit} initialMode={editor.mode} hasWeekly={Boolean(data?.weekly.length)}
                        onSave={() => saved("Disponibilidad guardada.")}
                        onShowDay={day => { setSelected(day); setMonth(parseDay(`${day.slice(0, 7)}-01`)!); }}
                        calendar={(dates, onDay) => renderCalendar(dates, day => { setSelected(day); onDay(day); }, "publish")} />}
            </div>}
            {blockRequest && <BlockDialog businessId={businessId} request={blockRequest} onClose={() => setBlockRequest(null)} onDone={blockSaved} />}
            {!editor && <div className="min-w-0 max-w-full space-y-3" aria-busy={!data && !loadError}
                onKeyDown={event => { if (blocking && event.key === "Escape") { event.preventDefault(); stopBlocking(); } }}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 ref={calendarHeading} tabIndex={-1} className="scroll-mt-24 text-lg font-semibold focus-visible:outline-2 focus-visible:outline-brand-600">{blocking ? "¿Qué tiempo quieres bloquear?" : "Calendario de disponibilidad"}</h3>
                    {blocking ? <button type="button" className={panelSecondary} onClick={stopBlocking}>Cancelar</button> : <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
                        {onViewAgenda && <button type="button" className="inline-flex min-h-11 items-center gap-1 rounded-lg text-sm font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand max-sm:order-last" onClick={onViewAgenda}>Ver ocupación en Agenda <AppIcon name="forward" className="size-4 shrink-0" /></button>}
                        <ViewSwitcher label="Vista de disponibilidad" value={calendarView} onChange={setCalendarView} list={false} />
                    </div>}
                </div>
                {blocking && <div role="group" aria-label="Qué bloquear" className="grid gap-2 sm:inline-grid sm:grid-cols-2">
                    {([["week", "Unas horas o un día"], ["month", "Varios días o vacaciones"]] as const).map(([view, label]) => <button key={view} type="button"
                        aria-pressed={(calendarView === "month") === (view === "month")} onClick={() => { setCalendarView(view); setFirstDay(""); setBlockError(""); }}
                        className="min-h-12 rounded-control border border-line bg-white px-4 text-sm font-semibold text-neutral-700 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600 aria-pressed:border-brand-500 aria-pressed:bg-brand-50 aria-pressed:text-brand-900">{label}</button>)}
                </div>}
                {blockError && <p role="alert" className="rounded-lg bg-danger-50 p-3 text-sm text-danger-800">{blockError}</p>}
                {blocking && calendarView === "month" && <p role="status" className={`rounded-lg p-3 text-sm ${firstDay ? "bg-brand-50 font-semibold text-brand-900" : "bg-neutral-50 text-neutral-700"}`}>
                    {firstDay ? `Desde el ${dateName.format(parseDay(firstDay)!).replace(",", "")}. Ahora toca el último día, o toca el mismo para bloquear solo ese.` : "Toca el primer día que no atiendes y luego el último."}</p>}
                {calendarView === "day" || calendarView === "week" ? <div className={`${card} !pt-1`}>
                    <CalendarToolbar label={calendarView === "day" ? removalDateName.format(selectedDay) : `${periodDate.format(visibleDates[0])} – ${periodDate.format(visibleDates[6])}`} unit={calendarView === "day" ? "día" : "semana"} onMove={moveHours} onToday={() => { setSelected(today); setMonth(parseDay(`${today.slice(0, 7)}-01`)!); }} />
                    {/* Reserva el alto mientras carga otra semana, para que la página no salte. */}
                    {!data && !loadError && <div className="min-h-[38rem]" />}
                    {data && !loadError && blocking && <WeeklyHoursGrid key={`block-${visibleDates[0]}-${calendarView}`} columns={blockColumns} label="Elige las horas que quieres bloquear" onSelect={blockHours} onBlock={askUnblock} />}
                    {data && !loadError && !blocking && <WeeklyHoursGrid columns={hourColumns} onBlock={askUnblock} label={calendarView === "day" ? "Configuración del día" : "Configuración de la semana"} />}
                    {!blocking && <button type="button" className={`${panelSecondary} mt-3 min-h-11`} disabled={!data || !services || removing !== null} onClick={() => start({ kind: "weekly" })}>Editar horario habitual</button>}
                </div> : blocking ? renderCalendar(firstDay ? [firstDay] : [], pickBlockDay, "block") : renderCalendar([selected], day => {
                    setSelected(day);
                    const { blocks } = itemsFor(day);
                    if (blocks.length === 1) askUnblock(blocks[0].id);
                })}
                {!blocking && <><div className="flex flex-wrap gap-2 text-xs font-medium">
                    {([["weekly", "Habitual"], ["individual", "Individual"], ["group", "Grupal"], ["block", "Bloqueo"]] as const)
                        .map(([tone, label]) => <span key={tone} className={`rounded-full px-2 py-1 ${color[tone]}`}><Mark tone={tone} />{label}</span>)}
                </div>
                <section id="schedule-day-detail" className={card} aria-labelledby="schedule-day">
                    <h3 id="schedule-day" ref={dayHeadingRef} tabIndex={-1} className="font-bold first-letter:uppercase focus-visible:outline-2 focus-visible:outline-brand-600">{dateName.format(parseDay(selected)!)}</h3>
                    {view.replaces && <p className="mt-1 text-sm text-brand-800">El horario habitual se reemplazó para este día.</p>}
                    {data && !loadError && !view.recurring.length && !view.entries.length && !view.dated.length && !view.blocks.length && <p className="mt-2 text-sm text-neutral-600">Sin horarios configurados para este día.</p>}
                    <ul className="mt-2 space-y-2">
                        {view.recurring.map(row => row.venueId === null
                            ? <LegacyHours key={`weekly-${row.id}`} kind="weekly" id={row.id} service={row.service.name} hours={`${row.startTime}–${row.endTime}`}
                                scope={`todos los ${weekdayName.format(selectedDay)}`} note="Horario habitual" onRemoved={legacyRemoved} />
                            : <li key={`weekly-${row.id}`} className="min-w-0 rounded-lg bg-neutral-50 p-3 text-sm break-words">
                                <strong>{row.service.name}</strong> · {row.startTime}–{row.endTime} · {venues.find(venue => venue.id === row.venueId)?.name}
                                <span className="block text-xs text-neutral-600">Horario habitual</span>
                            </li>)}
                        {view.dated.map(row => <LegacyHours key={`dated-${row.id}`} kind="dated" id={row.id} service={row.service.name} hours={`${row.startTime}–${row.endTime}`}
                            scope={dateName.format(selectedDay)} note={row.status === "available" ? "Apertura puntual" : "Bloqueo por servicio"} onRemoved={legacyRemoved} />)}
                        {view.blocks.map(block => <li key={`block-${block.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-danger-100 p-3 text-sm text-danger-900">
                            <p className="min-w-0"><Mark tone="block" /><strong>Tiempo bloqueado</strong> · {blockText(block.startsAt, block.endsAt)}</p>
                            <button type="button" className={`${action} min-h-11 bg-white`} aria-label={`Quitar bloqueo, ${blockText(block.startsAt, block.endsAt)}`} onClick={() => askUnblock(block.id)}>Quitar bloqueo</button>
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
                                        <p className="text-xs text-neutral-700">{group ? "Evento grupal" : "Sesiones individuales"} · {entry.durationMinutes} min</p>
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                        <button type="button" className={action} disabled={reservations.length > 0 || selected < today || removing !== null}
                                            onClick={() => start({ kind: "dated", mode: entry.mode, entry, edit: true })}>Editar</button>
                                        <button type="button" className={action} disabled={removing !== null} onClick={() => start({ kind: "dated", mode: entry.mode, entry, edit: false })}>Duplicar</button>
                                        <button type="button" className={`${action} text-danger-800`} disabled={reservations.length > 0 || removing !== null}
                                            onClick={() => askRemoval(entry)}>Eliminar</button>
                                    </div>
                                </div>
                                <p className="mt-1 text-sm">{group ? `${reservations.length} / ${entry.capacity} participantes · ${remaining} cupos disponibles` :
                                    `${confirmed} confirmadas · ${remaining} turnos disponibles`}</p>
                                <ul className="mt-2 flex flex-wrap gap-1.5 text-xs">
                                    {entry.slots.map(slot => <li key={slot.id} className="rounded bg-white px-2 py-1">
                                        {time(slot.startsAt)}–{time(slot.endsAt)}{slot.blocked ? " · Bloqueado" : !group && slot.appointments.length ? " · Reservado" : ""}
                                    </li>)}
                                </ul>
                                {reservations.length > 0 && <p className="mt-2 text-xs text-neutral-700">Para editar o eliminar este horario, cancela primero las reservas desde Agenda.</p>}
                            </li>;
                        })}
                    </ul>
                </section></>}
            </div>}
            <div hidden={!data || !services || Boolean(loadError)} ><details className={card}>
                <summary className="cursor-pointer font-semibold">Lugares de atención</summary>
                <ul className="mt-3 space-y-2">
                    {venues.map(venue => <li key={venue.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-neutral-50 p-3 text-sm">
                        <div className="min-w-0 max-w-full break-words"><strong>{venue.name}</strong> · {venue.state ? "Activo" : "Inactivo"}
                            {venue.address && <p className="break-words text-neutral-600">{venue.address}</p>}</div>
                        <button type="button" className={action} onClick={() => setEditingVenue(venue.id)}>Editar lugar</button>
                    </li>)}
                </ul>
                <button type="button" className={`${panelSecondary} mt-2`} onClick={() => setEditingVenue("new")}>+ Agregar lugar</button>
                {editingVenue !== null && <VenueEditor key={editingVenue} endpoint={venueEndpoint}
                    initial={activeVenue} onSave={saveVenue} onClose={() => setEditingVenue(null)} />}
            </details></div>
        </section>
    );
}
