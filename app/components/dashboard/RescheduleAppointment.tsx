"use client";

import { useEffect, useId, useRef, useState } from "react";
import AlertIcon from "@/app/components/ui/AlertIcon";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import Select from "@/app/components/ui/Select";
import { apiGet } from "@/app/lib/api/client";
import { calendarDate, calendarTimeZone } from "@/app/lib/calendar";
import type { BookingSlot } from "@/app/lib/flexible-schedule";
import { clientName, clockTime, type Appointment } from "./agenda-events";
import { alertButton, alertSecondary } from "./panel-styles";

const dayLabel = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: calendarTimeZone });

/** Offers the same free times the client sees; the server checks the chosen one again. */
export default function RescheduleAppointment({ appointment, saving, onSave, onClose }: {
    appointment: Appointment; saving: boolean; onSave: (slot: BookingSlot, reason: string) => void; onClose: () => void;
}) {
    const headingId = useId();
    const dayId = useId();
    const heading = useRef<HTMLHeadingElement>(null);
    const [attempt, setAttempt] = useState(0);
    const [slots, setSlots] = useState<BookingSlot[] | null>(null);
    const [error, setError] = useState("");
    const [day, setDay] = useState("");
    const [slot, setSlot] = useState<BookingSlot | null>(null);
    const [reason, setReason] = useState("");

    useEffect(() => { heading.current?.focus(); }, []);
    // The form grows when the times arrive; show it whole when it fits.
    useEffect(() => { heading.current?.closest("section")?.scrollIntoView?.({ block: "start" }); }, [slots]);
    useEffect(() => {
        let active = true;
        apiGet<{ slots: BookingSlot[] }>(`/api/v1/service/${appointment.serviceId}/slots`).then(result => {
            if (!active) return;
            if (result.ok) setSlots(result.data.slots.filter(item => item.remaining > 0));
            else setError(result.message);
        });
        return () => { active = false; };
    }, [appointment.serviceId, attempt]);

    const days = [...new Set((slots ?? []).map(item => calendarDate(new Date(item.startsAt))))];
    const selectedDay = day || days[0];
    const daySlots = (slots ?? []).filter(item => calendarDate(new Date(item.startsAt)) === selectedDay);
    const manyVenues = new Set(daySlots.map(item => item.venue?.id)).size > 1;

    return <section aria-labelledby={headingId} aria-busy={saving} className="space-y-3 text-left">
        <div className="max-sm:hidden"><AlertIcon look="info" small /></div>
        <h5 ref={heading} id={headingId} tabIndex={-1} className="text-center text-2xl font-bold max-sm:px-10 text-ink focus-visible:outline-2 focus-visible:outline-brand-700">Cambiar día y hora</h5>
        <p className="text-center text-base text-neutral-700"><strong className="text-ink">{clientName(appointment)}</strong><br />Ahora: {dayLabel.format(new Date(appointment.dueDate))}, {clockTime.format(new Date(appointment.dueDate))}</p>
        {!slots ? <RequestFeedback loading="Buscando horarios libres…" error={error && `No se pudieron cargar los horarios. ${error}`} onRetry={() => { setError(""); setAttempt(value => value + 1); }} />
            : !days.length ? <p className="text-sm text-neutral-700">Este servicio no tiene horarios libres. Agrega horas en Disponibilidad para poder mover la cita.</p>
            : <>
                <div><label htmlFor={dayId} className="mb-1 block text-base font-semibold">Nuevo día</label>
                <Select id={dayId} value={selectedDay} disabled={saving} className="w-full text-base"
                    options={days.map(value => ({ value, label: dayLabel.format(new Date(`${value}T18:00:00Z`)) }))}
                    onChange={event => { setDay(event.target.value); setSlot(null); }} /></div>
                <fieldset disabled={saving} className="relative min-w-0">
                    <legend className="mb-1 text-base font-semibold">Nueva hora</legend>
                    <div className="-mx-1 grid max-h-56 grid-cols-2 gap-2 overflow-y-auto p-1 min-[380px]:grid-cols-3">
                        {daySlots.map(item => <label key={`${item.id ?? "weekly"}-${item.startsAt}`} className="min-w-0 cursor-pointer">
                            <input type="radio" name="new-time" className="peer sr-only" checked={slot === item} onChange={() => setSlot(item)} />
                            <span className="flex min-h-12 flex-col items-center justify-center rounded-lg border border-field bg-white px-1 py-2 text-center text-base font-semibold text-ink hover:bg-brand-50 peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white peer-checked:hover:bg-brand-strong peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-700">
                                {clockTime.format(new Date(item.startsAt))}
                                {item.mode === "GROUP" && <span className="text-xs font-medium">{item.remaining} {item.remaining === 1 ? "cupo" : "cupos"}</span>}
                                {manyVenues && item.venue && <span className="max-w-full text-xs font-medium break-words">{item.venue.name}</span>}
                            </span>
                        </label>)}
                    </div>
                </fieldset>
                <label className="block text-base font-semibold">Motivo (opcional)
                    <textarea rows={2} maxLength={500} value={reason} disabled={saving} onChange={event => setReason(event.target.value)}
                        placeholder="Ej. Ese día cerramos antes" className="mt-1 w-full rounded-control border border-field bg-white p-3 text-base font-normal" /></label>
                <p className="text-sm text-neutral-600">El cliente verá el cambio y el motivo.</p>
                {slot && <p role="status" className="rounded-lg bg-brand-50 p-3 text-center text-base text-brand-950">Nuevo horario: <strong>{dayLabel.format(new Date(slot.startsAt))}, {clockTime.format(new Date(slot.startsAt))}</strong></p>}
            </>}
        <div className="flex flex-wrap gap-3 pt-1">
            <button type="button" className={alertSecondary} disabled={saving} onClick={onClose}>Volver</button>
            {!!days.length && <button type="button" className={`${alertButton} bg-brand hover:bg-brand-strong focus-visible:outline-brand-700`} disabled={saving || !slot} onClick={() => slot && onSave(slot, reason.trim())}>{saving ? "Guardando…" : "Guardar nuevo horario"}</button>}
        </div>
    </section>;
}
