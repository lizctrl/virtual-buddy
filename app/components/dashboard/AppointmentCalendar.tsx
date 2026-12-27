"use client";

import CalendarToolbar from "@/app/components/calendar/CalendarToolbar";
import CalendarDateNavigation from "@/app/components/calendar/CalendarDateNavigation";
import AppointmentList from "@/app/components/calendar/AppointmentList";
import WeekView from "@/app/components/calendar/WeekView";
import MonthGrid from "@/app/components/calendar/MonthGrid";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { apiDelete, apiGet, apiPut, type Pagination } from "@/app/lib/api/client";
import { calendarDate, calendarInstant, dayKey, monthDays, parseDay } from "@/app/lib/calendar";
import type { AvailabilityEntry } from "@/app/lib/flexible-schedule";
import type { BookingEmailOutcome } from "@/app/lib/booking-email";
import AppIcon from "@/app/components/ui/AppIcon";
import AgendaDay from "./AgendaDay";
import PersonalAppointmentNavigation from "./PersonalAppointmentNavigation";
import PersonalCalendarFilters from "./PersonalCalendarFilters";
import { appointmentsInPeriod, filterPersonalAppointments, type AppointmentStatusFilter } from "./personal-appointment-filter";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import { isGroupSession, calendarEvents, eventRelatedName, businessName, compactTime, dayLength, serviceName, tones, toneFor, type Appointment, type Block } from "./agenda-events";

const monthLabel = new Intl.DateTimeFormat("es-CR", { month: "long", year: "numeric", timeZone: "UTC" });
const dateLabel = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

type StatusResult = { appointment: { status: string }; email?: BookingEmailOutcome };

async function loadAppointments(params: URLSearchParams) {
    const appointments: Appointment[] = [];

    for (let page = 1; ; page++) {
        params.set("page", String(page));
        const result = await apiGet<{ appointments: Appointment[]; pagination: Pagination }>(`/api/v1/appointment?${params}`);
        if (!result.ok) return result;
        appointments.push(...result.data.appointments);
        if (!result.data.pagination.hasNextPage) return { ok: true as const, data: appointments };
    }
}

type CalendarProps = (
    | { mode: "personal" }
    | { mode: "business"; ownerId: number; businessId: number; onManageAvailability: () => void }) & { initialView?: "month" | "week" | "day" | "list" };

const control = "inline-flex min-h-11 items-center justify-center rounded-lg border border-neutral-200 bg-white px-3 text-sm font-semibold text-neutral-700 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600";

export default function AppointmentCalendar(props: CalendarProps) {
    const personal = props.mode === "personal";
    const ownerId = personal ? undefined : props.ownerId;
    const businessId = personal ? undefined : props.businessId;
    const title = personal ? "Mis citas" : "Agenda del negocio";
    const Heading = personal ? "h1" : "h2";
    const today = calendarDate(new Date());
    const [selected, setSelected] = useState(today);
    const [view, setView] = useState<"month" | "week" | "day" | "list">(props.initialView ?? "month");
    const [query, setQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<AppointmentStatusFilter>("all");
    const moveFocus = useRef(false);
    const selectedDayButton = useRef<HTMLButtonElement>(null);
    const backButton = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!moveFocus.current) return;
        moveFocus.current = false;
        const target = view === "month" ? selectedDayButton.current : backButton.current;
        target?.focus({ preventScroll: true });
    }, [view]);

    const monthKey = selected.slice(0, 7);
    const month = parseDay(monthKey + "-01")!;
    const days = monthDays(month);
    const from = calendarInstant(dayKey(days[0]), "00:00").toISOString();
    const to = calendarInstant(dayKey(new Date(+days[days.length - 1] + dayLength)), "00:00").toISOString();

    const scope = `${props.mode}:${ownerId ?? "mine"}:${businessId ?? "mine"}:${from}`;
    const [snapshot, setSnapshot] = useState<{ scope: string; appointments: Appointment[]; blocks: Block[]; entries: AvailabilityEntry[] } | null>(null);
    const [failure, setFailure] = useState<{ scope: string; message: string; status?: number } | null>(null);
    const data = snapshot?.scope === scope ? snapshot : null;
    const loadError = failure?.scope === scope
        ? personal && failure.status === 401 ? "Inicia sesión para consultar tus citas." : failure.message
        : "";
    const [actionError, setActionError] = useState<{ id: number; message: string } | null>(null);
    const [saving, setSaving] = useState<number | null>(null);
    const [retry, setRetry] = useState(0);
    const mutating = useRef(false);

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
        }
        const blockParams = new URLSearchParams({ businessId: String(businessId), from: calendarDate(new Date(from)), to: calendarDate(new Date(to)) });
        Promise.all([
            loadAppointments(params),
            personal
                ? Promise.resolve({ ok: true as const, data: { blocks: [], entries: [] } })
                : apiGet<{ blocks: Block[]; entries: AvailabilityEntry[] }>(`/api/v1/business-schedule?${blockParams}`)
        ]).then(([appointments, blocks]) => {
            if (!active) return;
            if (!appointments.ok) setFailure({ scope, message: appointments.message, status: appointments.status });
            else if (!blocks.ok) setFailure({ scope, message: blocks.message, status: blocks.status });
            else {
                setFailure(null);
                setSnapshot({ scope, appointments: appointments.data, blocks: blocks.data.blocks, entries: blocks.data.entries });
            }
        });
        return () => { active = false; };
    }, [personal, ownerId, businessId, from, to, scope, retry]);

    const byDay = new Map<string, Appointment[]>();
    const filtered = personal ? filterPersonalAppointments(data?.appointments ?? [], query, statusFilter) : data?.appointments ?? [];
    const hasFilters = personal && (query.trim() !== "" || statusFilter !== "all");
    for (const appointment of calendarEvents(filtered, data?.entries ?? [], personal)) {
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
    }

    function selectDay(day: string) {
        setActionError(null);
        setSelected(day);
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

    async function updateStatus(appointment: Appointment, status: string) {
        // The client can only cancel; every other status belongs to the business.
        if ((personal && status !== "cancelled") || mutating.current || appointment.id <= 0) return false;
        mutating.current = true;
        setActionError(null);
        setSaving(appointment.id);
        const url = `/api/v1/appointment/${appointment.id}`;
        const result = personal ? await apiDelete<StatusResult>(url)
            : await apiPut<StatusResult>(url, { status });
        if (result.ok) {
            // A status filter would remove the cancelled appointment and close its detail without the result.
            if (personal && statusFilter !== "all" && statusFilter !== "cancelled") setStatusFilter("all");
            setSnapshot(previous => previous && ({
                ...previous,
                appointments: previous.appointments.map(item =>
                    item.id === appointment.id ? { ...item, status: result.data.appointment.status } : item
                )
            }));
            // PUT returns the reservation, not refreshed aggregate session counts.
            // Reload the authorized calendar so every participant shares current metadata.
            setRetry(value => value + 1);
        } else setActionError({ id: appointment.id, message: result.message });
        setSaving(null);
        mutating.current = false;
        return result.ok && (result.data.email ?? true);
    }

    const monthGrid = (
        <>
            <MonthGrid className="gap-px overflow-hidden rounded-xl border border-neutral-100 bg-neutral-100">
                {days.map(day => {
                    const key = dayKey(day);
                    const entries = [
                        ...blocksForDay(key).map(block => ({ key: `block-${block.id}`, text: "Bloqueo", subtitle: undefined, status: "block" })),
                        ...(byDay.get(key) ?? []).map(a => ({
                            key: `appointment-${a.id}`,
                            text: `${compactTime.format(new Date(a.dueDate))} · ${serviceName(a)}${isGroupSession(a) ? " · Sesión grupal" : ""}`,
                            subtitle: isGroupSession(a) ? eventRelatedName(a, personal) : personal ? businessName(a) : undefined,
                            status: a.status
                        }))
                    ];
                    const dayAppointments = (byDay.get(key) ?? []).length;
                    const dayPending = (byDay.get(key) ?? []).filter(a => a.status === "pending").length;
                    const dayBlocks = entries.length - dayAppointments;
                    const currentMonth = key.startsWith(monthKey);
                    return (
                        <button key={key} data-calendar-day={key} type="button"
                            ref={view === "month" && key === selected ? selectedDayButton : undefined}
                            onClick={() => { selectDay(key); changeView("day"); }}
                            aria-current={key === today ? "date" : undefined}
                            aria-pressed={key === selected}
                            aria-label={`${dateLabel.format(day)}${dayAppointments ? `, ${dayAppointments} ${dayAppointments === 1 ? "cita" : "citas"}` : ""}${dayPending ? `, ${dayPending} ${dayPending === 1 ? "pendiente" : "pendientes"}` : ""}${dayBlocks ? `, ${dayBlocks} ${dayBlocks === 1 ? "bloqueo" : "bloqueos"}` : ""}`}
                            className={`flex min-w-0 flex-col items-center gap-1 border text-left transition-colors focus-visible:outline-2 focus-visible:outline-brand-700 ${view === "day" ? "min-h-8 justify-center" : "min-h-20 p-1.5 sm:min-h-28 sm:items-stretch sm:p-2.5"} ${key === selected
                                ? "border-brand-100 bg-brand-50/40 ring-1 ring-inset ring-brand-200"
                                : currentMonth ? "border-white bg-white hover:bg-brand-50/70" : "border-transparent bg-neutral-50/50 text-neutral-500 hover:border-brand-200"}`}>
                            <span className={`flex size-6 items-center justify-center rounded-full text-xs font-semibold ${view === "month" ? "sm:self-end" : ""} ${key === today ? "bg-brand-700 text-white" : ""}`}>
                                {day.getUTCDate()}
                            </span>
                            <span className={`flex max-w-full items-center gap-0.5 ${view === "month" ? "sm:hidden" : ""}`} aria-hidden="true">
                                {entries.slice(0, 3).map(entry => <span key={entry.key} className={`${view === "day" ? "size-1.5" : "size-2"} rounded-full ${toneFor(entry.status).dot}`} />)}
                            </span>
                            <span className={view === "month" ? "hidden min-w-0 space-y-1 sm:block" : "hidden"} aria-hidden="true">
                                {entries.slice(0, 2).map(entry => (
                                    <span key={entry.key} className={`block truncate rounded border px-1.5 py-1 text-[11px] font-medium leading-tight ${toneFor(entry.status).frame} ${toneFor(entry.status).chip}`}>
                                        {entry.status === "pending" && <span className="block truncate font-semibold">Pendiente</span>}
                                        {entry.subtitle ? (
                                            <><span className="block truncate">{entry.text}</span><span className="block truncate">{entry.subtitle}</span></>
                                        ) : entry.text}
                                    </span>
                                ))}
                                {entries.length > 2 && <span className="block px-1 text-[11px] font-semibold text-neutral-600">+{entries.length - 2} más</span>}
                            </span>
                        </button>
                    );
                })}
            </MonthGrid>
        </>
    );

    return (
        <section lang="es" aria-label={title}
            className="min-w-0 rounded-2xl border border-neutral-200 bg-white shadow-xs">
            <header className="flex flex-wrap items-center justify-between gap-3 rounded-t-2xl border-b border-neutral-100 bg-white px-4 py-5 sm:px-6">
                <div className="flex items-center gap-3">
                    <span className="rounded-xl bg-brand-50 p-2.5 text-brand-700">
                        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                            <rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2" />
                        </svg>
                    </span>
                    <div>
                        <Heading id={personal ? "personal-calendar-title" : "owner-calendar-title"} tabIndex={-1} className={`${personal ? "text-2xl tracking-tight" : "text-xl"} font-bold text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600`}>{title}</Heading>
                        <p className="text-xs text-neutral-600">Hora de Costa Rica</p>
                    </div>
                </div>
                {props.mode === "business" ? (
                    <button type="button" onClick={props.onManageAvailability}
                        className="min-h-11 rounded-control bg-brand px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
                        Gestionar horarios
                    </button>
                ) : (
                    <Link href="/explore" className={control}>Explorar servicios</Link>
                )}
            </header>

            <div className="p-2.5 sm:p-4">
                {personal && <PersonalAppointmentNavigation onSelect={appointment => {
                    clearFilters();
                    selectDay(calendarDate(new Date(appointment.dueDate)));
                    changeView("day");
                    requestAnimationFrame(() => backButton.current?.focus({ preventScroll: true }));
                }} />}
                <CalendarToolbar label={view === "day" ? dateLabel.format(selectedDate) : view === "week" ? `${dateLabel.format(week[0])} – ${dateLabel.format(week[6])}` : monthLabel.format(month)}
                    unit={view === "day" ? "Día" : view === "week" ? "Semana" : "Mes"} onMove={movePeriod} onToday={() => selectDay(today)}>
                    <div aria-label="Vista del calendario" className="flex max-w-full flex-wrap rounded-xl border border-neutral-100 bg-neutral-50 p-1">
                        {([["day", "Día"], ["week", "Semana"], ["month", "Mes"], ["list", "Lista"]] as const).map(([value, label]) =>
                            <button key={value} type="button" aria-pressed={view === value} onClick={() => changeView(value)}
                                className="min-h-11 rounded-lg px-3 text-sm font-medium text-neutral-600 aria-pressed:text-white aria-pressed:bg-brand-700 aria-pressed:shadow-sm focus-visible:outline-2 focus-visible:outline-brand-600">{label}</button>)}
                    </div>
                </CalendarToolbar>
                <div className="mb-3 flex flex-wrap items-start gap-2">
                <CalendarDateNavigation selected={selected} onSelect={day => {
                    selectDay(day);
                    requestAnimationFrame(() => document.getElementById(personal ? "personal-calendar-title" : "owner-calendar-title")?.focus({ preventScroll: true }));
                }} />
                {view !== "month" && <button ref={backButton} type="button" onClick={() => changeView("month")}
                    className={`${control} min-h-11 gap-1.5`}><AppIcon name="back" className="size-4 shrink-0" />Volver al calendario</button>}
                </div>
                {personal && <PersonalCalendarFilters query={query} status={statusFilter} onQuery={setQuery} onStatus={setStatusFilter}
                    onClear={clearFilters} count={visibleCount} total={visibleTotal} />}

                {(loading || loadError) && <RequestFeedback loading="Cargando agenda…" error={loadError && `No se pudo cargar la agenda. ${loadError}`}
                    successFocusId={personal ? "personal-calendar-title" : "owner-calendar-title"}
                    onRetry={() => { setSnapshot(null); setFailure(null); setRetry(n => n + 1); }} />}
                {personal && failure?.scope === scope && failure.status === 401 && <Link href="/login" className={`${control} mt-3`}>Iniciar sesión</Link>}

                {!loading && !loadError && (view === "list" ? <section aria-label="Agenda mensual en lista" className="space-y-3">
                    <p className="text-sm text-neutral-600">Citas y sesiones del mes seleccionado. Abre una fila para ver sus detalles.{!personal && " También se muestran los bloqueos del negocio."}</p>
                    <AppointmentList days={listDays} byDay={byDay} blocksForDay={personal ? undefined : blocksForDay} personal={personal} filtered={hasFilters}
                        saving={saving} actionError={actionError} updateStatus={updateStatus} />
                </section> : view === "week" ? <WeekView days={week} byDay={byDay} blocksForDay={blocksForDay} selected={selected}
                    onSelect={day => { selectDay(day); changeView("day"); }} loading={loading} personal={personal} filtered={hasFilters}
                    saving={saving} actionError={actionError} updateStatus={updateStatus} /> : view === "day" ? (
                    <AgendaDay key={selected} day={selected} title={dateLabel.format(selectedDate)} appointments={appointments}
                        blocks={selectedBlocks} loading={loading} loadError={loadError} actionError={actionError}
                        saving={saving} personal={personal} filtered={hasFilters} updateStatus={updateStatus}
                        calendar={
                            <section aria-label="Calendario mensual" className="rounded-xl border border-neutral-200 bg-white p-3">
                                <div className="mb-2 flex items-center justify-between gap-1">
                                    <h4 className="text-xs font-bold text-neutral-900 first-letter:uppercase">{monthLabel.format(month)}</h4>
                                    <div className="flex text-sm text-neutral-700">
                                        <button type="button" aria-label="Mes anterior" onClick={() => moveMonth(-1)} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-lg hover:bg-brand-50">‹</button>
                                        <button type="button" aria-label="Mes siguiente" onClick={() => moveMonth(1)} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-lg hover:bg-brand-50">›</button>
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
                    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 px-1 pb-1 text-xs text-neutral-700">
                        {[tones.confirmed, tones.pending, { ...tones.cancelled, label: "Cancelada o rechazada" }, ...(!personal ? [tones.block] : [])].map(tone => (
                            <span key={tone.label} className="flex items-center gap-1.5"><span className={`size-2 rounded-full ${tone.dot}`} />{tone.label}</span>
                        ))}
                    </div>
            </div>
        </section>
    );
}
