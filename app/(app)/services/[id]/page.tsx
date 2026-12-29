"use client";
import { PageCrumb } from "@/app/components/layout/PageLayout";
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
import WhatsappReminders from "@/app/components/ui/WhatsappReminders";
import PanelSection, { failedNotice } from "@/app/components/dashboard/PanelSection";
import { panelPrimary } from "@/app/components/dashboard/panel-styles";
import { slotTime } from "@/app/components/calendar/TimeSlotPicker";
import { calendarDate, calendarTimeZone, maxAppointmentDescription } from "@/app/lib/calendar";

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
    const [noteOpen, setNoteOpen] = useState(false);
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
                <section className="min-w-0 text-neutral-900">
                    {options && <PageCrumb>{options.service.name}</PageCrumb>}
                    {loading && <p ref={loadingRef} tabIndex={-1} role="status">Cargando horarios…</p>}
                    {(loadError || options && !days.length) && <Link href="/explore" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-brand-800 hover:underline focus-visible:outline-2 focus-visible:outline-brand-700">
                        <AppIcon name="back" className="size-4 shrink-0" /> Explorar servicios
                    </Link>}
                    {loadError && <BookingAvailabilityFeedback error={loadError} onRetry={reloadSlots} />}
                    {bookingError && <p ref={errorRef} tabIndex={-1} role="alert" className={`mb-4 ${failedNotice}`}>{bookingError}</p>}
                    {needsLogin && <Link href={`/login?next=/services/${id}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 underline">Inicia sesión para continuar</Link>}
                    {options && (
                        <>
                            <header className="mb-5 flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-1">
                                <div className="min-w-0 flex-1 break-words">
                                    <p className="text-sm font-medium text-muted">{options.service.business}</p>
                                    <h1 ref={titleRef} tabIndex={-1} className="mt-1 text-2xl font-semibold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-brand-700 sm:text-3xl">{options.service.name}</h1>
                                    <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-neutral-700">
                                        <span className="inline-flex items-center gap-1.5"><AppIcon name="hours" className="size-4 shrink-0 text-brand" />{options.service.durationMinutes} min</span>
                                        {price && <span className="inline-flex items-center gap-1.5"><AppIcon name="income" className="size-4 shrink-0 text-brand" /><strong className="font-semibold text-ink">{price}</strong> por persona</span>}
                                    </p>
                                </div>
                                <PublicShare kind="service" id={options.service.id} name={options.service.name} />
                            </header>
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
                                <WhatsappReminders startsAt={confirmation.appointment.dueDate} />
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
                            ) : (<>
                                <form onSubmit={book} aria-busy={submitting} className="grid min-w-0 items-start gap-x-6 gap-y-5 lg:gap-y-4 rounded-card border border-line bg-white p-4 shadow-card lg:grid-cols-[minmax(0,1fr)_18rem] lg:grid-rows-[auto_auto_1fr] xl:grid-cols-[minmax(0,1fr)_20rem]">
                                    <BookingCalendar slots={options.slots} day={day} value={selected} disabled={submitting}
                                        onDayChange={value => { setSelectedDay(value); setSelected(""); setBookingError(""); }}
                                        onChange={slot => { setSelectedDay(calendarDate(new Date(slot.startsAt))); setSelected(slot.startsAt); setBookingError(""); }} />
                                    <aside aria-label="Tu reserva" className={`-mx-4 -mb-4 min-w-0 space-y-2 rounded-b-card border-t border-line bg-white p-4 lg:static! lg:col-start-2 lg:row-start-3 lg:m-0 lg:rounded-none lg:px-0 lg:pb-0 lg:shadow-none ${selectedSlot ? "z-20 shadow-[0_-12px_24px_-16px_rgb(13_59_64/35%)] [@media(min-height:36rem)]:sticky [@media(min-height:36rem)]:bottom-0 md:[@media(min-height:36rem)]:-bottom-6" : ""}`}>
                                        <section aria-label="Resumen de reserva" aria-live="polite" className="text-sm text-neutral-700 [overflow-wrap:anywhere]">
                                            {selectedSlot ? <>
                                                <p className="text-base font-semibold text-ink first-letter:uppercase">{slotDay.format(new Date(selected))}</p>
                                                <p className="flex flex-wrap justify-between gap-x-3"><span>{slotHours(selected, selectedSlot.endsAt)}</span>{price && <strong className="font-semibold text-ink">{price}</strong>}</p>
                                                {selectedSlot.mode === "GROUP" && <p>Sesión grupal · {selectedSlot.remaining} de {selectedSlot.capacity} cupos disponibles</p>}
                                                {selectedSlot.venue && <p>{selectedSlot.venue.name}{selectedSlot.venue.address && ` · ${selectedSlot.venue.address}`}</p>}
                                                {selectedSlot.venue?.information && <p>{selectedSlot.venue.information}</p>}
                                            </> : <p>Todavía no has elegido la hora.</p>}
                                        </section>
                                        <Button type="submit" disabled={!selectedSlot || selectedSlot.remaining <= 0 || submitting} className="min-h-12 w-full text-base!">
                                            {submitting ? "Confirmando…" : "Confirmar cita"}
                                        </Button>
                                        <details open={noteOpen} onToggle={event => setNoteOpen(event.currentTarget.open)}>
                                            <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-lg text-sm font-semibold text-brand-800 hover:underline focus-visible:outline-2 focus-visible:outline-brand-700 [&::-webkit-details-marker]:hidden">{noteOpen ? "Ocultar la nota" : description.trim() ? "Ver tu nota" : "Agregar una nota"}</summary>
                                            <label htmlFor="booking-description" className="sr-only">Nota para el negocio (opcional)</label>
                                            <textarea id="booking-description" aria-describedby="booking-description-help" rows={2} maxLength={maxAppointmentDescription}
                                                value={description} onChange={e => setDescription(e.target.value)} disabled={submitting}
                                                placeholder="Algo que el negocio deba saber"
                                                className="w-full rounded-control border border-field bg-white p-3 text-base text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-700" />
                                            <p id="booking-description-help" className="text-xs text-neutral-600">No escribas datos de salud ni otra información sensible.</p>
                                        </details>
                                    </aside>
                                </form>
                                <p className="mt-3 flex flex-wrap items-center gap-x-3 text-sm text-neutral-600">Hora de Costa Rica.
                                    <button type="button" className="inline-flex min-h-11 items-center rounded-lg font-semibold text-brand-800 underline underline-offset-4 hover:text-brand focus-visible:outline-2 focus-visible:outline-brand-700" disabled={submitting} onClick={reloadSlots}
                                        title="Al actualizar, vuelve a elegir un horario. Tu nota se conserva en esta página.">Actualizar horarios</button></p>
                            </>)}
                        </>
                    )}
                </section>
            </div>
        </div>
    );
}
