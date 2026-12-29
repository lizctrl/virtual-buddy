"use client";

import { useUrlPlace } from "@/app/lib/url-place";
import { ChevronLeft, ChevronRight } from "lucide-react";
import AppIcon from "@/app/components/ui/AppIcon";
import CalendarToolbar, { calendarControl } from "@/app/components/calendar/CalendarToolbar";
import ViewSwitcher from "@/app/components/calendar/ViewSwitcher";
import CalendarDateNavigation, { CalendarDateTrigger } from "@/app/components/calendar/CalendarDateNavigation";
import type { CreateAt } from "@/app/components/calendar/CreateLayer";
import AppointmentList from "@/app/components/calendar/AppointmentList";
import WeekView from "@/app/components/calendar/WeekView";
import MonthGrid, { CalendarKeyboardHelp } from "@/app/components/calendar/MonthGrid";
import { PageToolbar } from "@/app/components/layout/PageLayout";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { apiDelete, apiGet } from "@/app/lib/api/client";
import { loadAppointments } from "./load-appointments";
import { calendarDate, calendarInstant, dayKey, monthDays, parseDay } from "@/app/lib/calendar";
import { attentionHours, type Openings } from "./attention-hours";
import { spokenHours } from "./schedule-block-form";
import AgendaDay, { rescheduleNotice } from "./AgendaDay";
import { applyAppointmentChange, saveAppointmentChange, type StatusResult } from "./appointment-change";
import PersonalAppointmentNavigation from "./PersonalAppointmentNavigation";
import ReservationFilters from "./ReservationFilters";
import PersonalCalendarFilters from "./PersonalCalendarFilters";
import { appointmentsInPeriod, filterBusinessEvents, filterPersonalAppointments, noOriginFilters, type OriginFilters, type AppointmentStatusFilter } from "./personal-appointment-filter";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import { isGroupSession, calendarEvents, eventRelatedName, businessName, clockTime, dayLength, serviceName, tones, toneFor, type Appointment, type AppointmentChange, type Block } from "./agenda-events";

const monthLabel = new Intl.DateTimeFormat("es-CR", { month: "long", year: "numeric", timeZone: "UTC" });
const weekLabel = new Intl.DateTimeFormat("es-CR", { day: "numeric", month: "long", timeZone: "UTC" });
const dateLabel = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

type CalendarProps = (
    | { mode: "personal" }
    | { mode: "business"; ownerId: number; businessId: number; title?: string; /** Reservas is only the list, so a picked date opens in Agenda. */ onOpenDay?: (day: string) => void;
        /** Dentro de otro panel, que ya pone el borde. */ bare?: boolean; /** Cambia cuando hay que volver a consultar. */ refresh?: number;
        /** El día y la vista quedan en la dirección. Mis citas siempre los recuerda. */ remember?: boolean;
        /** Empieza una cita en la hora o el período que se tocó. */ onCreate?: CreateAt; /** Cita que se abre al llegar. */ openId?: number;
        onDayChange?: (day: string) => void; /** Una cita cambió. */ onChange?: () => void }) & { initialView?: "month" | "week" | "day" | "list"; initialDay?: string };

const viewPlaces = { month: "mes", week: "semana", day: "dia", list: "lista" };

const card = "rounded-card border border-line bg-white shadow-card";
const step = "inline-flex min-h-(--app-control) min-w-(--app-control) shrink-0 items-center justify-center rounded-control text-neutral-700 hover:bg-neutral-100 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-700";
const control = "inline-flex min-h-11 items-center justify-center rounded-lg border border-neutral-200 bg-white px-3 text-sm font-semibold text-neutral-700 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600";

export default function AppointmentCalendar(props: CalendarProps) {
    const personal = props.mode === "personal";
    const ownerId = personal ? undefined : props.ownerId;
    const businessId = personal ? undefined : props.businessId;
    const refresh = personal ? 0 : props.refresh ?? 0;
    const title = personal ? "Mis citas" : props.title ?? "Agenda";
    const today = calendarDate(new Date());
    const remember = personal || props.remember;
    const [selected, setSelected] = useUrlPlace<string>(remember ? "dia" : null, "day", props.initialDay ?? today);
    const [view, setView] = useUrlPlace(remember && props.initialView !== "list" ? "vista" : null, viewPlaces, props.initialView ?? "month");
    const [choosingDate, setChoosingDate] = useState(false);
    const dateTrigger = useRef<HTMLButtonElement>(null);
    const [query, setQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<AppointmentStatusFilter>("all");
    const [originFilters, setOriginFilters] = useState<OriginFilters>(noOriginFilters);
    const moveFocus = useRef(false);
    const selectedDayButton = useRef<HTMLButtonElement>(null);
    const gridHelp = useId();

    useEffect(() => {
        if (!moveFocus.current) return;
        moveFocus.current = false;
        if (view === "month") selectedDayButton.current?.focus({ preventScroll: true });
        // The day or week that was pressed is gone; the switcher keeps its own focus.
        else if (document.activeElement === document.body) dateTrigger.current?.focus({ preventScroll: true });
    }, [view]);

    const monthKey = selected.slice(0, 7);
    const month = parseDay(monthKey + "-01")!;
    const days = monthDays(month);
    const from = calendarInstant(dayKey(days[0]), "00:00").toISOString();
    const to = calendarInstant(dayKey(new Date(+days[days.length - 1] + dayLength)), "00:00").toISOString();

    const scope = `${props.mode}:${ownerId ?? "mine"}:${businessId ?? "mine"}:${from}`;
    const [snapshot, setSnapshot] = useState<{ scope: string; appointments: Appointment[]; blocks: Block[]; openings: Openings } | null>(null);
    const [failure, setFailure] = useState<{ scope: string; message: string; status?: number } | null>(null);
    const data = snapshot?.scope === scope ? snapshot : null;
    const loadError = failure?.scope === scope
        ? personal && failure.status === 401 ? "Inicia sesión para consultar tus citas." : failure.message
        : "";
    const [actionError, setActionError] = useState<{ id: number; message: string } | null>(null);
    const [saving, setSaving] = useState<number | null>(null);
    const [retry, setRetry] = useState(0);
    const mutating = useRef(false);
    const [movedNotice, setMovedNotice] = useState("");
    const movedNoticeRef = useRef<HTMLParagraphElement>(null);

    // Moving a booking to another day removes it from this view and closes its detail.
    useEffect(() => {
        if (movedNotice && !document.querySelector("dialog[open]")) movedNoticeRef.current?.focus();
    }, [movedNotice]);

    useEffect(() => {
        let active = true;
        const params = new URLSearchParams({
            state: "true", dueDateFrom: from, dueDateTo: to, limit: "100", sortBy: "dueDate", sortOrder: "asc"
        });
        if (personal) {
            params.set("mine", "true");
            params.set("business", "true");
        } else {
            params.set("ownerId", String(ownerId));
            params.set("businessId", String(businessId));
            params.set("business", "true");
        }
        const blockParams = new URLSearchParams({ businessId: String(businessId), from: calendarDate(new Date(from)), to: calendarDate(new Date(to)) });
        Promise.all([
            loadAppointments(params),
            personal
                ? Promise.resolve({ ok: true as const, data: { blocks: [], entries: [], venues: [], weekly: [], dated: [] } })
                : apiGet<{ blocks: Block[] } & Openings>(`/api/v1/business-schedule?${blockParams}`)
        ]).then(([appointments, blocks]) => {
            if (!active) return;
            if (!appointments.ok) setFailure({ scope, message: appointments.message, status: appointments.status });
            else if (!blocks.ok) setFailure({ scope, message: blocks.message, status: blocks.status });
            else {
                setFailure(null);
                setSnapshot({ scope, appointments: appointments.data, blocks: blocks.data.blocks, openings: blocks.data });
            }
        });
        return () => { active = false; };
    }, [personal, ownerId, businessId, from, to, scope, retry, refresh]);

    const byDay = new Map<string, Appointment[]>();
    const filtered = personal ? filterPersonalAppointments(data?.appointments ?? [], query, statusFilter) : data?.appointments ?? [];
    /** Reservas filtra lo que ya cargó; las vistas de calendario siempre muestran todo. */
    const reservations = !personal && view === "list";
    const hasFilters = (personal || reservations) && (query.trim() !== "" || statusFilter !== "all" || reservations && Object.values(originFilters).some(value => value !== "all"));
    const events = calendarEvents(filtered, data?.openings.entries ?? [], personal);
    for (const appointment of reservations ? filterBusinessEvents(events, query, statusFilter, originFilters) : events) {
        const key = calendarDate(new Date(appointment.dueDate));
        const items = byDay.get(key) ?? [];
        items.push(appointment);
        byDay.set(key, items);
    }
    const selectedDate = parseDay(selected)!;
    const appointments = byDay.get(selected) ?? [];
    const blocksForDay = (key: string) => {
        const start = calendarInstant(key, "00:00");
        const end = new Date(+start + dayLength);
        return (data?.blocks ?? []).filter(block => new Date(block.startsAt) < end && new Date(block.endsAt) > start);
    };
    const hoursForDay = (key: string) => personal || !data ? [] : attentionHours(key, data.openings, blocksForDay(key), today);
    const selectedBlocks = blocksForDay(selected);
    const weekStart = +selectedDate - ((selectedDate.getUTCDay() + 6) % 7) * dayLength;
    const week = Array.from({ length: 7 }, (_, i) => new Date(weekStart + i * dayLength));
    const loading = !data && !loadError;
    const listDays = days.filter(day => dayKey(day).startsWith(monthKey));
    const visibleDates = view === "list" ? listDays : view === "month" ? days : view === "week" ? week : [selectedDate];
    const firstVisible = dayKey(visibleDates[0]);
    const lastVisible = dayKey(visibleDates[visibleDates.length - 1]);
    const visibleCount = personal && data && !loadError ? appointmentsInPeriod(filtered, firstVisible, lastVisible).length : null;
    const visibleTotal = personal && data && !loadError ? appointmentsInPeriod(data.appointments, firstVisible, lastVisible).length : null;

    function clearFilters() {
        setQuery("");
        setStatusFilter("all");
        setOriginFilters(noOriginFilters);
    }

    function selectDay(day: string) {
        setActionError(null);
        setSelected(day);
        if (!personal) props.onDayChange?.(day);
    }

    function changeView(next: "month" | "week" | "day" | "list") {
        if (next === view) return;
        moveFocus.current = true;
        setView(next);
    }

    function moveMonth(offset: number) {
        month.setUTCMonth(month.getUTCMonth() + offset);
        selectDay(dayKey(month));
    }

    function movePeriod(offset: number) {
        if (view === "month" || view === "list") moveMonth(offset);
        else selectDay(dayKey(new Date(+selectedDate + offset * dayLength * (view === "week" ? 7 : 1))));
    }

    async function updateStatus(appointment: Appointment, status: string, change?: AppointmentChange) {
        // The client can only cancel; every other status belongs to the business.
        if ((personal && status !== "cancelled") || mutating.current || appointment.id <= 0) return false;
        mutating.current = true;
        setActionError(null);
        setMovedNotice("");
        setSaving(appointment.id);
        const result = personal ? await apiDelete<StatusResult>(`/api/v1/appointment/${appointment.id}`)
            : await saveAppointmentChange(appointment, status, change);
        if (result.ok) {
            // A status filter would remove the cancelled appointment and close its detail without the result.
            if (statusFilter !== "all" && statusFilter !== result.data.appointment.status) setStatusFilter("all");
            setSnapshot(previous => previous && ({
                ...previous,
                appointments: previous.appointments.map(item =>
                    item.id === appointment.id ? applyAppointmentChange(item, result.data.appointment.status, change?.slot) : item
                )
            }));
            // PUT returns the reservation, not refreshed aggregate session counts.
            // Reload the authorized calendar so every participant shares current metadata.
            setRetry(value => value + 1);
            if (!personal) props.onChange?.();
            if (change?.slot) setMovedNotice(rescheduleNotice(appointment, change.slot, result.data.email ?? true));
        } else setActionError({ id: appointment.id, message: result.message });
        setSaving(null);
        mutating.current = false;
        return result.ok && (result.data.email ?? true);
    }

    /** El mes al lado del día: solo números y puntos, sin cuadrícula. */
    const mini = view === "day" && !personal;
    const monthGrid = (
        <>
            <MonthGrid keyboardHelpId={gridHelp} className={mini ? "gap-0.5" : "gap-px overflow-hidden rounded-xl border border-line bg-line"}>
                {days.map(day => {
                    const key = dayKey(day);
                    const entries = [
                        ...blocksForDay(key).map(block => ({ key: `block-${block.id}`, text: "Bloqueo", subtitle: undefined, status: "block" })),
                        ...(byDay.get(key) ?? []).map(a => ({
                            key: `appointment-${a.id}`,
                            text: `${clockTime.format(new Date(a.dueDate))} · ${serviceName(a)}${isGroupSession(a) ? " · Sesión grupal" : ""}`,
                            subtitle: isGroupSession(a) ? eventRelatedName(a, personal) : personal ? businessName(a) : undefined,
                            status: a.group?.blocked ? "block" : a.status
                        }))
                    ];
                    const dayAppointments = (byDay.get(key) ?? []).length;
                    const dayPending = (byDay.get(key) ?? []).filter(a => a.status === "pending").length;
                    const dayBlocks = entries.length - dayAppointments;
                    const currentMonth = key.startsWith(monthKey);
                    const open = hoursForDay(key).map(hour => spokenHours(hour.start, hour.end));
                    return (
                        <button key={key} data-calendar-day={key} type="button"
                            ref={view === "month" && key === selected ? selectedDayButton : undefined}
                            onClick={() => { selectDay(key); changeView("day"); }}
                            aria-current={key === today ? "date" : undefined}
                            aria-pressed={key === selected}
                            aria-label={`${dateLabel.format(day)}${dayAppointments ? `, ${dayAppointments} ${dayAppointments === 1 ? "cita" : "citas"}` : ""}${dayPending ? `, ${dayPending} ${dayPending === 1 ? "pendiente" : "pendientes"}` : ""}${dayBlocks ? `, ${dayBlocks} ${dayBlocks === 1 ? "bloqueo" : "bloqueos"}` : ""}${open.length ? `, atiendes ${open.join(" y ")}` : ""}`}
                            className={`flex min-w-0 flex-col items-center gap-1 border text-left transition-colors focus-visible:outline-2 focus-visible:outline-brand-700 ${mini ? "min-h-11 justify-center gap-0.5! rounded-control" : view === "day" ? "min-h-8 justify-center" : personal ? "min-h-20 p-1.5 sm:min-h-28 sm:items-stretch sm:p-2.5" : "min-h-20 p-1.5 lg:min-h-28 lg:items-stretch lg:p-2.5"} ${key === selected
                                ? "border-brand-100 bg-brand-50 ring-1 ring-inset ring-brand-200"
                                : currentMonth ? "border-white bg-white hover:bg-brand-50/70" : `border-transparent text-neutral-500 ${mini ? "bg-white hover:bg-brand-50/70" : "bg-neutral-50 hover:border-brand-200"}`}`}>
                            <span className={`flex items-center justify-center rounded-full tabular-nums ${mini ? "size-7 text-sm font-medium" : "size-6 text-xs font-semibold"} ${view !== "month" ? "" : personal ? "sm:self-end" : "lg:self-end"} ${key === today ? "bg-brand-700 text-white" : ""}`}>
                                {day.getUTCDate()}
                            </span>
                            <span className={`flex max-w-full items-center gap-0.5 ${view !== "month" ? "" : personal ? "sm:hidden" : "lg:hidden"}`} aria-hidden="true">
                                {entries.slice(0, 3).map(entry => <span key={entry.key} className={`${view === "day" ? "size-1.5" : "size-2"} rounded-full ${toneFor(entry.status).dot}`} />)}
                            </span>
                            {open.length > 0 && view === "month" && <span className={`h-1 w-5 rounded-full bg-brand-300 ${personal ? "sm:hidden" : "lg:hidden"}`} aria-hidden="true" />}
                            <span className={view !== "month" ? "hidden" : `hidden min-w-0 space-y-1 ${personal ? "sm:block" : "lg:block"}`} aria-hidden="true">
                                {open.slice(0, 2).map(hours => <span key={hours} className="block rounded bg-brand-50 px-1.5 py-0.5 text-xs leading-tight text-brand-800">{hours}</span>)}
                                {open.length > 2 && <span className="block px-1.5 text-xs text-brand-800">y {open.length - 2} más</span>}
                                {entries.slice(0, 2).map(entry => (
                                    <span key={entry.key} className={`block truncate rounded border px-1.5 py-1 text-xs font-medium leading-tight ${toneFor(entry.status).frame} ${toneFor(entry.status).chip}`}>
                                        {entry.status === "pending" && <span className="block truncate font-semibold">Pendiente</span>}
                                        {entry.status === "block" && <AppIcon name="block" className="mr-1 inline size-3 shrink-0 stroke-[2.5] align-[-2px]" />}
                                        {entry.subtitle ? (
                                            <><span className="block truncate">{entry.text}</span><span className="block truncate">{entry.subtitle}</span></>
                                        ) : entry.text}
                                    </span>
                                ))}
                                {entries.length > 2 && <span className="block px-1 text-xs font-semibold text-neutral-600">+{entries.length - 2} más</span>}
                            </span>
                        </button>
                    );
                })}
            </MonthGrid>
            <CalendarKeyboardHelp hidden id={gridHelp} />
        </>
    );

    const unit = view === "day" ? "Día" : view === "week" ? "Semana" : "Mes";
    const periodLabel = view === "day" ? dateLabel.format(selectedDate) : view === "week" ? weekLabel.formatRange(week[0], week[6]) : monthLabel.format(month);
    const dateTriggerButton = <CalendarDateTrigger ref={dateTrigger} icon={!personal} open={choosingDate} onToggle={() => setChoosingDate(open => !open)} label={periodLabel} />;
    const datePicker = choosingDate && <CalendarDateNavigation selected={selected} trigger={dateTrigger} onCancel={restoreFocus => {
                    setChoosingDate(false);
                    if (restoreFocus) dateTrigger.current?.focus();
                }} onSelect={day => {
                    setChoosingDate(false);
                    if (!personal && view === "list" && props.onOpenDay) return props.onOpenDay(day);
                    selectDay(day);
                    // A month or a list would not show which day was picked.
                    if (view === "month" || view === "list") changeView("day");
                    else dateTrigger.current?.focus();
                }} />;
    const bare = !personal && props.bare;
    const onCreate = personal ? undefined : props.onCreate;
    const businessToolbar = !personal && <div className="space-y-3">
        {reservations && <ReservationFilters query={query} onQuery={setQuery} status={statusFilter} onStatus={setStatusFilter} filters={originFilters} onFilters={setOriginFilters} onClear={hasFilters ? clearFilters : undefined} />}
        <PageToolbar wide={view === "week"} label={view === "list" ? "Fecha de las reservas" : "Fecha y vista del calendario"}
            start={<div className="flex min-w-0 items-center">
                <button type="button" className={step} aria-label={`${unit} anterior`} onClick={() => movePeriod(-1)}><ChevronLeft aria-hidden="true" className="size-4" /></button>
                <p aria-live="polite" className="min-w-0 text-base font-semibold text-ink">{dateTriggerButton}</p>
                <button type="button" className={step} aria-label={`${unit} siguiente`} onClick={() => movePeriod(1)}><ChevronRight aria-hidden="true" className="size-4" /></button>
            </div>}
            center={view !== "list" && <ViewSwitcher label="Vista del calendario" value={view} onChange={changeView} list={false} />}
            end={<button type="button" className={calendarControl} onClick={() => selectDay(today)}>Hoy</button>} />
        {datePicker && <div className="relative top-3">{datePicker}</div>}
    </div>;

    return (
        <section lang="es" aria-label={title}
            className={`relative min-w-0 ${personal ? card : bare ? "" : "space-y-4"}`}>
            {!personal ? <h2 id="owner-calendar-title" tabIndex={-1} className="sr-only">{title}</h2> : <header className="flex flex-wrap items-center justify-between gap-3 rounded-t-card border-b border-neutral-100 bg-white px-4 py-5 sm:px-6">
                <div className="flex items-center gap-3">
                    <span className="rounded-xl bg-brand-50 p-2.5 text-brand-700">
                        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                            <rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2" />
                        </svg>
                    </span>
                    <div>
                        <h1 id="personal-calendar-title" tabIndex={-1} className="text-2xl font-bold tracking-tight text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600">{title}</h1>
                        <p className="text-xs text-neutral-600">Hora de Costa Rica</p>
                    </div>
                </div>
                <Link href="/explore" className={control}>Explorar servicios</Link>
            </header>}

            {!personal && !bare && businessToolbar}
            <div className={`px-3 pb-4 sm:px-5 sm:pb-5 ${personal ? "" : "agenda-body"} ${!personal && !bare ? `${card} pt-4 sm:pt-5` : ""}`}>
                {personal && <div className="pt-4"><PersonalAppointmentNavigation onSelect={appointment => {
                    clearFilters();
                    selectDay(calendarDate(new Date(appointment.dueDate)));
                    changeView("day");
                    requestAnimationFrame(() => dateTrigger.current?.focus({ preventScroll: true }));
                }} /></div>}
                {personal ? <>
                    <CalendarToolbar label={dateTriggerButton} unit={unit} onMove={movePeriod} onToday={() => selectDay(today)}>
                        <ViewSwitcher label="Vista del calendario" value={view} onChange={changeView} />
                    </CalendarToolbar>
                    {datePicker}
                </> : props.bare && <div className="pt-4 pb-3 sm:pt-5">{businessToolbar}</div>}
                {personal && <PersonalCalendarFilters query={query} status={statusFilter} onQuery={setQuery} onStatus={setStatusFilter}
                    onClear={clearFilters} count={visibleCount} total={visibleTotal} />}

                {movedNotice && <p ref={movedNoticeRef} tabIndex={-1} role="status" className="mb-3 rounded-lg bg-success-50 p-3 text-sm text-success-900 focus-visible:outline-2 focus-visible:outline-brand-600">{movedNotice}</p>}
                {(loading || loadError) && <RequestFeedback loading="Cargando agenda…" error={loadError && `No se pudo cargar la agenda. ${loadError}`}
                    successFocusId={personal ? "personal-calendar-title" : "owner-calendar-title"}
                    onRetry={() => { setSnapshot(null); setFailure(null); setRetry(n => n + 1); }} />}
                {personal && failure?.scope === scope && failure.status === 401 && <Link href="/login" className={`${control} mt-3`}>Iniciar sesión</Link>}

                {!loading && !loadError && (view === "list" ? <section aria-label="Agenda mensual en lista" className="space-y-3">
                                        <AppointmentList days={listDays} byDay={byDay} blocksForDay={personal || hasFilters ? undefined : blocksForDay} personal={personal} filtered={hasFilters}
                        saving={saving} actionError={actionError} updateStatus={updateStatus} />
                </section> : view === "week" ? <WeekView days={week} byDay={byDay} blocksForDay={blocksForDay} hoursForDay={hoursForDay} selected={selected}
                    onSelect={day => { selectDay(day); changeView("day"); }} loading={loading} personal={personal} filtered={hasFilters}
                    saving={saving} actionError={actionError} updateStatus={updateStatus} onCreate={onCreate} /> : view === "day" ? (
                    <AgendaDay key={selected} day={selected} title={dateLabel.format(selectedDate)} appointments={appointments}
                        blocks={selectedBlocks} hours={hoursForDay(selected)} loading={loading} loadError={loadError} actionError={actionError}
                        saving={saving} personal={personal} filtered={hasFilters} updateStatus={updateStatus} onCreate={onCreate} openId={personal ? undefined : props.openId}
                        calendar={
                            <section aria-label="Calendario mensual" className="rounded-xl border border-line bg-white p-3">
                                <div className="flex items-center justify-between gap-1">
                                    <h4 className={`font-bold text-neutral-900 first-letter:uppercase ${personal ? "text-xs" : "text-sm xl:pl-2"}`}>{monthLabel.format(month)}</h4>
                                    <div className="flex text-sm text-neutral-700">
                                        <button type="button" aria-label="Mes anterior" onClick={() => moveMonth(-1)} className={step}><ChevronLeft aria-hidden="true" className="size-[1.125rem]" /></button>
                                        <button type="button" aria-label="Mes siguiente" onClick={() => moveMonth(1)} className={step}><ChevronRight aria-hidden="true" className="size-[1.125rem]" /></button>
                                    </div>
                                </div>
                                {monthGrid}
                            </section>
                        }
                    />
                ) : (
                    <>
                        {monthGrid}
                    </>
                ))}
                    {/* The list writes the status on every row, so it needs no color key. */}
                    {view !== "list" && <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 px-1 text-xs text-neutral-700">
                        {!personal && <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-sm bg-brand-50 ring-1 ring-brand-300" />Horario de atención</span>}
                        {[tones.confirmed, tones.pending, { ...tones.cancelled, label: "Cancelada o rechazada" }, ...(!personal ? [tones.block] : [])].map(tone => (
                            <span key={tone.label} className="flex items-center gap-1.5"><span className={`size-2 rounded-full ${tone.dot}`} />{tone.label}</span>
                        ))}
                    </div>}
            </div>
        </section>
    );
}
