"use client";
import { displayMoney } from "@/app/lib/service-pricing";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import BookingCalendar from "@/app/components/calendar/BookingCalendar";
import BookingAvailabilityFeedback from "@/app/components/calendar/BookingAvailabilityFeedback";
import AppIcon from "@/app/components/ui/AppIcon";
import Button from "@/app/components/ui/Button";
import AppointmentDownload from "@/app/components/calendar/AppointmentDownload";
import PublicShare from "@/app/components/directory/PublicShare";
import { apiGet, apiPost } from "@/app/lib/api/client";
import PanelSection, { failedNotice } from "@/app/components/dashboard/PanelSection";
import { panelPrimary } from "@/app/components/dashboard/panel-styles";
import { slotTime } from "@/app/components/calendar/TimeSlotPicker";
import { calendarDate, calendarTimeZone, formatAppointment, maxAppointmentDescription } from "@/app/lib/calendar";

import type { BookingSlot, VenueSummary } from "@/app/lib/flexible-schedule";

const slotDay = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: calendarTimeZone });
/** "9:30 a. m. a 10:00 a. m." */
const slotHours = (startsAt: string, endsAt: string) => `${slotTime.format(new Date(startsAt))} a ${slotTime.format(new Date(endsAt))}`;

interface BookingOptions {
    service: { id: number; name: string; business: string; priceAmount?: string | null; currency?: string | null; durationMinutes: number };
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
    const titleRef = useRef<HTMLHeadingElement>(null);
    const focusAfterRetry = useRef(false);
    const loadingRef = useRef<HTMLParagraphElement>(null);
    const [submitting, setSubmitting] = useState(false);
    const [confirmation, setConfirmation] = useState<{
        appointment: { id: number; dueDate: string; endsAt: string | null; status: string; venue: VenueSummary | null };
        email: "accepted" | "unconfigured" | "failed";
    } | null>(null);

    useEffect(() => { if (bookingError) errorRef.current?.focus(); }, [bookingError]);
    useEffect(() => { if (confirmation) document.getElementById("booking-confirmed")?.focus(); }, [confirmation]);
    useEffect(() => {
        if (!loading && options && focusAfterRetry.current) {
            focusAfterRetry.current = false;
            titleRef.current?.focus();
        }
    }, [loading, options]);
    useEffect(() => {
        let active = true;
        apiGet<BookingOptions>(endpoint).then(result => {
            if (!active) return;
            if (result.ok) {
                setOptions(result.data);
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

    const price = options?.service.priceAmount != null && options.service.currency ? displayMoney(options.service.priceAmount, options.service.currency) : "";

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
        <div lang="es" className="min-w-0 pb-4">
            <div className="mx-auto max-w-[90rem]">
                <Link href="/explore" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-brand-800 hover:underline focus-visible:outline-2 focus-visible:outline-brand-700">
                    <AppIcon name="back" className="size-4 shrink-0" /> Explorar servicios
                </Link>
                <section className="mt-2 min-w-0 text-neutral-900">
                    {loading && <p ref={loadingRef} tabIndex={-1} role="status">Cargando horarios…</p>}
                    {loadError && <BookingAvailabilityFeedback error={loadError} onRetry={reloadSlots} />}
                    {bookingError && <p ref={errorRef} tabIndex={-1} role="alert" className={`mb-4 ${failedNotice}`}>{bookingError}</p>}
                    {needsLogin && <Link href={`/login?next=/services/${id}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 underline">Inicia sesión para continuar</Link>}
                    {options && (
                        <>
                            <header className="mb-5 flex min-w-0 flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
                                <div className="min-w-0 basis-full break-words sm:flex-1 sm:basis-auto">
                                    <p className="text-sm font-medium text-muted">{options.service.business}</p>
                                    <h1 ref={titleRef} tabIndex={-1} className="mt-1 text-2xl font-semibold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-brand-700 sm:text-3xl">{options.service.name}</h1>
                                    <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-neutral-700">
                                        <span className="inline-flex items-center gap-1.5"><AppIcon name="hours" className="size-4 shrink-0 text-brand" />{options.service.durationMinutes} min</span>
                                        {price && <span className="inline-flex items-center gap-1.5"><AppIcon name="income" className="size-4 shrink-0 text-brand" /><strong className="font-semibold text-ink">{price}</strong> por persona</span>}
                                    </p>
                                </div>
                                <PublicShare kind="service" id={options.service.id} name={options.service.name} />
                            </header>
                            <ol aria-label="Progreso de reserva" className="mb-5 grid grid-cols-3 gap-2 text-xs sm:gap-4 sm:text-sm">
                                {[
                                    { label: "Servicio", complete: true, current: false },
                                    { label: "Fecha y hora", complete: !!selectedSlot || !!confirmation, current: !selectedSlot && !confirmation },
                                    { label: "Confirmar", complete: !!confirmation, current: !!selectedSlot && !confirmation }
                                ].map((step, index) => <li key={step.label} aria-current={step.current ? "step" : undefined}
                                    className={`flex min-w-0 flex-col items-start gap-2 rounded-lg px-2 py-3 sm:flex-row sm:items-center ${step.current ? "bg-brand-soft font-semibold text-brand-900" : "text-muted"}`}>
                                    <span aria-hidden="true" className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${step.complete ? "bg-brand-700 text-white" : step.current ? "border border-brand-300 text-brand-800" : "border border-neutral-200"}`}>{step.complete ? "✓" : index + 1}</span>
                                    <span className="min-w-0 max-w-full break-words">{step.label}</span>
                                </li>)}
                            </ol>
                            {confirmation ? (<>
                                <div role="status" className="max-w-3xl">
                                    <PanelSection id="booking-confirmed" icon="success" tone="green" title="Cita confirmada" text={`Reserva #${confirmation.appointment.id}`}>
                                        <p className="text-lg font-semibold text-ink first-letter:uppercase">{slotDay.format(new Date(confirmation.appointment.dueDate))}</p>
                                        <p className="text-neutral-700">{confirmation.appointment.endsAt ? slotHours(confirmation.appointment.dueDate, confirmation.appointment.endsAt) : slotTime.format(new Date(confirmation.appointment.dueDate))}</p>
                                        {confirmation.appointment.venue && <p className="mt-2 text-sm text-neutral-700 [overflow-wrap:anywhere]">{confirmation.appointment.venue.name}{confirmation.appointment.venue.address && ` · ${confirmation.appointment.venue.address}`}</p>}
                                        <p className="mt-3 border-t border-line pt-3 text-sm text-neutral-600">
                                            {confirmation.email === "accepted"
                                                ? "Enviamos la confirmación por correo a ti y al negocio. Si no te llega, mira tu cita en Mis citas."
                                                : confirmation.email === "unconfigured"
                                                    ? "Tu reserva quedó guardada. Por ahora no enviamos correos: consulta tu cita en Mis citas."
                                                    : "Tu reserva quedó guardada. El correo de confirmación no pudo enviarse. Puedes consultar tu confirmación en Mis citas."}
                                        </p>
                                        <Link href="/my-appointments" className={`${panelPrimary} mt-4`}>Ver mis citas</Link>
                                    </PanelSection>
                                </div>
                                <div className="max-w-3xl">
                                <AppointmentDownload event={{
                                    id: confirmation.appointment.id, serviceName: options.service.name, businessName: options.service.business,
                                    startsAt: confirmation.appointment.dueDate, endsAt: confirmation.appointment.endsAt, status: confirmation.appointment.status
                                }} />
                                </div>
                            </>
                            ) : days.length === 0 ? (
                                <div className="mt-6 space-y-3">
                                    <p role="status" className="rounded-lg bg-neutral-100 p-4 text-sm text-neutral-700">
                                        No hay horarios disponibles en los próximos 60 días. Puedes volver a explorar otros servicios.
                                    </p>
                                </div>
                            ) : (
                                <form onSubmit={book} aria-busy={submitting} className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_20rem]">
                                    <div className="min-w-0 space-y-3">
                                    <PanelSection id="booking-when" icon="calendar" tone="petrol" title="Elige el día y la hora" text="En hora de Costa Rica.">
                                    <BookingCalendar slots={options.slots} day={day} value={selected} disabled={submitting}
                                        onDayChange={value => { setSelectedDay(value); setSelected(""); setBookingError(""); }}
                                        onChange={slot => { setSelectedDay(calendarDate(new Date(slot.startsAt))); setSelected(slot.startsAt); setBookingError(""); }} />
                                    <p className="mt-4 flex flex-wrap items-center gap-x-1.5 border-t border-line pt-2 text-sm text-neutral-600">¿No ves la hora que buscas?
                                        <button type="button" className="inline-flex min-h-11 items-center rounded-lg font-semibold text-brand-800 underline underline-offset-4 hover:text-brand focus-visible:outline-2 focus-visible:outline-brand-700" disabled={submitting} onClick={reloadSlots}
                                            title="Al actualizar, vuelve a elegir un horario. Tu nota se conserva en esta página.">Actualizar horarios</button></p>
                                    </PanelSection>
                                    {selectedSlot && <a href="#booking-summary" className="sticky bottom-3 z-20 flex min-h-12 w-full items-center justify-center rounded-control bg-brand px-4 text-center text-sm font-semibold text-white shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 lg:hidden"
                                        onClick={() => requestAnimationFrame(() => document.getElementById("booking-summary")?.focus())}><span>{formatAppointment(selected)} · Revisar mi reserva</span></a>}
                                    </div>
                                    <aside id="booking-summary" tabIndex={-1} aria-label="Tu reserva" className="min-w-0 scroll-mt-20 rounded-card focus-visible:outline-2 focus-visible:outline-brand-700 lg:sticky lg:top-4">
                                    <PanelSection id="booking-summary-title" icon="reservations" tone="sand" title="Tu reserva" text="Revisa y confirma.">
                                    <div className="space-y-4">
                                    <section aria-label="Resumen de reserva" aria-live="polite" className="text-sm text-neutral-700 [overflow-wrap:anywhere]">
                                        <p className="text-base font-semibold text-ink">{options.service.name}</p>
                                        <p>{options.service.business}</p>
                                        <div className="mt-3 border-t border-line pt-3">
                                            {selectedSlot ? <>
                                                <p className="text-base font-semibold text-ink first-letter:uppercase">{slotDay.format(new Date(selected))}</p>
                                                <p>{slotHours(selected, selectedSlot.endsAt)} · {selectedSlot.durationMinutes} min</p>
                                                {selectedSlot.mode === "GROUP" && <p className="mt-2 font-semibold">Sesión grupal · {selectedSlot.remaining} de {selectedSlot.capacity} cupos disponibles</p>}
                                                {selectedSlot.venue && <p className="mt-2">{selectedSlot.venue.name}{selectedSlot.venue.address && ` · ${selectedSlot.venue.address}`}</p>}
                                                {selectedSlot.venue?.information && <p>{selectedSlot.venue.information}</p>}
                                            </> : <p>Todavía no has elegido la hora.</p>}
                                        </div>
                                        {price && <p className="mt-3 flex flex-wrap justify-between gap-2 border-t border-line pt-3"><span>Precio</span><strong className="font-semibold text-ink">{price}</strong></p>}
                                    </section>
                                    <div className="space-y-1.5">
                                        <label htmlFor="booking-description" className="block text-sm font-semibold text-neutral-900">Nota para el negocio <span className="font-normal text-neutral-600">(opcional)</span></label>
                                        <textarea id="booking-description" aria-describedby="booking-description-help" rows={2} maxLength={maxAppointmentDescription}
                                            value={description} onChange={e => setDescription(e.target.value)} disabled={submitting}
                                            placeholder="Algo que deban saber"
                                            className="w-full rounded-control border border-field bg-white p-3 text-sm text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-700" />
                                        <p id="booking-description-help" className="text-xs text-neutral-600">La verá el negocio. No escribas datos de salud ni otra información sensible.</p>
                                    </div>
                                    <Button type="submit" disabled={!selectedSlot || selectedSlot.remaining <= 0 || submitting} className="w-full py-3">
                                        {submitting ? "Confirmando…" : "Confirmar cita"}
                                    </Button>
                                    <p className="text-center text-xs text-neutral-600">{selectedSlot ? "La hora queda reservada cuando confirmas." : "Elige un día y una hora para confirmar."}</p>
                                    </div>
                                    </PanelSection>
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
