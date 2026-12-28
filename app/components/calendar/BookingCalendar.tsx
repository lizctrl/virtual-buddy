"use client";

import { useEffect, useRef, useState } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import { calendarDate, parseDay } from "@/app/lib/calendar";
import type { BookingSlot } from "@/app/lib/flexible-schedule";
import DatePicker from "./DatePicker";
import TimeSlotPicker from "./TimeSlotPicker";

const dayLabel = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** El día y sus horas a la vez. Solo proyecta los horarios públicos de la API; no deduce disponibilidad. */
export default function BookingCalendar({ slots, day, value, onDayChange, onChange, disabled }: {
    slots: BookingSlot[]; day: string; value: string; onDayChange: (day: string) => void;
    onChange: (slot: BookingSlot) => void; disabled: boolean;
}) {
    const hours = useRef<HTMLElement>(null);
    const [chosen, setChosen] = useState(0);
    // En pantallas pequeñas las horas quedan debajo del calendario: al elegir un día se llevan a la vista.
    useEffect(() => {
        if (!chosen) return;
        hours.current?.querySelector<HTMLElement>("h3")?.focus({ preventScroll: true });
        hours.current?.scrollIntoView({ block: "nearest" });
    }, [chosen]);

    const byDay = new Map<string, BookingSlot[]>();
    for (const slot of [...slots].sort((a, b) => a.startsAt.localeCompare(b.startsAt))) {
        const key = calendarDate(new Date(slot.startsAt));
        byDay.set(key, [...(byDay.get(key) ?? []), slot]);
    }
    const times = byDay.get(day) ?? [];
    const label = dayLabel.format(parseDay(day)!);
    const venue = times.length && times.every(slot => slot.venue?.id === times[0].venue?.id) ? times[0].venue : null;

    return <div className="@container">
        <div className="grid min-w-0 gap-5 @xl:grid-cols-2 @xl:gap-6">
            <DatePicker bare label="Día de tu cita" value={day} availableDays={[...byDay.keys()]} disabled={disabled}
                onChange={next => { onDayChange(next); setChosen(count => count + 1); }} />
            <section ref={hours} aria-labelledby="booking-hours-title" className="min-w-0 scroll-mt-4 border-t border-line pt-5 @xl:border-t-0 @xl:border-l @xl:pt-4 @xl:pl-6">
                <h3 id="booking-hours-title" tabIndex={-1} className="text-lg font-semibold tracking-tight text-ink first-letter:uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700">{label}</h3>
                <p className="text-sm text-neutral-600">{times.length ? `${times.length} ${times.length === 1 ? "horario" : "horarios"} para elegir` : "Este día no tiene horarios. Elige otro en el calendario."}</p>
                {venue && <p className="mt-2 flex min-w-0 gap-1.5 text-sm text-neutral-700 [overflow-wrap:anywhere]"><AppIcon name="location" className="mt-0.5 size-4 shrink-0 text-brand" /><span>{venue.name}{venue.address && ` · ${venue.address}`}</span></p>}
                {times.length > 0 && <div className="mt-4"><TimeSlotPicker slots={times} value={value} onChange={onChange} disabled={disabled} label={`Horarios del ${label}`} /></div>}
            </section>
        </div>
    </div>;
}
