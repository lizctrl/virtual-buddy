"use client";

import { useEffect, useRef } from "react";
import { calendarInstant } from "@/app/lib/calendar";
import { appointmentEnd, appointmentHours, compactTime, eventRelatedName, serviceName, toneFor, type Appointment, type Block } from "@/app/components/dashboard/agenda-events";
import CurrentTimeLine from "./CurrentTimeLine";

const minutesPerDay = 1440;
const hourHeight = 84;
const hours = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, "0")}:00`);
const minuteHeight = hourHeight / 60;

interface Event {
    appointment: Appointment;
    start: number;
    end: number;
}

function placeEvents(events: Event[]) {
    const groups: { events: (Event & { lane: number })[]; laneEnds: number[]; end: number }[] = [];

    for (const event of events) {
        let group = groups.at(-1);
        if (!group || event.start >= group.end) {
            group = { events: [], laneEnds: [], end: event.end };
            groups.push(group);
        }
        const available = group.laneEnds.findIndex(end => end <= event.start);
        const lane = available < 0 ? group.laneEnds.length : available;
        group.laneEnds[lane] = event.end;
        group.end = Math.max(group.end, event.end);
        group.events.push({ ...event, lane });
    }

    return groups.flatMap(group => group.events.map(event => ({ ...event, lanes: group.laneEnds.length })));
}

export default function TimeGrid({ day, appointments, blocks, personal, showDetail, scrollable = true, showHours = true }: {
    day: string; appointments: Appointment[]; blocks: Block[]; personal: boolean; scrollable?: boolean; showHours?: boolean;
    showDetail: (appointment: Appointment, anchor: HTMLElement, trigger?: HTMLElement) => void;
}) {
    const scroll = useRef<HTMLDivElement>(null);
    const relatedName = (appointment: Appointment) => eventRelatedName(appointment, personal);
    const midnight = +calendarInstant(day, "00:00");
    const minute = (instant: string | Date) => (+new Date(instant) - midnight) / 60_000;
    const timedBlocks = blocks;
    const events = placeEvents(appointments.map(appointment => {
        const start = Math.max(0, minute(appointment.dueDate));
        const end = Math.min(minutesPerDay, minute(appointmentEnd(appointment)));
        return { appointment, start, end };
    }).sort((a, b) => a.start - b.start));

    const firstMinute = Math.min(
        events[0]?.start ?? Infinity,
        ...timedBlocks.map(block => Math.max(0, minute(block.startsAt)))
    );
    const initialHour = Math.max(0, Math.floor((Number.isFinite(firstMinute) ? firstMinute : 480) / 60) - 1);
    useEffect(() => {
        if (scrollable && scroll.current) scroll.current.scrollTop = initialHour * hourHeight;
    }, [day, initialHour, scrollable]);

    return (
                <div ref={scroll} tabIndex={0} aria-label={`Línea de tiempo de ${day}`} className={`relative focus-visible:outline-2 focus-visible:outline-indigo-600 ${scrollable ? "max-h-[31rem] overflow-y-auto overscroll-contain" : ""}`}>
                    <div className="relative" style={{ height: hours.length * hourHeight }}>
                        <CurrentTimeLine day={day} minuteHeight={minuteHeight} />
                        {hours.map(hour => (
                            <div key={hour} className="flex border-t border-slate-100 first:border-0" style={{ height: hourHeight }}>
                                <span className={`${showHours ? "w-12 sm:w-16" : "w-0 overflow-hidden"} shrink-0 px-0 pt-1 text-right text-[10px] font-semibold tabular-nums text-slate-500`}>{hour}</span>
                                <span className="mt-[41px] flex-1 border-t border-dashed border-slate-100" aria-hidden="true" />
                            </div>
                        ))}
                        <div className={`pointer-events-none absolute inset-y-0 right-1 border-l border-slate-100 ${showHours ? "left-12 sm:left-16" : "left-0"}`}>
                            {timedBlocks.map(block => {
                                const start = Math.max(0, minute(block.startsAt));
                                const end = Math.min(minutesPerDay, minute(block.endsAt));
                                return <div key={block.id}
                                    className="absolute right-0 left-0 overflow-hidden rounded-md border-l-2 border-amber-400 bg-amber-50/90 px-2 text-xs font-semibold text-amber-900"
                                    style={{ top: start * minuteHeight, height: (end - start) * minuteHeight }}>
                                    Horario bloqueado · {start === 0 ? "00:00" : compactTime.format(new Date(block.startsAt))}–{end === minutesPerDay ? "24:00" : compactTime.format(new Date(block.endsAt))}
                                </div>;
                            })}
                            {events.map(({ appointment, start, end, lane, lanes }) => {
                                const tone = toneFor(appointment.status);
                                return (
                                    <article key={appointment.id}
                                        onDoubleClick={event => {
                                            const card = event.currentTarget;
                                            showDetail(appointment, card, card.querySelector("button") ?? card);
                                        }}
                                        className={`pointer-events-auto absolute flex min-w-0 cursor-default items-start gap-1 overflow-hidden rounded-md border-l-4 border-current px-1.5 py-0.5 ${tone.chip}`}
                                        style={{ top: start * minuteHeight,
                                            height: Math.max(2, (end - start) * minuteHeight),
                                            left: `calc(${lane / lanes * 100}% + 2px)`, width: `calc(${100 / lanes}% - 4px)` }}>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-xs font-bold">{serviceName(appointment)}{appointment.group && " · Sesión grupal"}</p>
                                            <p className="truncate text-[11px] leading-tight">{appointmentHours(appointment)} · {relatedName(appointment)}</p>
                                            {end - start >= 60 && appointment.description && <p className="mt-1 truncate text-xs">{appointment.description}</p>}
                                        </div>
                                        <button type="button" aria-label={`Ver detalles de ${serviceName(appointment)}, ${relatedName(appointment)}, ${appointment.group ? appointment.group.blocked ? "Horario bloqueado" : "Sesión grupal" : tone.label}`}
                                            title="Ver detalles" className="shrink-0 rounded px-1.5 py-0.5 min-h-9 min-w-9 text-sm font-bold hover:bg-white/70 focus-visible:outline-2"
                                            onClick={event => { event.stopPropagation(); showDetail(appointment, event.currentTarget.closest("article") ?? event.currentTarget, event.currentTarget); }}>···</button>
                                    </article>
                                );
                            })}
                        </div>
                    </div>
                </div>
    );
}
