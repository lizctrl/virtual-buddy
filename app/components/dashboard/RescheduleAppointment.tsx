"use client";

import { useEffect, useId, useRef, useState } from "react";
import TimeSlotPicker from "@/app/components/calendar/TimeSlotPicker";
import AlertIcon from "@/app/components/ui/AlertIcon";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import Select from "@/app/components/ui/Select";
import { apiGet } from "@/app/lib/api/client";
import { calendarDate, calendarTimeZone } from "@/app/lib/calendar";
import type { BookingSlot } from "@/app/lib/flexible-schedule";
import { clientName, type Appointment } from "./agenda-events";
import { panelPrimary, panelSecondary } from "./panel-styles";

const dayLabel = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: calendarTimeZone });

/** Offers the same free times the client sees; the server checks the chosen one again. */
export default function RescheduleAppointment({ appointment, saving, onSave, onClose }: {
    appointment: Appointment; saving: boolean; onSave: (slot: BookingSlot, reason: string) => void; onClose: () => void;
}) {
    const headingId = useId();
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

    return <section aria-labelledby={headingId} aria-busy={saving} className="space-y-3 text-left">
        <AlertIcon look="info" small />
        <h5 ref={heading} id={headingId} tabIndex={-1} className="text-center text-xl font-bold text-ink focus-visible:outline-2 focus-visible:outline-brand-700">Reprogramar la cita de {clientName(appointment)}</h5>
        {!slots ? <RequestFeedback loading="Buscando horarios libres…" error={error && `No se pudieron cargar los horarios. ${error}`} onRetry={() => { setError(""); setAttempt(value => value + 1); }} />
            : !days.length ? <p className="text-sm text-neutral-700">Este servicio no tiene horarios libres. Agrega horas en Disponibilidad para poder mover la cita.</p>
            : <>
                <Select label="Nuevo día" value={selectedDay} disabled={saving} className="w-full text-sm"
                    options={days.map(value => ({ value, label: dayLabel.format(new Date(`${value}T18:00:00Z`)) }))}
                    onChange={event => { setDay(event.target.value); setSlot(null); }} />
                <div className="max-h-64 overflow-y-auto p-0.5"><TimeSlotPicker label="Nueva hora" disabled={saving} value={slot?.startsAt ?? ""} onChange={setSlot}
                    slots={slots.filter(item => calendarDate(new Date(item.startsAt)) === selectedDay)} /></div>
                <label className="block text-sm font-medium">Motivo (opcional)
                    <textarea rows={2} maxLength={500} value={reason} disabled={saving} onChange={event => setReason(event.target.value)}
                        placeholder="Ej. Ese día cerramos antes" className="mt-1 w-full rounded-control border border-field bg-white p-3 text-sm font-normal" /></label>
                <p className="text-xs text-neutral-700">El cliente verá el cambio y el motivo.</p>
            </>}
        <div className="flex flex-wrap justify-center gap-2 pt-1">
            {!!days.length && <button type="button" className={panelPrimary} disabled={saving || !slot} onClick={() => slot && onSave(slot, reason.trim())}>{saving ? "Guardando…" : "Guardar nuevo horario"}</button>}
            <button type="button" className={panelSecondary} disabled={saving} onClick={onClose}>Volver</button>
        </div>
    </section>;
}
