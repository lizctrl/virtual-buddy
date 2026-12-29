"use client";

import { useState, type ComponentProps } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import RowCircle from "@/app/components/ui/RowCircle";
import { SourceIcon } from "@/app/components/dashboard/BookingOrigin";
import { calendarDate, calendarInstant, dayKey } from "@/app/lib/calendar";
import { appointmentEnd, businessName, clientName, isGroupSession, clockTime, dayLength, eventRelatedName, serviceName, eventTone, toneFor, type Appointment, type Block } from "@/app/components/dashboard/agenda-events";
import AgendaDay, { AppointmentDetail } from "@/app/components/dashboard/AgendaDay";

const dateLabel = new Intl.DateTimeFormat("es-CR", { dateStyle: "full", timeZone: "UTC" });
const shortDate = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const closed = (row: Appointment) => row.status === "cancelled" || row.status === "rejected";

/** Group sessions are not appointments, and cancelled ones do not take time. */
function countLabel(rows: Appointment[]) {
    const active = rows.filter(row => row.group || !closed(row));
    const sessions = active.filter(row => row.group).length;
    const single = active.length - sessions;
    return [single && `${single} ${single === 1 ? "cita" : "citas"}`, sessions && `${sessions} ${sessions === 1 ? "sesión grupal" : "sesiones grupales"}`]
        .filter(Boolean).join(" · ") || "Sin citas activas";
}

const activeCount = (rows: Appointment[]) => rows.filter(row => row.group || !closed(row)).length;

/** The owner only sees what needs attention: a confirmed booking is the normal case. The client always sees the status. */
function StatusChip({ row, personal }: { row: Appointment; personal: boolean }) {
    const group = !!row.group || isGroupSession(row);
    const status = row.group ? row.group.blocked && "Horario bloqueado" : (personal || row.status !== "confirmed") && toneFor(row.status).label;
    if (!group && !status) return <span className="sr-only">{toneFor(row.status).label}</span>;
    return <span className={`max-w-28 shrink-0 rounded-full px-2.5 py-1 text-center text-xs sm:max-w-none font-semibold break-words ${eventTone(row).chip}`}>{[group && "Sesión grupal", status].filter(Boolean).join(" · ")}</span>;
}

/** Shared list: one framed box per day, what comes next first and past days folded. Presentation of the calendar's authorized projection. */
export default function AppointmentList({ days, byDay, blocksForDay, personal, filtered, saving, actionError, updateStatus }: {
    days: Date[]; byDay: Map<string, Appointment[]>; blocksForDay?: (day: string) => Block[];
} & Pick<ComponentProps<typeof AgendaDay>, "personal" | "filtered" | "saving" | "actionError" | "updateStatus">) {
    const [detail, setDetail] = useState<{ id: number; trigger: HTMLElement; anchor: DOMRect } | null>(null);
    const sections = days.map(date => ({ date, key: dayKey(date), appointments: [...(byDay.get(dayKey(date)) ?? [])].sort((a, b) => +new Date(a.dueDate) - +new Date(b.dueDate) || a.id - b.id), blocks: personal ? [] : blocksForDay?.(dayKey(date)) ?? [] }))
        .filter(day => day.appointments.length || day.blocks.length);
    const today = calendarDate(new Date());
    const tomorrow = dayKey(new Date(+new Date(`${today}T00:00:00Z`) + dayLength));
    const next = sections.filter(day => day.key >= today);
    const past = sections.filter(day => day.key < today);
    const active = detail && sections.flatMap(day => day.appointments).find(row => row.id === detail.id);

    const dayBox = ({ date, key, appointments, blocks }: (typeof sections)[number]) => <section key={key} aria-label={dateLabel.format(date)}
            className={`min-w-0 overflow-hidden rounded-xl border bg-white ${key === today ? "border-brand-300" : "border-line"}`}>
            <div className="flex flex-wrap items-center justify-between gap-x-3 border-b border-line bg-brand-50 px-4 py-2.5 text-brand-950">
                <h4 className="flex min-w-0 flex-wrap items-center gap-x-2 text-base font-bold">
                    {key === today && <><span className="rounded-full bg-brand px-2.5 py-0.5 text-sm text-white">Hoy</span>{" "}</>}
                    {key === tomorrow && <><span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-sm text-brand-800">Mañana</span>{" "}</>}
                    <span className="inline-block break-words first-letter:uppercase">{shortDate.format(date)}</span>
                </h4>
                <p className="text-sm">{appointments.length ? countLabel(appointments) : "Bloqueado"}</p>
            </div>
            {blocks.map(block => {
                const midnight = +calendarInstant(key, "00:00");
                const start = Math.max(midnight, +new Date(block.startsAt));
                const end = Math.min(midnight + dayLength, +new Date(block.endsAt));
                return <p key={block.id} className="bg-blocked-100 px-4 py-3 text-sm break-words text-blocked-900"><AppIcon name="block" className="mr-1 inline size-3.5 shrink-0 stroke-[2.5] align-[-2px]" />Horario bloqueado · {start === midnight && end === midnight + dayLength ? "Todo el día" : `${clockTime.format(start)} – ${clockTime.format(end)}`}</p>;
            })}
            <ul className="divide-y divide-line">
                {appointments.map(row => {
                    const service = <span className={closed(row) ? "line-through" : undefined}>{serviceName(row)}</span>;
                    const related = eventRelatedName(row, personal);
                    // The owner looks for who is coming; a client or a group session, for the service.
                    const [first, second] = personal || row.group || isGroupSession(row) ? [service, related] : [related, service];
                    return <li key={row.id}>
                    <button type="button" onClick={event => {
                        setDetail({ id: row.id, trigger: event.currentTarget, anchor: event.currentTarget.getBoundingClientRect() });
                    }} className="flex min-h-14 w-full items-center gap-x-3 gap-y-1 px-4 max-sm:flex-wrap max-sm:justify-between py-3 text-left hover:bg-neutral-50 sm:gap-x-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600">
                        <span className={`shrink-0 text-sm font-semibold text-brand-700 ${personal ? "sm:w-44" : "sm:w-24 lg:w-44"}`}>{clockTime.format(new Date(row.dueDate))}<span className="font-normal text-muted max-[360px]:sr-only"> – {clockTime.format(appointmentEnd(row))}</span></span>
                        <span className="flex min-w-0 flex-1 items-center gap-3 max-sm:order-last max-sm:basis-full">
                            <RowCircle small icon={row.group ? "clients" : personal ? "business" : "profile"} name={row.group ? undefined : personal ? row.service?.catalog && businessName(row) : row.user || row.externalClient ? clientName(row) : undefined} />
                            <span className="min-w-0 break-words">
                                <span className={`block text-base font-semibold ${closed(row) ? "text-muted" : "text-ink"}`}>{first}</span>
                                <span className="flex items-center gap-1.5 text-sm text-muted">{second}{!personal && !row.group && <SourceIcon row={row} />}</span>
                            </span>
                        </span>
                        <StatusChip row={row} personal={personal} />
                        <AppIcon name="forward" className="size-4 shrink-0 text-muted max-sm:hidden" /><span className="sr-only">Ver detalles</span>
                    </button>
                </li>; })}
            </ul>
        </section>;

    return <div className="min-w-0 space-y-6">
        {sections.length === 0 && <p className="rounded-xl border border-neutral-100 bg-white p-4 text-sm text-neutral-600">
            {filtered ? "No hay citas que coincidan con los filtros en estas fechas." : "No hay citas ni sesiones en estas fechas."}
        </p>}
        {next.length > 0 && <div className="space-y-3">
            <h3 className="text-lg font-bold text-ink">Próximas citas <span className="font-normal text-muted">· {activeCount(next.flatMap(day => day.appointments))}</span></h3>
            {next.map(dayBox)}
        </div>}
        {past.length > 0 && <details open={filtered || !next.length} className="group">
            <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-x-2 rounded-lg text-ink focus-visible:outline-2 focus-visible:outline-brand-700 [&::-webkit-details-marker]:hidden">
                <AppIcon name="forward" className="size-4 shrink-0 text-brand-700 transition-transform group-open:rotate-90" />
                <h3 className="text-lg font-bold">Días anteriores <span className="font-normal text-muted">· {activeCount(past.flatMap(day => day.appointments))}</span></h3>
            </summary>
            <div className="mt-2 space-y-3">{past.map(dayBox)}</div>
        </details>}
        {active && detail && <AppointmentDetail appointment={active} anchor={detail.anchor} trigger={detail.trigger} close={() => setDetail(null)}
            personal={personal} saving={saving} updateStatus={updateStatus}
            actionError={actionError && (active.id === actionError.id || active.group?.participants.some(row => row.id === actionError.id)) ? actionError.message : ""} />}
    </div>;
}
