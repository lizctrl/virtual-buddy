"use client";

import TimeGrid from "@/app/components/calendar/TimeGrid";
import AppointmentDownload from "@/app/components/calendar/AppointmentDownload";
import AlertIcon from "@/app/components/ui/AlertIcon";
import WhatsappLink from "@/app/components/ui/WhatsappLink";
import Link from "next/link";
import ClientBlock, { useClientBlocks } from "./ClientBlock";
import RescheduleAppointment from "./RescheduleAppointment";
import { trapDialogFocus } from "@/app/components/ui/dialog-keyboard";
import { useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { calendarInstant, formatAppointment } from "@/app/lib/calendar";
import type { BookingSlot } from "@/app/lib/flexible-schedule";
import { groupCapacity, isGroupSession, eventRelatedName, appointmentEnd, appointmentHours, businessName, clientName, dayLength, serviceName, toneFor, type Appointment, type StatusUpdate, type UpdateStatus, type Block } from "./agenda-events";

interface Props {
    day: string;
    title: string;
    appointments: Appointment[];
    blocks: Block[];
    loading: boolean;
    loadError: string;
    actionError: { id: number; message: string } | null;
    saving: number | null;
    personal: boolean;
    filtered?: boolean;
    updateStatus?: UpdateStatus;
    calendar: ReactNode;
}

export default function AgendaDay({ day, title, appointments, blocks, loading, loadError, actionError, saving, personal, filtered, updateStatus, calendar }: Props) {
    const relatedName = (appointment: Appointment) => eventRelatedName(appointment, personal);
    const [detail, setDetail] = useState<{ id: number; anchor: DOMRect; trigger: HTMLElement } | null>(null);
    const activeAppointment = appointments.find(appointment => appointment.id === detail?.id);
    const midnight = +calendarInstant(day, "00:00");
    const wholeDay = blocks.some(block => +new Date(block.startsAt) <= midnight && +new Date(block.endsAt) >= midnight + dayLength);

    function showDetail(appointment: Appointment, anchor: HTMLElement, trigger = anchor) {
        setDetail({ id: appointment.id, anchor: anchor.getBoundingClientRect(), trigger });
    }

    return (
        <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_15rem] lg:grid-rows-[auto_1fr]">
                <section aria-label="Citas del día" className="min-w-0 rounded-xl border border-neutral-100 bg-white p-3 lg:col-start-2 lg:row-start-2 lg:self-start">
                    <h4 className="text-sm font-bold text-neutral-900">{personal ? "Citas del día" : "Sesiones y citas del día"} <span className="font-medium text-neutral-500">· {appointments.length}</span></h4>
                    {loading && <p role="status" className="mt-2 text-xs text-neutral-600">Cargando agenda…</p>}
                    {!loading && !loadError && !appointments.length && <p className="mt-2 text-xs text-neutral-600">{filtered ? "No hay citas que coincidan con los filtros para este día." : "No hay citas para este día."}</p>}
                    <ul className="mt-2 divide-y divide-neutral-100">
                        {appointments.map(appointment => (
                            <li key={appointment.id}>
                                <button type="button" onClick={event => showDetail(appointment, event.currentTarget)}
                                    className="flex min-h-11 w-full items-start gap-2 rounded-md px-1 py-2 text-left hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600">
                                    <span className={`mt-1.5 size-2 shrink-0 rounded-full ${toneFor(appointment.status).dot}`} />
                                    <span className="min-w-0 break-words">
                                        <span className="block text-xs font-semibold text-neutral-900">{serviceName(appointment)}{isGroupSession(appointment) && " · Sesión grupal"}</span>
                                        <span className="block text-xs text-neutral-600">{appointmentHours(appointment)} · {relatedName(appointment)}</span>
                                        <span className="block text-xs font-medium text-neutral-700">{appointment.group ? appointment.group.blocked ? "Horario bloqueado" : "Sesión grupal" : toneFor(appointment.status).label}</span>
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            <section aria-label="Horario del día" className="relative min-w-0 self-start overflow-hidden rounded-xl border border-neutral-100 bg-white lg:col-start-1 lg:row-span-2 lg:row-start-1">
                <h3 className="sr-only">{title}</h3>
                {wholeDay && <p className="border-b border-neutral-200 bg-neutral-100 px-4 py-2 text-xs font-semibold text-neutral-800">Bloqueado todo el día</p>}
                <TimeGrid day={day} appointments={appointments} blocks={blocks} personal={personal} showDetail={showDetail} />
            </section>

            <aside aria-label="Calendario del mes" className="min-w-0 lg:col-start-2 lg:row-start-1">
                {calendar}
            </aside>

            {activeAppointment && detail && <AppointmentDetail appointment={activeAppointment} anchor={detail.anchor} trigger={detail.trigger}
                close={() => setDetail(null)} actionError={actionError && (actionError.id === activeAppointment.id || activeAppointment.group?.participants.some(row => row.id === actionError.id)) ? actionError.message : ""} saving={saving} personal={personal} updateStatus={updateStatus} />}
        </div>
    );
}

const alertButton = "min-h-11 rounded-control px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50";

export function AppointmentDetail({ appointment, anchor, trigger, close, saving, actionError, personal, updateStatus }: {
    appointment: Appointment;
    anchor: DOMRect;
    trigger: HTMLElement;
    close: () => void;
    saving: number | null;
    actionError: string;
    personal: boolean;
    updateStatus: Props["updateStatus"];
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const closeButton = useRef<HTMLButtonElement>(null);
    const headingId = useId();
    const cancellationId = useId();
    const [cancelling, setCancelling] = useState<Appointment | null>(null);
    const [moving, setMoving] = useState<Appointment | null>(null);
    const [reason, setReason] = useState("");
    const [reasonError, setReasonError] = useState("");
    const reasonField = useRef<HTMLTextAreaElement>(null);
    const [notice, setNotice] = useState("");
    const cancellationTrigger = useRef<HTMLButtonElement | null>(null);
    const keepButton = useRef<HTMLButtonElement>(null);
    const actionErrorRef = useRef<HTMLParagraphElement>(null);
    const submitting = useRef(false);

    useEffect(() => {
        if (!cancelling) return;
        keepButton.current?.focus();
        keepButton.current?.closest("section")?.scrollIntoView?.({ block: "nearest" });
    }, [cancelling]);
    useEffect(() => {
        if (actionError) actionErrorRef.current?.focus();
    }, [actionError]);

    function requestCancellation(row: Appointment, trigger: HTMLButtonElement) {
        setNotice("");
        setReason("");
        setReasonError("");
        cancellationTrigger.current = trigger;
        setCancelling(row);
    }
    function keepReservation() {
        if (submitting.current || saving !== null) return;
        setCancelling(null);
        setMoving(null);
        requestAnimationFrame(() => {
            if (cancellationTrigger.current?.isConnected) cancellationTrigger.current.focus();
            else closeButton.current?.focus();
        });
    }
    async function confirmCancellation() {
        if (!cancelling || !updateStatus || submitting.current || saving !== null) return;
        const text = reason.trim();
        if (!personal && !text) {
            setReasonError("Escribe el motivo para que el cliente sepa qué pasó.");
            reasonField.current?.focus();
            return;
        }
        submitting.current = true;
        try {
            const success = personal ? await updateStatus(cancelling, "cancelled") : await updateStatus(cancelling, "cancelled", { reason: text });
            if (success) {
                setNotice((personal ? `Cancelaste tu cita de ${serviceName(cancelling)}.` : `Reserva #${cancelling.id} de ${clientName(cancelling)} cancelada.`)
                    + cancellationEmailNotice(success, personal));
                setCancelling(null);
                requestAnimationFrame(() => dialog.current?.querySelector<HTMLElement>("h4")?.focus());
            }
        } finally { submitting.current = false; }
    }
    async function reschedule(slot: BookingSlot, text: string) {
        if (!moving || !updateStatus || submitting.current || saving !== null) return;
        submitting.current = true;
        try {
            const success = await updateStatus(moving, moving.status, { slot, reason: text });
            if (success) {
                setNotice(rescheduleNotice(moving, slot, success));
                setMoving(null);
                requestAnimationFrame(() => dialog.current?.querySelector<HTMLElement>("h4")?.focus());
            }
        } finally { submitting.current = false; }
    }
    function requestReschedule(row: Appointment, trigger: HTMLButtonElement) {
        setNotice("");
        cancellationTrigger.current = trigger;
        setMoving(row);
    }
    function dismiss() {
        if (submitting.current || saving !== null) return;
        if (cancelling || moving) keepReservation();
        else close();
    }
    const busy = saving !== null || cancelling !== null || moving !== null;
    const upcoming = new Date(appointment.dueDate) > new Date() && ["confirmed", "pending"].includes(appointment.status);
    const businessId = personal ? undefined : (appointment.group?.participants[0] ?? appointment).service?.catalog?.business.id;
    const clientBlocked = useClientBlocks(businessId);
    const blockButton = (row: Appointment) => {
        const initiallyBlocked = clientBlocked(row.userId);
        return businessId !== undefined && initiallyBlocked !== undefined
            && <ClientBlock key={row.userId} businessId={businessId} userId={row.userId} name={clientName(row)} disabled={busy} initiallyBlocked={initiallyBlocked} />;
    };
    const tone = toneFor(appointment.status);
    const duration = Math.round((+appointmentEnd(appointment) - +new Date(appointment.dueDate)) / 60_000);
    const capacity = groupCapacity(appointment);
    const panelWidth = 352;
    const [placement] = useState(() => {
        const width = document.documentElement.clientWidth;
        const side = anchor.right + panelWidth + 12 <= width ? anchor.right + 8 : anchor.left - panelWidth - 8;
        return { "--panel-x": `${Math.max(12, Math.min(side, width - panelWidth - 12))}px`, "--panel-y": `${anchor.top}px` } as CSSProperties;
    });

    useEffect(() => {
        const panel = dialog.current;
        panel?.showModal();
        closeButton.current?.focus();
        return () => {
            panel?.close();
            if (trigger.isConnected) trigger.focus({ preventScroll: true });
        };
    }, [trigger]);

    return (
        <dialog ref={dialog} aria-labelledby={headingId} onCancel={event => { event.preventDefault(); dismiss(); }}
            onKeyDown={trapDialogFocus}
            onClick={event => { if (event.target === event.currentTarget) dismiss(); }}
            style={placement}
            className="alert-pop fixed inset-0 m-auto h-fit max-h-[calc(100dvh-24px)] w-[calc(100%-24px)] max-w-[30rem] overflow-y-auto rounded-card border-0 bg-white p-0 text-center text-ink shadow-2xl backdrop:bg-black/50 sm:max-h-[calc(100dvh-48px)]">
            <div className="relative p-5 sm:p-7">
                <button ref={closeButton} type="button" disabled={saving !== null} onClick={dismiss} aria-label={cancelling || moving ? "Volver al detalle" : "Cerrar detalle"}
                    className="absolute top-2 right-2 min-h-11 min-w-11 rounded-lg text-2xl leading-tight text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 focus-visible:outline-2 focus-visible:outline-brand-600">×</button>
                {/* Each step replaces the detail; hiding it keeps the button that gets the focus back. */}
                <div hidden={cancelling !== null || moving !== null}>
                <AlertIcon look={notice ? "success" : appointment.status === "pending" ? "warning" : appointment.status === "confirmed" ? "info" : "muted"} />
                <header className="mt-4">
                        <p className="text-xs font-medium text-neutral-500">{appointment.group ? `Sesión grupal · Turno #${appointment.group.slotId}` : `${isGroupSession(appointment) ? "Sesión grupal · " : ""}Reserva #${appointment.id}`}</p>
                        <h4 id={headingId} tabIndex={-1} className="mt-1 break-words text-2xl font-bold focus-visible:outline-2 focus-visible:outline-brand-600">{serviceName(appointment)}</h4>
                </header>
                {notice && <p role="status" className="mt-3 rounded-lg bg-success-50 p-3 text-sm text-success-900">{notice}</p>}
                <div className="mt-3 rounded-xl bg-neutral-50 p-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${tone.chip}`}>{appointment.group ? appointment.group.blocked ? "Horario bloqueado" : "Sesión grupal" : tone.label}</span>
                    <p className="mt-2 text-sm font-semibold">{formatAppointment(appointment.dueDate)}</p>
                    <p className="text-xs text-neutral-600">{appointmentHours(appointment)} · {duration} min{!appointment.endsAt && !appointment.session?.endsAt && " aprox."} · Hora de Costa Rica</p>
                </div>
                {capacity && <SessionCapacity appointment={appointment} />}
                {!personal && appointment.group && <section aria-label="Participantes" className="mt-3 rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm text-brand-950">
                    <h5 className="mt-3 font-bold">Participantes</h5>
                    {!appointment.group.participants.length && <p className="mt-1">Todavía no hay reservas para esta sesión.</p>}
                    <ul className="mt-2 space-y-2 text-left">
                        {appointment.group.participants.map(row => <li key={row.id} className="rounded-lg bg-white p-3">
                            <p className="break-words font-semibold">{clientName(row)}</p>
                            <p className="text-xs">{toneFor(row.status).label} · Reserva #{row.id}</p>
                            {row.user?.email && <p className="break-all text-xs">{row.user.email}</p>}
                            {row.user?.phone && <p className="break-words text-xs">{row.user.phone}</p>}
                            {row.description && <p className="mt-1 break-words whitespace-pre-wrap text-xs">{row.description}</p>}
                            {updateStatus && ["confirmed", "pending"].includes(row.status) && new Date(row.dueDate) > new Date() && <div className="mt-2 flex flex-wrap gap-2">
                                {row.status === "pending" && <button type="button" disabled={busy} onClick={() => updateStatus(row, "confirmed")} className="min-h-11 max-w-full break-words rounded-control bg-brand px-3 text-xs font-semibold text-white focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50">Confirmar reserva de {clientName(row)}</button>}
                                <button type="button" disabled={busy} onClick={event => requestCancellation(row, event.currentTarget)} className="min-h-11 max-w-full break-words rounded-lg border border-danger-200 px-3 text-xs font-semibold text-danger-800 focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50">{saving === row.id ? "Guardando…" : `Cancelar reserva de ${clientName(row)}`}</button>
                                <button type="button" disabled={busy} onClick={event => requestReschedule(row, event.currentTarget)} className="min-h-11 max-w-full break-words rounded-lg border border-line bg-white px-3 text-xs font-semibold text-brand-800 focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50">Reprogramar a {clientName(row)}</button>
                            </div>}
                            {blockButton(row)}
                        </li>)}
                    </ul>
                </section>}
                <dl className="mt-3 space-y-2 text-sm">
                    {(personal || !appointment.group) && <div className="rounded-xl bg-neutral-50 p-3">
                        <dt className="text-xs font-semibold text-neutral-600">{personal ? "Negocio" : "Cliente"}</dt>
                        <dd className="mt-0.5 break-words font-semibold">{personal ? businessName(appointment) : clientName(appointment)}</dd>
                        {personal && appointment.service?.catalog?.business.whatsapp && <dd className="mt-2">
                            <p className="mb-2 text-xs text-neutral-600">¿Tienes una consulta o necesitas otro horario? Escríbele al negocio.</p>
                            <WhatsappLink number={appointment.service.catalog.business.whatsapp} business={businessName(appointment)} />
                        </dd>}
                        {!personal && appointment.user?.email && <dd className="break-all text-xs text-neutral-600">{appointment.user.email}</dd>}
                        {!personal && appointment.user?.phone && <dd className="break-words text-xs text-neutral-600">{appointment.user.phone}</dd>}
                        {!personal && <dd>{blockButton(appointment)}</dd>}
                    </div>}
                    {appointment.venue && <div className="rounded-xl bg-neutral-50 p-3">
                        <dt className="text-xs font-semibold text-neutral-600">Lugar de atención</dt>
                        <dd className="break-words font-semibold">{appointment.venue.name}</dd>
                        {appointment.venue.address && <dd className="break-words">{appointment.venue.address}</dd>}
                        {appointment.venue.information && <dd className="break-words">{appointment.venue.information}</dd>}
                    </div>}
                    {(personal || !appointment.group) && <div className="rounded-xl bg-neutral-50 p-3">
                        <dt className="text-xs font-semibold text-neutral-600">Descripción de la cita</dt>
                        <dd className="mt-0.5 break-words whitespace-pre-wrap">{appointment.description || "Sin descripción."}</dd>
                    </div>}
                </dl>
                {personal && (
                    <Link href={`/services/${appointment.serviceId}`} className="mt-3 inline-flex min-h-11 items-center rounded-control border border-line px-3 py-2 text-sm font-semibold text-brand-800 hover:bg-brand-50">
                        Ver servicio
                    </Link>
                )}
                {personal && <AppointmentDownload key={appointment.id} event={{
                    id: appointment.id, serviceName: serviceName(appointment), businessName: businessName(appointment),
                    startsAt: appointment.dueDate, endsAt: appointment.endsAt ?? appointment.session?.endsAt ?? null, status: appointment.status
                }} />}
                {!appointment.group && updateStatus && (upcoming || (!personal && appointment.status === "pending")) && <div className="mt-5 flex flex-wrap justify-center gap-2">
                    {!personal && appointment.status === "pending" && <button type="button" disabled={busy} onClick={() => updateStatus(appointment, "confirmed")}
                        className={`${alertButton} bg-brand hover:bg-brand-strong focus-visible:outline-brand-700`}>Confirmar</button>}
                    {!personal && !upcoming && <button type="button" disabled={busy} onClick={() => updateStatus(appointment, "rejected")}
                        className={`${alertButton} bg-neutral-600 hover:bg-neutral-700 focus-visible:outline-neutral-700`}>Rechazar</button>}
                    {!personal && upcoming && <button type="button" disabled={busy} onClick={event => requestReschedule(appointment, event.currentTarget)}
                        className={`${alertButton} bg-neutral-600 hover:bg-neutral-700 focus-visible:outline-neutral-700`}>Reprogramar</button>}
                    {upcoming && <button type="button" disabled={busy} onClick={event => requestCancellation(appointment, event.currentTarget)}
                        className={`${alertButton} bg-danger-700 hover:bg-danger-800 focus-visible:outline-danger-700`}>Cancelar cita</button>}
                </div>}
                </div>
                {moving && <RescheduleAppointment key={moving.id} appointment={moving} saving={saving !== null} onSave={reschedule} onClose={keepReservation} />}
                {cancelling && <section aria-labelledby={cancellationId} aria-busy={saving !== null}
                    className="space-y-3">
                    <AlertIcon look="warning" />
                    <h5 id={cancellationId} className="text-2xl font-bold text-ink">{personal ? "¿Cancelar tu cita?" : "¿Cancelar esta reserva?"}</h5>
                    <p className="break-words text-sm font-semibold text-ink">{personal ? businessName(cancelling) : clientName(cancelling)} · {serviceName(cancelling)} · Reserva #{cancelling.id}</p>
                    <p className="text-sm text-neutral-700">{formatAppointment(cancelling.dueDate)} · Hora de Costa Rica</p>
                    <p className="text-sm text-neutral-700">{personal
                        ? "Tu lugar quedará libre para otra persona y el negocio verá el aviso. Si cambias de idea, tendrás que reservar de nuevo."
                        : appointment.group
                        ? "Se liberará únicamente el cupo de esta persona. La sesión y las demás reservas se conservarán."
                        : "Se liberará el horario de esta cita. Esta acción no se puede deshacer desde el calendario."}</p>
                    {!personal && <div className="text-left">
                        <label htmlFor={`${cancellationId}-reason`} className="block text-sm font-semibold text-ink">Motivo de la cancelación</label>
                        <textarea ref={reasonField} id={`${cancellationId}-reason`} rows={2} maxLength={500} required value={reason} disabled={saving !== null}
                            aria-invalid={reasonError ? true : undefined} aria-describedby={`${cancellationId}-help`}
                            onChange={event => { setReason(event.target.value); setReasonError(""); }} placeholder="Ej. Tuvimos una emergencia"
                            className="mt-1 w-full rounded-control border border-field bg-white p-3 text-sm" />
                        <p id={`${cancellationId}-help`} role={reasonError ? "alert" : undefined} className={`text-xs ${reasonError ? "font-semibold text-danger-800" : "text-neutral-600"}`}>{reasonError || "El cliente verá este motivo en su aviso."}</p>
                    </div>}
                    <div className="flex flex-wrap justify-center gap-2 pt-1">
                        <button ref={keepButton} type="button" disabled={saving !== null} onClick={keepReservation}
                            className={`${alertButton} bg-neutral-600 hover:bg-neutral-700 focus-visible:outline-neutral-700`}>{personal ? "Conservar mi cita" : "Conservar reserva"}</button>
                        <button type="button" disabled={saving !== null} onClick={confirmCancellation}
                            className={`${alertButton} bg-danger-700 hover:bg-danger-800 focus-visible:outline-danger-700`}>{saving !== null ? "Cancelando…" : personal ? "Sí, cancelar mi cita" : "Sí, cancelar reserva"}</button>
                    </div>
                </section>}
                {actionError && <p ref={actionErrorRef} tabIndex={-1} role="alert" className="mt-3 rounded-lg bg-danger-50 p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{actionError}</p>}
            </div>
        </dialog>
    );
}

/** The cancellation is already saved; only say what the person should do about the notice. */
function cancellationEmailNotice(result: StatusUpdate, personal: boolean) {
    if (typeof result === "boolean") return "";
    if (result === "accepted") return " El aviso por correo está en camino para ti y para " + (personal ? "el negocio." : "el cliente.");
    return personal ? " No pudimos enviar el correo, pero el negocio verá el aviso en Virtual Buddy."
        : " No pudimos enviar el correo. Avísale al cliente por otro medio.";
}

export function rescheduleNotice(appointment: Appointment, slot: BookingSlot, result: StatusUpdate) {
    return `La cita de ${clientName(appointment)} pasó a ${formatAppointment(slot.startsAt)} El cliente verá el aviso en Virtual Buddy.${cancellationEmailNotice(result, false)}`;
}

/** Aggregate counts only; participant identities belong exclusively to the owner detail. */
export function SessionCapacity({ appointment }: { appointment: Appointment }) {
    const capacity = groupCapacity(appointment);
    if (!capacity) return null;
    return <section aria-label="Capacidad y ocupación" className="mt-3 rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm text-brand-950">
        <h5 className="font-bold">Capacidad y ocupación</h5>
        <p>{capacity.occupied} {capacity.occupied === 1 ? "plaza ocupada" : "plazas ocupadas"} · {capacity.capacity === null ? "Capacidad histórica no disponible" : `${capacity.capacity} ${capacity.capacity === 1 ? "persona" : "personas"} como máximo`}</p>
        {capacity.remaining !== null && <p>{capacity.remaining} {capacity.remaining === 1 ? "cupo libre" : "cupos libres"}{appointment.group?.blocked && " · No reservables durante el bloqueo"}</p>}
    </section>;
}
