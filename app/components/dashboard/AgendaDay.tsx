"use client";

import TimeGrid from "@/app/components/calendar/TimeGrid";
import AppointmentDownload from "@/app/components/calendar/AppointmentDownload";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import AlertIcon from "@/app/components/ui/AlertIcon";
import WhatsappLink, { ClientWhatsapp } from "@/app/components/ui/WhatsappLink";
import { whatsappDigits } from "@/app/lib/whatsapp";
import Link from "next/link";
import ClientBlock, { BlockedChip, quietButton, useClientBlocks } from "./ClientBlock";
import RescheduleAppointment from "./RescheduleAppointment";
import { trapDialogFocus } from "@/app/components/ui/dialog-keyboard";
import { useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { calendarDate, calendarInstant, calendarTimeZone, formatAppointment } from "@/app/lib/calendar";
import type { BookingSlot } from "@/app/lib/flexible-schedule";
import { agreedPrice, clockTime, timeUntil, groupCapacity, isGroupSession, eventRelatedName, appointmentEnd, appointmentHours, businessName, clientName, dayLength, serviceName, toneFor, type Appointment, type StatusUpdate, type UpdateStatus, type Block } from "./agenda-events";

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

const alertBase = "min-h-12 flex-1 basis-36 rounded-control px-4 py-2 text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50";
const alertButton = `${alertBase} text-white`;
const alertSecondary = `${alertBase} border border-field bg-white text-ink hover:bg-neutral-50 focus-visible:outline-brand-700`;
const contactLink = "inline-flex min-h-8 min-w-0 items-center gap-1.5 text-sm text-brand-800 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-brand-700 [overflow-wrap:anywhere]";
const dayInYear = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: calendarTimeZone });
const dayWithYear = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: calendarTimeZone });

/** The year only helps when it is not the current one. */
function longDate(value: string) {
    const date = new Date(value);
    return (calendarDate(date).slice(0, 4) === calendarDate(new Date()).slice(0, 4) ? dayInYear : dayWithYear).format(date);
}

function DetailRow({ icon, label, children }: { icon: AppIconName; label: string; children: ReactNode }) {
    return <div className="relative min-w-0 py-3 pl-16 max-[360px]:pl-12">
        <dt className="text-sm text-neutral-600"><span className="absolute top-1/2 left-0 flex size-12 max-[360px]:size-10 -translate-y-1/2 items-center justify-center rounded-full bg-brand-50 text-brand-700"><AppIcon name={icon} className="size-7 max-[360px]:size-6" /></span>{label}</dt>
        {children}
    </div>;
}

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
                setNotice((personal ? `Cancelaste tu cita de ${serviceName(cancelling)}.` : `Cancelaste la cita de ${clientName(cancelling)}.`)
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
    const [blockChange, setBlockChange] = useState<{ userId: number; blocked: boolean } | null>(null);
    const nowBlocked = blockChange && blockChange.userId === appointment.userId ? blockChange.blocked : clientBlocked(appointment.userId);
    const blockButton = (row: Appointment, actions?: ReactNode) => {
        // The shared line stays mounted while the list loads, so its buttons keep the focus.
        const initiallyBlocked = clientBlocked(row.userId);
        return businessId !== undefined && (actions !== undefined || initiallyBlocked !== undefined)
            && <ClientBlock key={row.userId} businessId={businessId} userId={row.userId} name={clientName(row)} disabled={busy} initiallyBlocked={initiallyBlocked}
                actions={actions} onChange={blocked => setBlockChange({ userId: row.userId, blocked })} />;
    };
    const { phone, email } = appointment.user ?? {};
    const actions = updateStatus && (upcoming || (!personal && appointment.status === "pending")) && <>
            {!personal && !upcoming && <button type="button" disabled={busy} onClick={() => updateStatus(appointment, "rejected")}
                className={`${quietButton} text-ink hover:bg-neutral-50`}>Rechazar</button>}
            {!personal && upcoming && <button type="button" disabled={busy} onClick={event => requestReschedule(appointment, event.currentTarget)}
                className={`${quietButton} text-brand-800 hover:bg-brand-50`}>Reprogramar</button>}
            {upcoming && <button type="button" disabled={busy} onClick={event => requestCancellation(appointment, event.currentTarget)}
                className={`${quietButton} text-danger-800 hover:bg-danger-50`}>Cancelar cita</button>}
    </>;
    const tone = toneFor(appointment.status);
    const duration = Math.round((+appointmentEnd(appointment) - +new Date(appointment.dueDate)) / 60_000);
    const price = agreedPrice(appointment);
    const until = (appointment.group || ["confirmed", "pending"].includes(appointment.status))
        && timeUntil(new Date(appointment.dueDate), appointmentEnd(appointment), new Date());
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
                    title={cancelling || moving ? "Volver" : "Cerrar"}
                    className="absolute top-3 right-3 z-10 flex size-11 items-center justify-center rounded-lg bg-red-600 text-white shadow-md transition-transform hover:scale-110 hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50"><AppIcon name="close" className="size-6 stroke-[3]" /></button>
                {/* Each step replaces the detail; hiding it keeps the button that gets the focus back. */}
                <div hidden={cancelling !== null || moving !== null}>
                {notice && <div className="mb-3"><AlertIcon small look="success" /></div>}
                <header className="px-11">
                    <h4 id={headingId} tabIndex={-1} className="break-words text-2xl font-bold focus-visible:outline-2 focus-visible:outline-brand-600">{serviceName(appointment)}</h4>
                    {(appointment.group || isGroupSession(appointment)) && <p className="mt-1 text-sm text-neutral-600">Sesión grupal</p>}
                    {(!appointment.group || appointment.group.blocked) && <p className="mt-1 text-base text-neutral-600">Estado: <span className={`font-semibold ${tone.chip} bg-transparent! bg-none!`}>{appointment.group ? "Horario bloqueado" : tone.label}</span></p>}
                </header>
                {notice && <p role="status" className="mt-3 rounded-lg bg-success-50 p-3 text-base text-success-900">{notice}</p>}
                <dl className="mt-4 divide-y divide-line border-y border-line text-left">
                    <DetailRow icon="calendar" label="Cuándo">
                        <dd className="text-lg leading-snug font-bold text-ink first-letter:uppercase">{longDate(appointment.dueDate)}</dd>
                        <dd className="text-base font-semibold text-brand-800">{appointmentHours(appointment)}</dd>
                        <dd className="text-sm text-neutral-600">{until && <><span className="font-semibold text-ink">{until}</span> · </>}{duration} minutos{!appointment.endsAt && !appointment.session?.endsAt && " aprox."}{personal && " · Hora de Costa Rica"}</dd>
                    </DetailRow>
                    {(personal || !appointment.group) && <DetailRow icon={personal ? "business" : "profile"} label={personal ? "Negocio" : "Cliente"}>
                        {personal ? <dd className="text-lg leading-snug font-bold break-words text-ink">{businessName(appointment)}</dd>
                            : <>
                                <dd className="flex items-start justify-between gap-2">
                                    <span className="flex min-w-0 flex-wrap items-center gap-x-2"><span className="min-w-0 text-lg leading-snug font-bold break-words text-ink">{clientName(appointment)}</span>{nowBlocked && <BlockedChip />}</span>
                                    <ClientWhatsapp phone={phone} name={clientName(appointment)} className="-mt-2.5 -mb-1" />
                                </dd>
                                {(phone || email) && <dd className="flex flex-wrap gap-x-5">
                                    {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={contactLink}><AppIcon name="phone" className="size-4 shrink-0" />{phone}</a>}
                                    {email && <a href={`mailto:${email}`} className={contactLink}><AppIcon name="email" className="size-4 shrink-0" />{email}</a>}
                                </dd>}
                                {phone && whatsappDigits(phone) === undefined && <dd className="text-sm text-neutral-600">Teléfono incompleto para WhatsApp.</dd>}
                            </>}
                        {personal && appointment.service?.catalog?.business.whatsapp && <dd className="mt-1">
                            <p className="mb-2 text-sm text-neutral-600">¿Tienes una consulta o necesitas otro horario? Escríbele al negocio.</p>
                            <WhatsappLink number={appointment.service.catalog.business.whatsapp} business={businessName(appointment)} />
                        </dd>}
                    </DetailRow>}
                    {!appointment.group && (price || !personal) && <DetailRow icon="income" label="Precio">
                        <dd className={price ? "text-lg leading-snug font-bold text-ink" : "text-base text-neutral-600"}>{price || "Sin precio guardado"}</dd>
                    </DetailRow>}
                    {appointment.venue && <DetailRow icon="location" label="Lugar">
                        <dd className="text-base font-semibold break-words text-ink">{appointment.venue.name}</dd>
                        {appointment.venue.address && <dd className="text-sm break-words text-neutral-700">{appointment.venue.address}</dd>}
                        {appointment.venue.information && <dd className="text-sm break-words text-neutral-700">{appointment.venue.information}</dd>}
                    </DetailRow>}
                    {(personal || !appointment.group) && appointment.description && <DetailRow icon="note" label={personal ? "Tu nota" : "Nota del cliente"}>
                        <dd className="text-base break-words whitespace-pre-wrap text-ink">{appointment.description}</dd>
                    </DetailRow>}
                </dl>
                {capacity && <SessionCapacity appointment={appointment} />}
                {!personal && appointment.group && <section aria-label="Participantes" className="mt-3 rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm text-brand-950">
                    <h5 className="mt-3 font-bold">Participantes</h5>
                    {!appointment.group.participants.length && <p className="mt-1">Todavía no hay reservas para esta sesión.</p>}
                    <ul className="mt-2 space-y-2 text-left">
                        {appointment.group.participants.map(row => <li key={row.id} className="rounded-lg bg-white p-3">
                            <p className="break-words font-semibold">{clientName(row)}</p>
                            <p className="text-xs">{toneFor(row.status).label} · Reserva #{row.id}{agreedPrice(row) && ` · ${agreedPrice(row)}`}</p>
                            {row.user?.email && <p className="break-all text-xs">{row.user.email}</p>}
                            {row.user?.phone && <p className="break-words text-xs">{row.user.phone}</p>}
                            <ClientWhatsapp phone={row.user?.phone} name={clientName(row)} className="mt-2" />
                            {row.description && <p className="mt-1 break-words whitespace-pre-wrap text-xs">{row.description}</p>}
                            {updateStatus && ["confirmed", "pending"].includes(row.status) && new Date(row.dueDate) > new Date() && <div className="mt-2 flex flex-wrap gap-2">
                                <button type="button" disabled={busy} onClick={event => requestCancellation(row, event.currentTarget)} className="min-h-11 max-w-full break-words rounded-lg border border-danger-200 px-3 text-xs font-semibold text-danger-800 focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50">{saving === row.id ? "Guardando…" : `Cancelar cita de ${clientName(row)}`}</button>
                                <button type="button" disabled={busy} onClick={event => requestReschedule(row, event.currentTarget)} className="min-h-11 max-w-full break-words rounded-lg border border-line bg-white px-3 text-xs font-semibold text-brand-800 focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50">Reprogramar a {clientName(row)}</button>
                            </div>}
                            {blockButton(row)}
                        </li>)}
                    </ul>
                </section>}
                {personal && (
                    <Link href={`/services/${appointment.serviceId}`} className="mt-3 inline-flex min-h-11 items-center rounded-control border border-line px-3 py-2 text-sm font-semibold text-brand-800 hover:bg-brand-50">
                        Ver servicio
                    </Link>
                )}
                {personal && <AppointmentDownload key={appointment.id} event={{
                    id: appointment.id, serviceName: serviceName(appointment), businessName: businessName(appointment),
                    startsAt: appointment.dueDate, endsAt: appointment.endsAt ?? appointment.session?.endsAt ?? null, status: appointment.status
                }} />}
                {!appointment.group && (!personal && blockButton(appointment, actions ?? null) || actions && <div className="mt-4 flex justify-center gap-1.5 sm:gap-2">{actions}</div>)}
                <p className="mt-4 text-xs text-neutral-600">{appointment.group ? `Turno #${appointment.group.slotId}` : `Reserva #${appointment.id}`}</p>
                </div>
                {moving && <RescheduleAppointment key={moving.id} appointment={moving} saving={saving !== null} onSave={reschedule} onClose={keepReservation} />}
                {cancelling && <section aria-labelledby={cancellationId} aria-busy={saving !== null}
                    className="space-y-3">
                    <AlertIcon look="warning" />
                    <h5 id={cancellationId} className="text-2xl font-bold text-ink">{personal ? "¿Cancelar tu cita?" : "¿Cancelar esta cita?"}</h5>
                    <div className="rounded-xl bg-neutral-50 p-3">
                        <p className="text-lg font-bold break-words text-ink">{personal ? businessName(cancelling) : clientName(cancelling)}</p>
                        <p className="text-base break-words text-neutral-700">{serviceName(cancelling)}</p>
                        <p className="text-base text-neutral-700"><span className="inline-block first-letter:uppercase">{longDate(cancelling.dueDate)}</span>, {clockTime.format(new Date(cancelling.dueDate))}</p>
                    </div>
                    <p className="text-base text-neutral-700">{personal
                        ? "Tu lugar quedará libre y avisaremos al negocio. Si cambias de idea, tendrás que reservar de nuevo."
                        : appointment.group
                        ? "Se liberará únicamente el cupo de esta persona. Las demás reservas siguen igual."
                        : "La hora quedará libre y no podrás deshacerlo."}</p>
                    {!personal && <div className="text-left">
                        <label htmlFor={`${cancellationId}-reason`} className="block text-base font-semibold text-ink">Motivo de la cancelación</label>
                        <textarea ref={reasonField} id={`${cancellationId}-reason`} rows={2} maxLength={500} required value={reason} disabled={saving !== null}
                            aria-invalid={reasonError ? true : undefined} aria-describedby={`${cancellationId}-help`}
                            onChange={event => { setReason(event.target.value); setReasonError(""); }} placeholder="Ej. Tuvimos una emergencia"
                            className="mt-1 w-full rounded-control border border-field bg-white p-3 text-base" />
                        <p id={`${cancellationId}-help`} role={reasonError ? "alert" : undefined} className={`mt-1 text-sm ${reasonError ? "font-semibold text-danger-800" : "text-neutral-600"}`}>{reasonError || "El cliente verá este motivo en su aviso."}</p>
                    </div>}
                    <div className="flex flex-wrap gap-3 pt-1">
                        <button ref={keepButton} type="button" disabled={saving !== null} onClick={keepReservation}
                            className={alertSecondary}>{personal ? "Conservar mi cita" : "Conservar cita"}</button>
                        <button type="button" disabled={saving !== null} onClick={confirmCancellation}
                            className={`${alertButton} bg-danger-700 hover:bg-danger-800 focus-visible:outline-danger-700`}>{saving !== null ? "Cancelando…" : personal ? "Sí, cancelar mi cita" : "Sí, cancelar cita"}</button>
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
