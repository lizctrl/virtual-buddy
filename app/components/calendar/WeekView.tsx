"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { dayKey } from "@/app/lib/calendar";
import { appointmentHours, eventRelatedName, serviceName, type Appointment, type Block } from "@/app/components/dashboard/agenda-events";
import AgendaDay, { AppointmentDetail } from "@/app/components/dashboard/AgendaDay";
import TimeGrid from "./TimeGrid";

const dateLabel = new Intl.DateTimeFormat("es-CR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export default function WeekView({ days, byDay, blocksForDay, selected, onSelect, loading, personal, filtered, saving, actionError, updateStatus }: {
    days: Date[]; byDay: Map<string, Appointment[]>; blocksForDay: (day: string) => Block[]; selected: string;
    onSelect: (day: string) => void; loading: boolean;
} & Pick<ComponentProps<typeof AgendaDay>, "personal" | "filtered" | "saving" | "actionError" | "updateStatus">) {
    const scroll = useRef<HTMLDivElement>(null);
    const [detail, setDetail] = useState<{ appointment: Appointment; trigger: HTMLElement; anchor: DOMRect } | null>(null);
    // Resolve the event again after owner actions so capacity/status never stays stale.
    const active = detail && [...byDay.values()].flat().find(row => row.id === detail.appointment.id);
    const start = dayKey(days[0]);
    useEffect(() => { if (scroll.current) scroll.current.scrollTop = 8 * 84; }, [start]);
    function showDetail(appointment: Appointment, anchor: HTMLElement, trigger = anchor) {
        setDetail({ appointment, trigger, anchor: anchor.getBoundingClientRect() });
    }
    return <section aria-label="Agenda semanal" className="min-w-0 space-y-3">
        <p className="text-xs text-slate-600">Días en columnas y horas en filas. En pantallas pequeñas puedes desplazar esta cuadrícula o abrir un día.</p>
        {loading && <p role="status" className="text-sm text-slate-600">Cargando semana…</p>}
        <div ref={scroll} tabIndex={0} aria-label="Cuadrícula semanal desplazable" className="max-h-[36rem] overflow-auto rounded-xl border border-indigo-200 bg-white focus-visible:outline-2 focus-visible:outline-indigo-600">
            <div className="grid min-w-[56rem] grid-cols-7">
                {days.map((date, index) => {
                    const day = dayKey(date);
                    const blocks = blocksForDay(day);
                    return <div key={day} className="relative min-w-0 border-r border-indigo-100 last:border-r-0">
                        <button type="button" aria-pressed={day === selected} onClick={() => onSelect(day)}
                            className="sticky top-0 z-20 min-h-14 w-full border-b border-indigo-100 bg-white px-2 text-sm font-bold text-indigo-950 capitalize aria-pressed:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-indigo-600">
                            {dateLabel.format(date)}
                            {blocks.length > 0 && <span className="block text-[10px] text-amber-900">Contiene bloqueos</span>}
                        </button>
                        <TimeGrid day={day} appointments={byDay.get(day) ?? []} blocks={blocks} personal={personal}
                            showDetail={showDetail} showHours={index === 0} scrollable={false} />
                    </div>;
                })}
            </div>
        </div>
        <details className="rounded-lg bg-white p-3 text-sm text-slate-900">
            <summary className="min-h-11 cursor-pointer font-semibold">Ver citas de la semana como lista</summary>
            <ul className="space-y-2">
                {days.flatMap(date => (byDay.get(dayKey(date)) ?? []).map(row => <li key={row.id}>
                    <button type="button" onClick={event => showDetail(row, event.currentTarget)} className="min-h-11 w-full rounded-lg border border-indigo-100 p-2 text-left focus-visible:outline-2 focus-visible:outline-indigo-600">
                        {dateLabel.format(date)} · {appointmentHours(row)} · {serviceName(row)} · {eventRelatedName(row, personal)}
                    </button>
                </li>))}
            </ul>
            {!loading && !days.some(date => byDay.get(dayKey(date))?.length) && <p>{filtered ? "No hay citas que coincidan con los filtros esta semana." : "No hay citas esta semana."}</p>}
        </details>
        {active && detail && <AppointmentDetail appointment={active} anchor={detail.anchor} trigger={detail.trigger} close={() => setDetail(null)}
            saving={saving} personal={personal} updateStatus={updateStatus}
            actionError={actionError && (active.id === actionError.id || active.group?.participants.some(row => row.id === actionError.id)) ? actionError.message : ""} />}
    </section>;
}
