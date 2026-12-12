"use client";

import CalendarToolbar from "@/app/components/calendar/CalendarToolbar";
import MonthGrid from "@/app/components/calendar/MonthGrid";
import { useEffect, useId, useRef, useState } from "react";
import { apiDelete, apiGet } from "@/app/lib/api/client";
import { calendarDate, calendarInstant, dayKey, monthDays, parseDay, weekDays } from "@/app/lib/calendar";
import type { AvailabilityEntry, ScheduleMode, Venue } from "@/app/lib/flexible-schedule";
import { compactTime, dayLength, type Block } from "./agenda-events";
import BusinessAvailability from "./BusinessAvailability";
import { loadCatalogs, type Service } from "./business-catalogs";
import { panelPrimary, panelSecondary } from "./panel-styles";
import { action, card, daysOfWeek, VenueEditor } from "./schedule-controls";
import { DatedEditor, WeeklyEditor, weeklyDays, type WeeklyRow } from "./schedule-editors";
import RequestFeedback from "@/app/components/ui/RequestFeedback";

type DatedRow = Omit<WeeklyRow, "weekDay" | "venueId"> & { date: string; status: string };
type CalendarData = { entries: AvailabilityEntry[]; venues: Venue[]; weekly: WeeklyRow[]; dated: DatedRow[]; blocks: Block[] };
type Editor = { kind: "weekly" } | { kind: "dated"; mode: ScheduleMode; entry?: AvailabilityEntry; edit: boolean };
const monthName = new Intl.DateTimeFormat("es-CR", { month: "long", year: "numeric", timeZone: "UTC" });
const dateName = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const removalDateName = new Intl.DateTimeFormat("es-CR", { dateStyle: "full", timeZone: "UTC" });
const color = {
    individual: "bg-indigo-100 text-indigo-950",
    group: "bg-violet-100 text-violet-950",
    weekly: "bg-slate-100 text-slate-800",
    block: "bg-amber-100 text-amber-950"
};
const dots = {
    individual: "max-sm:bg-indigo-500", group: "max-sm:bg-violet-600",
    weekly: "max-sm:bg-slate-500", block: "max-sm:bg-amber-500"
};
type Marker = { text: string; tone: keyof typeof color };

function time(value: string | Date) {
    return compactTime.format(new Date(value));
}

export default function AvailabilityPlanner({ businessId }: { businessId: number }) {
    const today = calendarDate(new Date());
    const [month, setMonth] = useState(() => parseDay(`${today.slice(0, 7)}-01`)!);
    const [selected, setSelected] = useState(today);
    const [catalogResult, setCatalogResult] = useState<{ key: string; services?: Service[]; error?: string } | null>(null);
    const [scheduleResult, setScheduleResult] = useState<{ key: string; data?: CalendarData; error?: string } | null>(null);
    const [venues, setVenues] = useState<Venue[]>([]);
    const [reload, setReload] = useState(0);
    const [notice, setNotice] = useState("");
    const [actionError, setActionError] = useState("");
    const [editor, setEditor] = useState<Editor | null>(null);
    const [editingVenue, setEditingVenue] = useState<number | "new" | null>(null);
    const [removing, setRemoving] = useState<number | null>(null);
    const [removal, setRemoval] = useState<AvailabilityEntry | null>(null);
    const deleting = useRef(false);
    const removalTrigger = useRef<HTMLElement | null>(null);
    const removalHeading = useRef<HTMLHeadingElement>(null);
    const removalError = useRef<HTMLParagraphElement>(null);
    const removalHeadingId = useId();
    const editorAnchor = useRef<HTMLDivElement>(null);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const editorTrigger = useRef<HTMLElement | null>(null);
    function closeEditor() {
        setEditor(null);
        requestAnimationFrame(() => {
            if (editorTrigger.current?.isConnected) editorTrigger.current.focus();
            else headingRef.current?.focus();
        });
    }
    const endpoint = `/api/v1/business-schedule?businessId=${businessId}`;
    const venueEndpoint = `/api/v1/business-schedule/venues?businessId=${businessId}`;
    const days = monthDays(month);
    const from = dayKey(days[0]);
    const to = dayKey(new Date(+days[days.length - 1] + dayLength));
    const catalogKey = `${businessId}:${reload}`;
    const scheduleKey = `${endpoint}:${from}:${to}:${reload}`;
    const catalogs = catalogResult?.key === catalogKey ? catalogResult : null;
    const schedule = scheduleResult?.key === scheduleKey ? scheduleResult : null;
    const services = catalogs?.services ?? null;
    const data = schedule?.data ?? null;
    const loadError = schedule?.error || catalogs?.error;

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
        setRemoval(null);
        editorTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setNotice("");
        setActionError("");
        setEditor(next);
        requestAnimationFrame(() => {
            editorAnchor.current?.querySelector<HTMLElement>("select, input, button")?.focus({ preventScroll: true });
            editorAnchor.current?.scrollIntoView({ block: "nearest" });
        });
    }

    function changed() {
        setReload(value => value + 1);
    }

    function saved(message: string) {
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
        requestAnimationFrame(() => removalHeading.current?.focus());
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
                requestAnimationFrame(() => removalError.current?.focus());
            }
        } finally {
            deleting.current = false;
            setRemoving(null);
        }
    }

    function renderCalendar(selection: string[], onSelect: (day: string) => void, selecting = false) {
        return (
            <div className="overflow-hidden rounded-xl border border-indigo-100 bg-white">
                <CalendarToolbar label={monthName.format(month)} onMove={offset => changeMonth(offset, selecting)} onToday={() => {
                    setMonth(parseDay(`${today.slice(0, 7)}-01`)!);
                    if (!selecting) setSelected(today);
                }} />
                <MonthGrid className="gap-px bg-indigo-100">
                    {days.map(date => {
                        const day = dayKey(date);
                        const { entries, recurring, dated, blocks } = itemsFor(day);
                        const markers: Marker[] = [
                            ...entries.map(entry => ({ text: `${entry.venue.name} · ${entry.service.name}`, tone: entry.mode === "GROUP" ? "group" as const : "individual" as const })),
                            ...(recurring.length ? [{ text: "Horario habitual", tone: "weekly" as const }] : []),
                            ...(dated.some(row => row.status === "available") ? [{ text: "Apertura puntual", tone: "individual" as const }] : []),
                            ...(blocks.length || dated.some(row => row.status !== "available") ? [{ text: "Bloqueo", tone: "block" as const }] : [])
                        ];
                        return <button key={day} data-calendar-day={day} type="button" aria-pressed={selection.includes(day)} aria-current={day === today ? "date" : undefined}
                            aria-label={`${dateName.format(date)}${markers.length ? `, ${markers.map(marker => marker.text).join(", ")}` : ""}`}
                            disabled={selecting && day < today}
                            onClick={() => onSelect(day)}
                            className={`relative min-h-12 min-w-0 bg-white p-1 text-left align-top text-xs hover:bg-indigo-50 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-45 aria-pressed:bg-indigo-50 aria-pressed:ring-2 aria-pressed:ring-indigo-500 aria-pressed:ring-inset sm:min-h-22 sm:p-1.5 ${date.getUTCMonth() !== month.getUTCMonth() ? "text-slate-500" : "text-slate-900"}`}>
                            <span className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full font-semibold ${day === today ? "bg-indigo-700 text-white" : ""}`}>{date.getUTCDate()}</span>
                            <span className="mt-0.5 flex flex-wrap gap-0.5 sm:block sm:space-y-0.5">
                                {markers.slice(0, 3).map((marker, i) => <span key={i} className={`block size-1.5 rounded-full sm:h-auto sm:w-full sm:truncate sm:rounded sm:px-1 ${color[marker.tone]} ${dots[marker.tone]}`}>
                                    <span className="hidden sm:inline">{marker.text}</span>
                                </span>)}
                                {markers.length > 3 && <span className="hidden px-1 text-[10px] sm:block">+{markers.length - 3}</span>}
                            </span>
                        </button>;
                    })}
                </MonthGrid>
            </div>
        );
    }

    const view = itemsFor(selected);
    const activeVenue = venues.find(venue => venue.id === editingVenue);
    const editorProps = { venueEndpoint, services: services ?? [], venues, onAddVenue: saveVenue, onClose: closeEditor };

    return (
        <section lang="es" aria-labelledby="availability-heading" className="min-w-0 space-y-4 rounded-2xl border border-indigo-100 bg-[#f5f4fb] p-3 text-slate-900 shadow-sm sm:p-5">
            <header className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="availability-heading" ref={headingRef} tabIndex={-1} className="text-xl font-bold focus-visible:outline-2 focus-visible:outline-indigo-600">Tu disponibilidad</h2>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-indigo-800">Hora de Costa Rica</span>
            </header>
            {removal && <section aria-labelledby={removalHeadingId} aria-busy={removing !== null}
                onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); cancelRemoval(); } }}
                className={`${card} space-y-3 border-rose-200`}>
                <h3 id={removalHeadingId} ref={removalHeading} tabIndex={-1} className="font-bold text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-600">¿Eliminar esta disponibilidad?</h3>
                <p className="text-sm break-words"><strong>{removal.service.name}</strong> · {removal.venue.name}</p>
                <p className="text-sm first-letter:uppercase">{removalDateName.format(parseDay(removal.date)!)} · Hora de Costa Rica</p>
                <p className="text-sm">{removal.hours.map(hour => `${hour.start}${hour.end ? `–${hour.end}` : ""}`).join(", ")} · {removal.mode === "GROUP" ? "Sesión grupal" : "Citas individuales"}</p>
                <p className="text-sm text-slate-600">Se quitará esta configuración de horarios. Las reservas y los demás horarios se conservan. El servidor impedirá eliminarla si tiene reservas activas.</p>
                {removal.replacesWeekly && <p className="text-sm text-indigo-900">Esta configuración dejará de reemplazar el horario habitual. Otros horarios personalizados de la fecha pueden seguir reemplazándolo.</p>}
                {actionError && <p ref={removalError} tabIndex={-1} role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800 focus-visible:outline-2 focus-visible:outline-rose-700">{actionError}</p>}
                <div className="flex flex-wrap gap-2">
                    <button type="button" className={`${panelSecondary} min-h-11 text-rose-800`} disabled={removing !== null} onClick={() => void remove()}>{removing !== null ? "Eliminando…" : "Eliminar disponibilidad"}</button>
                    <button type="button" className={`${panelSecondary} min-h-11`} disabled={removing !== null} onClick={cancelRemoval}>Conservar disponibilidad</button>
                </div>
            </section>}
            <div className="grid gap-3 md:grid-cols-2">
                <div className={card}>
                    <h3 className="font-bold">Horario habitual</h3>
                    <p className="mt-1 text-sm text-slate-600">Configura los días y horas en los que atiendes normalmente.</p>
                    {summary && <p className="mt-2 text-sm font-semibold first-letter:uppercase">{summary}</p>}
                    <button type="button" className={`${panelPrimary} mt-3`} disabled={!data || !services || removing !== null} onClick={() => start({ kind: "weekly" })}>
                        {managed.length ? "Editar" : "Configurar horario"}
                    </button>
                </div>
                <div className={card}>
                    <h3 className="font-bold">Horario personalizado</h3>
                    <p className="mt-1 text-sm text-slate-600">Agrega fechas y horarios especiales cuando los necesites.</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" className={panelPrimary} disabled={!data || !services || removing !== null} onClick={() => start({ kind: "dated", mode: "INTERVALS", edit: false })}>Agregar fechas</button>
                        <button type="button" className={panelSecondary} disabled={!data || !services || removing !== null} onClick={() => start({ kind: "dated", mode: "GROUP", edit: false })}>Crear evento grupal</button>
                    </div>
                </div>
            </div>
            {(loadError || !data || !services) && <RequestFeedback loading="Cargando disponibilidad…" error={loadError} onRetry={changed} successFocusId="availability-heading" />}
            {notice && <p role="status" className="text-sm font-semibold text-emerald-800">{notice}</p>}
            {editor && <div ref={editorAnchor} tabIndex={-1} className="focus:outline-none">
                {editor.kind === "weekly" ? <WeeklyEditor {...editorProps} endpoint={`/api/v1/business-schedule/weekly?businessId=${businessId}`}
                    rows={managed} onSave={() => saved("Horario habitual guardado.")} /> :
                    <DatedEditor key={`${editor.mode}-${editor.entry?.id ?? "new"}-${editor.edit}`} {...editorProps}
                        endpoint={endpoint} entry={editor.entry} edit={editor.edit} initialMode={editor.mode} hasWeekly={Boolean(data?.weekly.length)}
                        onSave={() => saved("Disponibilidad guardada.")}
                        calendar={(dates, onDates, multiple) => renderCalendar(dates, day => {
                            setSelected(day);
                            onDates(multiple ? dates.includes(day) ? dates.filter(date => date !== day) : [...dates, day] : [day]);
                        }, true)} />}
            </div>}
            {editor?.kind !== "dated" && <div className="space-y-3" aria-busy={!data && !loadError}>
                <h3 className="font-bold">Calendario de disponibilidad</h3>
                {renderCalendar([selected], setSelected)}
                <div className="flex flex-wrap gap-2 text-xs font-medium">
                    {([["weekly", "Habitual"], ["individual", "Individual"], ["group", "Grupal"], ["block", "Bloqueo"]] as const)
                        .map(([tone, label]) => <span key={tone} className={`rounded-full px-2 py-1 ${color[tone]}`}>{label}</span>)}
                </div>
                <section className={card} aria-labelledby="schedule-day">
                    <h3 id="schedule-day" className="font-bold capitalize">{dateName.format(parseDay(selected)!)}</h3>
                    {view.replaces && <p className="mt-1 text-sm text-indigo-800">El horario habitual se reemplazó para este día.</p>}
                    {data && !loadError && !view.recurring.length && !view.entries.length && !view.dated.length && !view.blocks.length && <p className="mt-2 text-sm text-slate-600">Sin horarios configurados para este día.</p>}
                    <ul className="mt-2 space-y-2">
                        {view.recurring.map(row => <li key={`weekly-${row.id}`} className="min-w-0 rounded-lg bg-slate-50 p-3 text-sm break-words">
                            <strong>{row.service.name}</strong> · {row.startTime}–{row.endTime}
                            {row.venueId && ` · ${venues.find(venue => venue.id === row.venueId)?.name}`}
                            <span className="block text-xs text-slate-600">Horario habitual</span>
                        </li>)}
                        {view.dated.map(row => <li key={`dated-${row.id}`} className="min-w-0 rounded-lg bg-slate-50 p-3 text-sm break-words">
                            <strong>{row.service.name}</strong> · {row.startTime}–{row.endTime}
                            <span className="block text-xs text-slate-600">{row.status === "available" ? "Apertura puntual" : "Bloqueo por servicio"}</span>
                        </li>)}
                        {view.blocks.map(block => <li key={`block-${block.id}`} className="rounded-lg bg-amber-50 p-3 text-sm">
                            <strong>Bloqueo del negocio</strong> · {+new Date(block.startsAt) <= +view.begin ? "00:00" : time(block.startsAt)}–{+new Date(block.endsAt) >= +view.end ? "24:00" : time(block.endsAt)}
                        </li>)}
                        {view.entries.map(entry => {
                            const reservations = entry.slots.flatMap(slot => slot.appointments);
                            const confirmed = reservations.filter(item => item.status === "confirmed").length;
                            const group = entry.mode === "GROUP";
                            const remaining = entry.slots.reduce((total, slot) => total +
                                (slot.blocked || +new Date(slot.startsAt) <= Date.now() ? 0 : entry.capacity - slot.appointments.length), 0);
                            return <li key={entry.id} className={`min-w-0 rounded-lg p-3 break-words ${group ? "bg-violet-50" : "bg-indigo-50"}`}>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="min-w-0 text-sm">
                                        <strong>{entry.service.name}</strong> · {entry.venue.name}
                                        <p className="text-xs text-slate-700">{group ? "Evento grupal" : "Sesiones individuales"} · {entry.durationMinutes} min</p>
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                        <button type="button" className={action} disabled={reservations.length > 0 || selected < today || removing !== null}
                                            onClick={() => start({ kind: "dated", mode: entry.mode, entry, edit: true })}>Editar</button>
                                        <button type="button" className={action} disabled={removing !== null} onClick={() => start({ kind: "dated", mode: entry.mode, entry, edit: false })}>Duplicar</button>
                                        <button type="button" className={`${action} text-rose-800`} disabled={reservations.length > 0 || removing !== null}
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
                                {reservations.length > 0 && <p className="mt-2 text-xs text-slate-700">Para editar o eliminar este horario, cancela primero las reservas desde Agenda.</p>}
                            </li>;
                        })}
                    </ul>
                </section>
            </div>}
            <details className={card}>
                <summary className="cursor-pointer font-semibold">Lugares de atención</summary>
                <ul className="mt-3 space-y-2">
                    {venues.map(venue => <li key={venue.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-3 text-sm">
                        <div className="min-w-0 max-w-full break-words"><strong>{venue.name}</strong> · {venue.state ? "Activo" : "Inactivo"}
                            {venue.address && <p className="break-words text-slate-600">{venue.address}</p>}</div>
                        <button type="button" className={action} onClick={() => setEditingVenue(venue.id)}>Editar lugar</button>
                    </li>)}
                </ul>
                {editingVenue !== null ? <VenueEditor key={editingVenue} endpoint={venueEndpoint}
                    initial={activeVenue} onSave={saveVenue} onClose={() => setEditingVenue(null)} /> :
                    <button type="button" className={`${panelSecondary} mt-2`} onClick={() => setEditingVenue("new")}>+ Agregar lugar</button>}
            </details>
            <BusinessAvailability businessId={businessId} onChange={changed} />
        </section>
    );
}
