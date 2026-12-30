"use client";

import AppIcon from "@/app/components/ui/AppIcon";
import { useEffect, useRef } from "react";
import { calendarInstant, formatAppointment } from "@/app/lib/calendar";
import type { Hours } from "@/app/lib/flexible-schedule";
import { isGroupSession, appointmentEnd, appointmentHours, clockTime, hourLabels, eventRelatedName, serviceName, eventTone, type Appointment, type Block } from "@/app/components/dashboard/agenda-events";
import { SourceIcon } from "@/app/components/dashboard/BookingOrigin";
import CreateLayer, { type CreateAt } from "./CreateLayer";
import CurrentTimeLine from "./CurrentTimeLine";
import { dayPeriod, t } from "@/app/lib/i18n";
import { timelineLayout } from "./timeline-layout";

const minutesPerDay = 1440;
const hourHeight = 84;
const minuteHeight = hourHeight / 60;

export default function TimeGrid({ day, appointments, blocks, hours = [], personal, showDetail, scrollable = true, showHours = true, onCreate }: {
    day: string; appointments: Appointment[]; blocks: Block[]; /** Horas en que atiende el negocio: el fondo del día. */ hours?: Hours[]; personal: boolean; scrollable?: boolean; showHours?: boolean; /** Empieza una cita en una hora vacía. Solo en el negocio. */ onCreate?: CreateAt;
    showDetail: (appointment: Appointment, anchor: HTMLElement, trigger?: HTMLElement) => void;
}) {
    const scroll = useRef<HTMLDivElement>(null);
    const relatedName = (appointment: Appointment) => eventRelatedName(appointment, personal);
    const midnight = +calendarInstant(day, "00:00");
    const minute = (instant: string | Date) => (+new Date(instant) - midnight) / 60_000;
    const timedBlocks = blocks;
    const open = hours.map(hour => [hour.start, hour.end!].map(time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))));
    const events = timelineLayout(appointments.map(appointment => {
        const start = Math.max(0, minute(appointment.dueDate));
        const end = Math.min(minutesPerDay, minute(appointmentEnd(appointment)));
        return { appointment, start, end };
    }).sort((a, b) => a.start - b.start));

    const firstMinute = Math.min(
        events[0]?.start ?? Infinity,
        open[0]?.[0] ?? Infinity,
        ...timedBlocks.map(block => Math.max(0, minute(block.startsAt)))
    );
    const initialHour = Math.max(0, Math.floor((Number.isFinite(firstMinute) ? firstMinute : 480) / 60) - 1);
    useEffect(() => {
        if (scrollable && scroll.current) scroll.current.scrollTop = initialHour * hourHeight;
    }, [day, initialHour, scrollable]);

    return (
                <div ref={scroll} tabIndex={0} aria-label={t("Línea de tiempo de {day}", { day })} className={`relative focus-visible:outline-2 focus-visible:outline-brand-600 ${scrollable ? "max-h-(--timeline-height,31rem) overflow-y-auto overscroll-contain" : ""}`}>
                    <div className="relative" style={{ height: 24 * hourHeight }}>
                        <CurrentTimeLine day={day} minuteHeight={minuteHeight} />
                        {hourLabels().map(hour => (
                            <div key={hour} className="flex border-t border-line first:border-0" style={{ height: hourHeight }}>
                                <span aria-hidden={!showHours} className={`${showHours ? "w-14 pr-2 sm:w-18 sm:pr-3" : "w-0 overflow-hidden"} shrink-0 pt-1 text-right text-xs whitespace-nowrap font-medium tabular-nums text-muted`}>{hour}</span>
                                <span className="mt-[41px] flex-1 border-t border-neutral-100/70" aria-hidden="true" />
                            </div>
                        ))}
                        <div className={`pointer-events-none absolute inset-y-0 right-1 border-l border-line ${showHours ? "left-14 sm:left-18" : "left-0"}`}>
                            {open.map(([start, end]) => <div key={start} aria-hidden="true" className="absolute right-0 left-0 rounded-md bg-brand-50"
                                style={{ top: start * minuteHeight, height: (end - start) * minuteHeight }} />)}
                            {onCreate && <CreateLayer day={day} minuteHeight={minuteHeight} blocks={blocks} onCreate={onCreate} />}
                            {timedBlocks.map(block => {
                                const start = Math.max(0, minute(block.startsAt));
                                const end = Math.min(minutesPerDay, minute(block.endsAt));
                                return <div key={block.id}
                                    className="absolute right-0 left-0 overflow-hidden rounded-md border border-l-3 border-blocked-200 border-l-blocked-500 bg-blocked-100 px-2.5 py-1 text-xs font-semibold text-blocked-900"
                                    style={{ top: start * minuteHeight, height: (end - start) * minuteHeight }}>
                                    <AppIcon name="block" className="mr-1 inline size-3.5 shrink-0 stroke-[2.5] align-[-2px]" />{block.reason || t("Horario bloqueado")} · {start === 0 && end === minutesPerDay ? t("Todo el día") : `${start === 0 ? `12:00 ${dayPeriod(0)}` : clockTime.format(new Date(block.startsAt))} – ${end === minutesPerDay ? `12:00 ${dayPeriod(0)}` : clockTime.format(new Date(block.endsAt))}`}
                                </div>;
                            })}
                            {events.map(({ appointment, start, end, lane, lanes }) => {
                                const tone = eventTone(appointment);
                                // Same order as the list: the owner looks for the client, who must not be cut off on a phone.
                                // En la semana cada cita es angosta: el botón la cubre entera y el nombre usa todo el ancho.
                                const clientFirst = !personal && !appointment.group && !isGroupSession(appointment);
                                return (
                                    <article key={appointment.id} data-appointment={appointment.id}
                                        onClick={event => {
                                            const card = event.currentTarget;
                                            showDetail(appointment, card, card.querySelector("button") ?? card);
                                        }}
                                        className={`calendar-timeline-event pointer-events-auto absolute flex min-w-0 cursor-pointer items-start gap-1 ${end - start >= 30 ? "overflow-visible" : "overflow-hidden"} rounded-md border px-2.5 py-1 ${tone.frame} ${tone.edge} ${tone.chip}`}
                                        style={{ top: start * minuteHeight,
                                            height: Math.max(2, (end - start) * minuteHeight),
                                            left: `calc(${lane / lanes * 100}% + 2px)`, width: `calc(${100 / lanes}% - 4px)` }}>
                                        <div className="max-h-full min-w-0 flex-1 overflow-hidden">
                                            <p className="flex min-w-0 items-center gap-1 text-sm leading-tight font-semibold"><span className="truncate">{clientFirst ? relatedName(appointment) : serviceName(appointment)}{isGroupSession(appointment) && ` ${t("· Sesión grupal")}`}</span>{clientFirst && <SourceIcon row={appointment} className="size-3" />}</p>
                                            <p className="truncate text-xs leading-tight tabular-nums">{!appointment.group && appointment.status !== "confirmed" && <strong>{tone.label} · </strong>}{appointmentHours(appointment)} · {clientFirst ? serviceName(appointment) : relatedName(appointment)}</p>
                                            {end - start >= 60 && appointment.description && <p className="mt-1 truncate text-xs">{appointment.description}</p>}
                                        </div>
                                        <button type="button" aria-label={t("Ver detalles de {service}, {name}, {date}, {hours}, {status}", { service: serviceName(appointment), name: relatedName(appointment), date: formatAppointment(appointment.dueDate), hours: appointmentHours(appointment), status: appointment.group ? appointment.group.blocked ? t("Sesión grupal, Horario bloqueado") : t("Sesión grupal") : `${isGroupSession(appointment) ? `${t("Sesión grupal,")} ` : ""}${tone.label}` })}
                                            title={t("Ver detalles")} className={showHours || personal ? "shrink-0 self-center rounded px-1.5 py-0.5 min-h-11 min-w-11 text-sm font-bold hover:bg-surface/70 focus-visible:outline-2" : "absolute inset-0 rounded-md text-transparent focus-visible:outline-2"}
                                            onClick={event => { event.stopPropagation(); showDetail(appointment, event.currentTarget.closest("article") ?? event.currentTarget, event.currentTarget); }}>···</button>
                                    </article>
                                );
                            })}
                        </div>
                    </div>
                </div>
    );
}
