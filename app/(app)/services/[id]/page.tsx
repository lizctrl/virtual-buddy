"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import BookingCalendar from "@/app/components/calendar/BookingCalendar";
import BookingAvailabilityFeedback from "@/app/components/calendar/BookingAvailabilityFeedback";
import AppIcon from "@/app/components/ui/AppIcon";
import Button from "@/app/components/ui/Button";
import PublicShare from "@/app/components/directory/PublicShare";
import { apiGet, apiPost } from "@/app/lib/api/client";
import { calendarDate, formatAppointment, maxAppointmentDescription } from "@/app/lib/calendar";
import { calendarControl } from "@/app/components/calendar/CalendarToolbar";

import type { BookingSlot, VenueSummary } from "@/app/lib/flexible-schedule";

interface BookingOptions {
    service: { id: number; name: string; business: string; durationMinutes: number };
    slots: BookingSlot[];
}

export default function ServiceDetailPage() {
    const { id } = useParams<{ id: string }>();
    return <Booking key={id} id={id} />;
}

function Booking({ id }: { id: string }) {
    const endpoint = `/api/v1/service/${id}/slots`;
    const [options, setOptions] = useState<BookingOptions | null>(null);
    const [loading, setLoading] = useState(true);
    const [retry, setRetry] = useState(0);
    const [selectedDay, setSelectedDay] = useState("");
    const [selected, setSelected] = useState("");
    const [description, setDescription] = useState("");
    const [loadError, setLoadError] = useState<{ message: string; status: number } | null>(null);
    const [bookingError, setBookingError] = useState("");
    const [needsLogin, setNeedsLogin] = useState(false);
    const submittingRef = useRef(false);
    const refreshingRef = useRef(true);
    const errorRef = useRef<HTMLParagraphElement>(null);
    const confirmationRef = useRef<HTMLHeadingElement>(null);
    const titleRef = useRef<HTMLHeadingElement>(null);
    const focusAfterRetry = useRef(false);
    const loadingRef = useRef<HTMLParagraphElement>(null);
    const [submitting, setSubmitting] = useState(false);
    const [confirmation, setConfirmation] = useState<{
        appointment: { id: number; dueDate: string; venue: VenueSummary | null };
        email: "accepted" | "unconfigured" | "failed";
    } | null>(null);

    useEffect(() => { if (bookingError) errorRef.current?.focus(); }, [bookingError]);
    useEffect(() => { if (confirmation) confirmationRef.current?.focus(); }, [confirmation]);
    useEffect(() => {
        let active = true;
        apiGet<BookingOptions>(endpoint).then(result => {
            if (!active) return;
            if (result.ok) {
                setOptions(result.data);
                if (focusAfterRetry.current) {
                    focusAfterRetry.current = false;
                    requestAnimationFrame(() => { if (active) titleRef.current?.focus(); });
                }
            }
            else setLoadError({ message: result.message, status: result.status });
            refreshingRef.current = false;
            setLoading(false);
        });
        return () => { active = false; };
    }, [endpoint, retry]);

    const byDay = new Map<string, BookingSlot[]>();
    for (const slot of options?.slots ?? []) {
        const day = calendarDate(new Date(slot.startsAt));
        const times = byDay.get(day) ?? [];
        times.push(slot);
        byDay.set(day, times);
    }
    const days = [...byDay.keys()];
    const day = selectedDay || days[0];
    const times = byDay.get(day) ?? [];
    const selectedSlot = times.find(slot => slot.startsAt === selected);

    function reloadSlots() {
        if (submittingRef.current || refreshingRef.current || confirmation) return;
        refreshingRef.current = true;
        focusAfterRetry.current = true;
        setSelected("");
        setOptions(null);
        setLoadError(null);
        setBookingError("");
        setLoading(true);
        setRetry(value => value + 1);
        requestAnimationFrame(() => loadingRef.current?.focus());
    }

    async function book(event: React.FormEvent) {
        event.preventDefault();
        const slot = times.find(item => item.startsAt === selected);
        if (!slot || slot.remaining <= 0 || submittingRef.current || refreshingRef.current) return;
        submittingRef.current = true;
        setSubmitting(true);
        setBookingError("");
        setNeedsLogin(false);
        try {
            const result = await apiPost<NonNullable<typeof confirmation>>("/api/v1/appointment", {
                serviceId: Number(id), dueDate: slot.startsAt, slotId: slot.id ?? undefined, venueId: slot.venue?.id ?? null, description
            });
            if (result.ok) {
                setConfirmation(result.data);
            } else {
                setBookingError(result.status === 401 ? "Inicia sesión para confirmar tu cita. El horario todavía no está reservado." : result.message);
                setNeedsLogin(result.status === 401);
                if (result.status === 409) {
                    refreshingRef.current = true;
                    setSelected("");
                    setOptions(null);
                    setLoading(true);
                    const fresh = await apiGet<BookingOptions>(endpoint);
                    if (fresh.ok) setOptions(fresh.data);
                    else setLoadError({ message: fresh.message, status: fresh.status });
                    refreshingRef.current = false;
                    setLoading(false);
                }
            }
        } finally {
            submittingRef.current = false;
            refreshingRef.current = false;
            setSubmitting(false);
        }
    }

    return (
        <div lang="es" className="min-w-0 py-2 sm:py-4">
            <div className="mx-auto max-w-7xl">
                <Link href="/explore" className="text-sm font-medium text-blue-700 hover:underline">
                    ← Explorar servicios
                </Link>
                <section className="mt-4 min-w-0 text-slate-900">
                    {loading && <p ref={loadingRef} tabIndex={-1} role="status">Cargando horarios…</p>}
                    {loadError && <BookingAvailabilityFeedback error={loadError} onRetry={reloadSlots} />}
                    {bookingError && <p ref={errorRef} tabIndex={-1} role="alert" className="mt-4 rounded-lg p-2 text-sm text-red-700 focus-visible:outline-2 focus-visible:outline-red-700">{bookingError}</p>}
                    {needsLogin && <Link href={`/login?next=/services/${id}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-blue-700 underline">Inicia sesión para continuar</Link>}
                    {options && (
                        <>
                            <div className="mb-6 flex flex-col items-start justify-between gap-4 xl:flex-row"><div className="w-full min-w-0 flex-1 break-words xl:w-auto"><p className="text-xs font-semibold tracking-wide text-indigo-700">{options.service.business}</p>
                            <h1 ref={titleRef} tabIndex={-1} className="mt-1 text-3xl font-bold break-words text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-700">{options.service.name}</h1>
                            <p className="mt-2 flex items-center gap-2 text-sm text-slate-500"><AppIcon name="calendar" className="size-4" /> Duración habitual: {options.service.durationMinutes} min · Hora de Costa Rica</p></div>
                            <div className="w-full min-w-0 space-y-2 xl:w-auto xl:max-w-sm">
                                <PublicShare kind="service" id={options.service.id} name={options.service.name} />
                                {!confirmation && <div className="max-w-sm space-y-1">
                                    <button type="button" className={calendarControl} disabled={submitting} onClick={reloadSlots}>Actualizar horarios</button>
                                    <p className="text-xs text-slate-600">Al actualizar, vuelve a elegir un horario. Tu nota se conserva en esta página.</p>
                                </div>}
                            </div></div>
                            {confirmation ? (
                                <div role="status" className="mt-6 min-w-0 rounded-xl bg-emerald-50 p-5 break-words text-emerald-950">
                                    <h2 ref={confirmationRef} tabIndex={-1} className="text-lg font-bold focus-visible:outline-2 focus-visible:outline-emerald-700">Cita confirmada</h2>
                                    <p className="mt-1">{formatAppointment(confirmation.appointment.dueDate)} · Reserva #{confirmation.appointment.id}</p>
                                    {confirmation.appointment.venue && <p className="mt-1 text-sm font-medium">{confirmation.appointment.venue.name}{confirmation.appointment.venue.address && ` · ${confirmation.appointment.venue.address}`}</p>}
                                    <p className="mt-2 text-sm">
                                        {confirmation.email === "accepted"
                                            ? "El servicio de correo aceptó las confirmaciones para el cliente y el negocio. Revisa tu bandeja de entrada."
                                            : confirmation.email === "unconfigured"
                                                ? "Tu reserva quedó guardada. El envío de correos todavía no está configurado. Puedes consultar tu confirmación en Mis citas."
                                                : "Tu reserva quedó guardada. El correo de confirmación no pudo enviarse. Puedes consultar tu confirmación en Mis citas."}
                                    </p>
                                    <Link href="/my-appointments" className="mt-4 inline-block text-sm font-semibold underline">Ver mis citas</Link>
                                </div>
                            ) : days.length === 0 ? (
                                <div className="mt-6 space-y-3">
                                    <p role="status" className="rounded-lg bg-slate-100 p-4 text-sm text-slate-700">
                                        No hay horarios disponibles en los próximos 60 días. Puedes volver a explorar otros servicios.
                                    </p>
                                </div>
                            ) : (
                                <form onSubmit={book} aria-busy={submitting} className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
                                    <BookingCalendar slots={options.slots} day={day} value={selected} disabled={submitting}
                                        onDayChange={value => { setSelectedDay(value); setSelected(""); setBookingError(""); }}
                                        onChange={slot => { setSelectedDay(calendarDate(new Date(slot.startsAt))); setSelected(slot.startsAt); setBookingError(""); }} />
                                    <aside aria-label="Tu reserva" className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:sticky xl:top-4">
                                    <div className="flex items-center gap-3 border-b border-slate-100 pb-4"><span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-700"><AppIcon name="calendar" /></span><div><h2 className="text-sm font-semibold">Tu reserva</h2><p className="text-xs text-slate-500">Revisa los detalles antes de confirmar</p></div></div>
                                    {!selectedSlot && <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-600"><p className="font-medium text-slate-800">Encuentra tu próximo espacio</p><p>Elige un día en el calendario y selecciona un bloque horario.</p></div>}
                                    {selectedSlot && <section aria-label="Resumen de reserva" className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm break-words text-indigo-950">
                                        <h3 className="mb-2 font-semibold">Resumen de tu reserva</h3>
                                        <p>{options.service.name} · {options.service.business}</p>
                                        <p>{formatAppointment(selected)} · Hora de Costa Rica</p>
                                        <p>Finaliza: {formatAppointment(selectedSlot.endsAt)} · {selectedSlot.durationMinutes} min</p>
                                        {selectedSlot.mode === "GROUP" && <p className="mt-2 font-semibold">Sesión grupal · {selectedSlot.remaining} de {selectedSlot.capacity} cupos disponibles</p>}
                                        {selectedSlot.venue && <p className="mt-2">{selectedSlot.venue.name}{selectedSlot.venue.address && ` · ${selectedSlot.venue.address}`}</p>}
                                        {selectedSlot.venue?.information && <p>{selectedSlot.venue.information}</p>}
                                        <p className="mt-1 text-xs">El servidor comprueba el cupo al confirmar. Elegir un horario no lo aparta.</p>
                                    </section>}
                                    <div className="space-y-1.5">
                                        <label htmlFor="booking-description" className="block text-sm font-semibold text-slate-900">Nota para el negocio <span className="font-normal text-slate-500">(opcional)</span></label>
                                        <textarea id="booking-description" rows={2} maxLength={maxAppointmentDescription}
                                            value={description} onChange={e => setDescription(e.target.value)} disabled={submitting}
                                            placeholder="Agrega un detalle que debamos saber sobre tu cita"
                                            className="w-full rounded-md border border-slate-500 p-3 text-sm text-slate-900" />
                                    </div>
                                    <Button type="submit" disabled={!selectedSlot || selectedSlot.remaining <= 0 || submitting} className="w-full py-3">
                                        {submitting ? "Confirmando…" : "Confirmar cita"}
                                    </Button>
                                    <p className="text-center text-xs text-slate-500">La cita se confirma automáticamente si el horario sigue disponible.</p>
                                    </aside>
                                </form>
                            )}
                        </>
                    )}
                </section>
            </div>
        </div>
    );
}
