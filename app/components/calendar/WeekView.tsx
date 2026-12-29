"use client";

import { useState, type ComponentProps } from "react";
import { dayKey } from "@/app/lib/calendar";
import type { Hours } from "@/app/lib/flexible-schedule";
import { type Appointment, type Block } from "@/app/components/dashboard/agenda-events";
import AgendaDay, { AppointmentDetail } from "@/app/components/dashboard/AgendaDay";
import TimeGrid from "./TimeGrid";
import AppointmentList from "./AppointmentList";
import WeekViewport from "./WeekViewport";

const dateLabel = new Intl.DateTimeFormat("es-CR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export default function WeekView({ days, byDay, blocksForDay, hoursForDay, selected, onSelect, loading, personal, filtered, saving, actionError, updateStatus, onCreate }: {
    days: Date[]; byDay: Map<string, Appointment[]>; blocksForDay: (day: string) => Block[]; hoursForDay?: (day: string) => Hours[]; selected: string;
    onSelect: (day: string) => void; loading: boolean;
} & Pick<ComponentProps<typeof AgendaDay>, "personal" | "filtered" | "saving" | "actionError" | "updateStatus" | "onCreate">) {
    const [detail, setDetail] = useState<{ appointment: Appointment; trigger: HTMLElement; anchor: DOMRect } | null>(null);
    // Resolve the event again after owner actions so capacity/status never stays stale.
    const active = detail && [...byDay.values()].flat().find(row => row.id === detail.appointment.id);
    const start = dayKey(days[0]);
    function showDetail(appointment: Appointment, anchor: HTMLElement, trigger = anchor) {
        setDetail({ appointment, trigger, anchor: anchor.getBoundingClientRect() });
    }
    return <section aria-label="Agenda semanal" className="min-w-0 space-y-3">
        <p className="text-xs text-neutral-600 lg:sr-only">Desliza para ver toda la semana o toca un día para abrirlo.</p>
        {loading && <p role="status" className="text-sm text-neutral-600">Cargando semana…</p>}
        <WeekViewport label="Cuadrícula semanal desplazable" selected={selected} start={start}>
                {days.map(date => {
                    const day = dayKey(date);
                    const blocks = blocksForDay(day);
                    return <div key={day} className="relative min-w-0 border-r border-line last:border-r-0">
                        <button data-week-day={day} type="button" aria-pressed={day === selected} onClick={() => onSelect(day)}
                            className="sticky top-0 z-20 h-14 w-full border-b border-line bg-white px-2 text-sm font-semibold text-neutral-700 first-letter:uppercase aria-pressed:bg-brand-50 aria-pressed:text-brand-800 focus-visible:outline-2 focus-visible:outline-brand-600">
                            {dateLabel.format(date)}
                            {blocks.length > 0 && <span className="block text-xs font-normal text-neutral-600">Contiene bloqueos</span>}
                        </button>
                        <TimeGrid day={day} appointments={byDay.get(day) ?? []} blocks={blocks} hours={hoursForDay?.(day)} personal={personal}
                            showDetail={showDetail} showHours={false} scrollable={false} onCreate={onCreate} />
                    </div>;
                })}
        </WeekViewport>
        <details className="bg-white text-sm text-neutral-900">
            <summary className="min-h-11 cursor-pointer py-3 font-semibold">Ver citas de la semana como lista</summary>
            {!loading && <AppointmentList days={days} byDay={byDay} blocksForDay={personal ? undefined : blocksForDay}
                personal={personal} filtered={filtered} saving={saving} actionError={actionError} updateStatus={updateStatus} />}
        </details>
        {active && detail && <AppointmentDetail appointment={active} anchor={detail.anchor} trigger={detail.trigger} close={() => setDetail(null)}
            saving={saving} personal={personal} updateStatus={updateStatus}
            actionError={actionError && (active.id === actionError.id || active.group?.participants.some(row => row.id === actionError.id)) ? actionError.message : ""} />}
    </section>;
}
