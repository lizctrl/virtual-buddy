"use client";

import { useState, type ComponentProps } from "react";
import { calendarInstant, dayKey } from "@/app/lib/calendar";
import { appointmentEnd, isGroupSession, clockTime, dayLength, eventRelatedName, serviceName, toneFor, type Appointment, type Block } from "@/app/components/dashboard/agenda-events";
import AgendaDay, { AppointmentDetail } from "@/app/components/dashboard/AgendaDay";

const dateLabel = new Intl.DateTimeFormat("es-CR", { dateStyle: "full", timeZone: "UTC" });

/** Shared day-grouped list: presentation of the calendar's authorized projection. */
export default function AppointmentList({ days, byDay, blocksForDay, personal, filtered, saving, actionError, updateStatus }: {
    days: Date[]; byDay: Map<string, Appointment[]>; blocksForDay?: (day: string) => Block[];
} & Pick<ComponentProps<typeof AgendaDay>, "personal" | "filtered" | "saving" | "actionError" | "updateStatus">) {
    const [detail, setDetail] = useState<{ id: number; trigger: HTMLElement; anchor: DOMRect } | null>(null);
    const sections = days.map(date => ({ date, key: dayKey(date), appointments: [...(byDay.get(dayKey(date)) ?? [])].sort((a, b) => +new Date(a.dueDate) - +new Date(b.dueDate) || a.id - b.id), blocks: personal ? [] : blocksForDay?.(dayKey(date)) ?? [] }))
        .filter(day => day.appointments.length || day.blocks.length);
    const active = detail && sections.flatMap(day => day.appointments).find(row => row.id === detail.id);

    return <div className="min-w-0 space-y-6">
        {sections.length === 0 && <p className="rounded-xl border border-neutral-100 bg-white p-4 text-sm text-neutral-600">
            {filtered ? "No hay citas que coincidan con los filtros en estas fechas." : "No hay citas ni sesiones en estas fechas."}
        </p>}
        {sections.map(({ date, key, appointments, blocks }) => <section key={key} aria-label={dateLabel.format(date)} className="min-w-0">
            <h3 className="border-b border-line pb-2 text-sm font-semibold break-words text-neutral-900 first-letter:uppercase">{dateLabel.format(date)}</h3>
            {blocks.map(block => {
                const midnight = +calendarInstant(key, "00:00");
                const start = Math.max(midnight, +new Date(block.startsAt));
                const end = Math.min(midnight + dayLength, +new Date(block.endsAt));
                return <p key={block.id} className="mt-2 rounded-lg calendar-blocked p-3 text-sm break-words text-neutral-800">Horario bloqueado · {start === midnight && end === midnight + dayLength ? "Todo el día" : `${clockTime.format(start)} – ${clockTime.format(end)}`}</p>;
            })}
            <ul className="divide-y divide-line">
                {appointments.map(row => <li key={row.id}>
                    <button type="button" onClick={event => {
                        setDetail({ id: row.id, trigger: event.currentTarget, anchor: event.currentTarget.getBoundingClientRect() });
                    }} className="flex min-h-14 w-full items-center gap-x-3 rounded-lg py-2.5 text-left hover:bg-brand-50 sm:gap-x-4 sm:px-2 focus-visible:outline-2 focus-visible:outline-brand-600">
                        <span className="w-20 shrink-0 text-sm font-semibold text-brand-700 sm:w-44">{clockTime.format(new Date(row.dueDate))}<span className="font-normal text-muted max-sm:sr-only"> – {clockTime.format(appointmentEnd(row))}</span></span>
                        <span className="min-w-0 flex-1 break-words">
                            <span className="block text-sm font-semibold text-neutral-900">{serviceName(row)}</span>
                            <span className="block text-sm text-muted">{eventRelatedName(row, personal)}</span>
                        </span>
                        <span className={`max-w-28 shrink-0 rounded-full px-2.5 py-1 text-center text-xs sm:max-w-none font-semibold break-words ${toneFor(row.status).chip}`}>{row.group ? row.group.blocked ? "Sesión grupal · Horario bloqueado" : "Sesión grupal" : `${isGroupSession(row) ? "Sesión grupal · " : ""}${toneFor(row.status).label}`}</span>
                        <span className="sr-only">Ver detalles</span>
                    </button>
                </li>)}
            </ul>
        </section>)}
        {active && detail && <AppointmentDetail appointment={active} anchor={detail.anchor} trigger={detail.trigger} close={() => setDetail(null)}
            personal={personal} saving={saving} updateStatus={updateStatus}
            actionError={actionError && (active.id === actionError.id || active.group?.participants.some(row => row.id === actionError.id)) ? actionError.message : ""} />}
    </div>;
}
