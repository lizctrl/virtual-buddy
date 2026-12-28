"use client";

import { useEffect, useRef } from "react";
import { calendarInstant, calendarTimeZone } from "@/app/lib/calendar";
import type { BookingSlot } from "@/app/lib/flexible-schedule";
import { hourLabels } from "@/app/components/dashboard/agenda-events";
import { timelineLayout } from "./timeline-layout";

const timeLabel = new Intl.DateTimeFormat("es-CR", { hour: "numeric", minute: "2-digit", timeZone: calendarTimeZone });
const hourHeight = 84;

export default function TimeSlotPicker({ slots, value, onChange, disabled, day, timeline = false, scrollable = true, showHours = true, label = "2. Elige una hora" }: {
    slots: BookingSlot[]; value: string; onChange: (slot: BookingSlot) => void; disabled: boolean;
    day?: string; timeline?: boolean; scrollable?: boolean; showHours?: boolean; label?: string;
}) {
    const scroll = useRef<HTMLDivElement>(null);
    const midnight = day ? +calendarInstant(day, "00:00") : 0;
    const events = timeline && day ? timelineLayout(slots.map(slot => ({ slot,
        start: Math.max(0, (+new Date(slot.startsAt) - midnight) / 60_000),
        end: Math.min(1440, (+new Date(slot.endsAt) - midnight) / 60_000)
    }))) : [];
    const firstHour = Math.max(0, Math.floor((events[0]?.start ?? 480) / 60) - 1);
    useEffect(() => {
        if (timeline && scrollable && scroll.current) scroll.current.scrollTop = firstHour * hourHeight;
    }, [day, firstHour, scrollable, timeline]);

    function choice(slot: BookingSlot, compact = false) {
        const selected = value === slot.startsAt;
        return <>
            <input className="peer sr-only" type="radio" name={timeline ? "booking-time-timeline" : "booking-time"} value={slot.startsAt}
                checked={selected} disabled={slot.remaining <= 0} onChange={() => onChange(slot)} />
            <span className={`block h-full min-w-0 rounded-lg border border-[#B9DAD7] bg-[#E1F2F1] text-neutral-800 transition-colors peer-checked:border-brand-600 peer-checked:bg-brand-50 peer-checked:ring-1 peer-checked:ring-brand-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-700 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 ${compact ? "overflow-hidden px-2 py-1 text-xs" : "min-h-11 px-3 py-3 text-sm"}`}>
                <span className="block font-semibold tabular-nums"><span className="whitespace-nowrap">{timeLabel.format(new Date(slot.startsAt))} –</span> <span className="whitespace-nowrap">{timeLabel.format(new Date(slot.endsAt))}</span></span>
                <span className="block text-xs">{slot.durationMinutes} min · {slot.mode === "GROUP" ? "Sesión grupal" : "Cita individual"}</span>
                {!compact && slot.venue && <span className="block break-words">{slot.venue.name}</span>}
                {!compact && slot.venue?.address && <span className="block break-words text-xs text-neutral-600">{slot.venue.address}</span>}
                {!compact && slot.venue?.information && <span className="block break-words text-xs text-neutral-600">{slot.venue.information}</span>}
                <span className={`${compact && slot.mode !== "GROUP" ? "sr-only" : "mt-1 block text-[10px]"} font-semibold text-brand-900`}>{slot.remaining <= 0 ? "Completa" : slot.mode === "GROUP" ? `${slot.remaining} de ${slot.capacity} cupos disponibles` : "Disponible"}</span>
                {selected && <span className={compact ? "sr-only" : "block text-xs font-bold text-brand-900"}>✓ Horario seleccionado</span>}
            </span>
        </>;
    }

    return <fieldset disabled={disabled} className="relative min-w-0">
        <legend className={timeline ? "sr-only" : "mb-2 font-semibold text-neutral-900"}>{label}</legend>
        {timeline && day ? <div ref={scroll} tabIndex={scrollable ? 0 : undefined} aria-label={`Horarios disponibles del ${day}`}
            className={`relative bg-white focus-visible:outline-2 focus-visible:outline-brand-600 ${scrollable ? "max-h-[34rem] overflow-y-auto overscroll-contain" : ""}`}>
            <div className="relative" style={{ height: 24 * hourHeight }}>
                {Array.from({ length: 24 }, (_, hour) => <div key={hour} className="flex border-t border-neutral-100" style={{ height: hourHeight }}>
                    <span aria-hidden={!showHours} className={`${showHours ? "w-12 pr-1.5" : "w-0 overflow-hidden px-0"} shrink-0 pt-1 text-right text-[11px] font-medium tracking-tight whitespace-nowrap text-neutral-500`}>{hourLabels[hour]}</span>
                    <span aria-hidden="true" className="mt-[41px] flex-1 border-t border-neutral-100/60" />
                </div>)}
                <div className={`absolute inset-y-0 right-1 ${showHours ? "left-12" : "left-0"}`}>
                    {events.map(({ slot, start, end, lane, lanes }) => <label key={`${slot.id ?? "weekly"}-${slot.startsAt}`} className="calendar-timeline-event absolute min-w-0 cursor-pointer"
                        title={`${timeLabel.format(new Date(slot.startsAt))} · ${slot.mode === "GROUP" ? `${slot.remaining} de ${slot.capacity} cupos` : "Disponible"}`}
                        style={{ top: start * hourHeight / 60, height: Math.max(2, (end - start) * hourHeight / 60), left: `calc(${lane / lanes * 100}% + 3px)`, width: `calc(${100 / lanes}% - 6px)` }}>
                        {choice(slot, true)}
                    </label>)}
                </div>
            </div>
        </div> : <div className={`grid gap-2 ${slots.every(slot => slot.mode !== "GROUP" && !slot.venue) ? "grid-cols-2" : "sm:grid-cols-2"}`}>
            {slots.map(slot => <label key={`${slot.id ?? "weekly"}-${slot.startsAt}`} className="min-w-0 cursor-pointer">{choice(slot)}</label>)}
        </div>}
    </fieldset>;
}
