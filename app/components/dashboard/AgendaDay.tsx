"use client";

import TimeGrid from "@/app/components/calendar/TimeGrid";
import type { CreateAt } from "@/app/components/calendar/CreateLayer";
import AppointmentDownload from "@/app/components/calendar/AppointmentDownload";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import AlertIcon from "@/app/components/ui/AlertIcon";
import RowCircle from "@/app/components/ui/RowCircle";
import { ClientPhone } from "@/app/components/ui/WhatsappLink";
import { formatWhatsapp, whatsappDigits } from "@/app/lib/whatsapp";
import Link from "next/link";
import { bookingSources, sourceOf } from "@/app/lib/appointment-client";
import { ClientKind, sourceIcons } from "./BookingOrigin";
import ClientBlock, { BlockedChip, quietButton, useClientBlocks } from "./ClientBlock";
import RescheduleAppointment from "./RescheduleAppointment";
import { alertButton, alertSecondary } from "./panel-styles";
import { trapDialogFocus } from "@/app/components/ui/dialog-keyboard";
import { useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { calendarDate, calendarInstant, calendarTimeZone, formatAppointment } from "@/app/lib/calendar";
import type { BookingSlot, Hours } from "@/app/lib/flexible-schedule";
import { spokenHours } from "./schedule-block-form";
import { agreedPrice, clockTime, timeUntil, groupCapacity, isGroupSession, appointmentEnd, appointmentHours, businessName, clientName, dayLength, serviceName, eventTone, noNotices, toneFor, type Appointment, type StatusUpdate, type UpdateStatus, type Block } from "./agenda-events";

interface Props {
    day: string;
    title: string;
    appointments: Appointment[];
    blocks: Block[];
    hours?: Hours[];
    loading: boolean;
    loadError: string;
    actionError: { id: number; message: string } | null;
    saving: number | null;
    personal: boolean;
    filtered?: boolean;
    updateStatus?: UpdateStatus;
    calendar: ReactNode;
    onCreate?: CreateAt;
    /** Abre el detalle de esta cita cuando ya está en pantalla. */ openId?: number;
}

export default function AgendaDay({ day, title, appointments, blocks, hours = [], loading, loadError, actionError, saving, personal, filtered, updateStatus, calendar, onCreate, openId }: Props) {
    const [detail, setDetail] = useState<{ id: number; anchor: DOMRect; trigger: HTMLElement } | null>(null);
    const opened = useRef<number | null>(null);
    const openEvent = openId && appointments.find(row => row.id === openId || row.group?.participants.some(person => person.id === openId))?.id;
    useEffect(() => {
        if (!openEvent || opened.current === openEvent) return;
        const button = document.querySelector<HTMLElement>(`[data-appointment="${openEvent}"] button`);
        opened.current = openEvent;
        button?.scrollIntoView?.({ block: "center" });
        button?.click();
    }, [openEvent]);
    const activeAppointment = appointments.find(appointment => appointment.id === detail?.id);
    const midnight = +calendarInstant(day, "00:00");
    const wholeDay = blocks.some(block => +new Date(block.startsAt) <= midnight && +new Date(block.endsAt) >= midnight + dayLength);

    function showDetail(appointment: Appointment, anchor: HTMLElement, trigger = anchor) {
        setDetail({ id: appointment.id, anchor: anchor.getBoundingClientRect(), trigger });
    }

    return (
        <div className={`grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_15rem] ${personal ? "" : "xl:grid-cols-[minmax(0,1fr)_17.5rem] xl:gap-6"}`}>
            <section aria-label="Horario del día" className="relative min-w-0 self-start overflow-hidden rounded-xl border border-line bg-white">
                <h3 className="sr-only">{title}</h3>
                {wholeDay && <p className="border-b border-neutral-200 bg-neutral-100 px-4 py-2 text-xs font-semibold text-neutral-800">Bloqueado todo el día</p>}
                {loading && <p role="status" className="px-4 py-3 text-sm text-muted">Cargando agenda…</p>}
                {!loading && !loadError && !wholeDay && !appointments.length && <p className="border-b border-line px-4 py-3 text-sm text-muted">{filtered ? "No hay citas que coincidan con los filtros para este día." : "No hay citas para este día."}{hours.length > 0 && ` Atiendes ${hours.map(hour => spokenHours(hour.start, hour.end)).join(" y ")}.`}</p>}
                <TimeGrid day={day} appointments={appointments} blocks={blocks} hours={hours} personal={personal} showDetail={showDetail} onCreate={onCreate} />
            </section>

            {/* On a phone the date at the top already opens the month. */}
            <aside aria-label="Calendario del mes" className="hidden min-w-0 lg:block">
                {calendar}
            </aside>

            {activeAppointment && detail && <AppointmentDetail appointment={activeAppointment} anchor={detail.anchor} trigger={detail.trigger}
                close={() => setDetail(null)} actionError={actionError && (actionError.id === activeAppointment.id || activeAppointment.group?.participants.some(row => row.id === actionError.id)) ? actionError.message : ""} saving={saving} personal={personal} updateStatus={updateStatus} />}
        </div>
    );
}

/** One text line tall, so every row matches; the invisible area keeps it easy to tap. */
const contactLink = "relative after:absolute after:inset-x-0 after:-inset-y-2.5 inline-flex min-h-6 min-w-0 items-center gap-1.5 text-sm text-brand-800 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-800 focus-visible:outline-2 focus-visible:outline-brand-700 [overflow-wrap:anywhere]";
const dayInYear = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: calendarTimeZone });
const dayWithYear = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: calendarTimeZone });

/** The year only helps when it is not the current one. */
function longDate(value: string) {
    const date = new Date(value);
    return (calendarDate(date).slice(0, 4) === calendarDate(new Date()).slice(0, 4) ? dayInYear : dayWithYear).format(date);
}

/** Every row has the same shape: circle, the fact in bold and one quiet line below (its label when there is nothing else to say). */
function DetailRow({ icon, name, label, title, children }: { icon: AppIconName; name?: string; label: string; title: ReactNode; children?: ReactNode }) {
    return <div className="flex items-center gap-3">
        <dt><RowCircle icon={icon} name={name} /><span className="sr-only">{label}</span></dt>
        <dd className="min-w-0 flex-1 text-sm text-neutral-700">
            <div className="flex flex-wrap items-center gap-x-2 text-lg leading-snug font-bold break-words text-ink tabular-nums max-[360px]:text-base">{title}</div>
            {children || <span aria-hidden="true">{label}</span>}
        </dd>
    </div>;
}

const sourceText = (row: Appointment) => { const source = sourceOf(row); return source && bookingSources[source]; };
/** Por dónde llegó y quién la creó. Las citas antiguas no lo guardaban: entonces no se muestra nada. */
function BookingOrigin({ row }: { row: Appointment }) {
    const source = sourceOf(row), byOwner = row.origin === "OWNER_MANUAL";
    if (!source && !byOwner) return null;
    const author = row.createdBy ? `${row.createdBy.name} ${row.createdBy.last_name}`.trim() : "tu negocio";
    return <DetailRow icon={source ? sourceIcons[source] : "edit"} label="Origen" title={source ? bookingSources[source] : "Sin origen indicado"}>{byOwner ? `Agendada por ${author}` : "Reservada por el cliente"}</DetailRow>;
}

/** One way to reach the client: the phone when WhatsApp can open it, otherwise the email. */
function Contact({ row }: { row: Appointment }) {
    const { phone, email } = row.user ?? row.externalClient ?? {};
    if (phone && (whatsappDigits(phone) || !email)) return <ClientPhone phone={phone} name={clientName(row)} className={contactLink} />;
    return email ? <a href={`mailto:${email}`} className={contactLink}><AppIcon name="email" className="size-4 shrink-0" />{email}</a> : null;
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
        if (!personal && !text && !cancelling.externalClientId) {
            setReasonError("Escribe el motivo para que el cliente sepa qué pasó.");
            reasonField.current?.focus();
            return;
        }
        submitting.current = true;
        try {
            const success = personal ? await updateStatus(cancelling, "cancelled") : await updateStatus(cancelling, "cancelled", text ? { reason: text } : {});
            if (success) {
                setNotice((personal ? `Cancelaste tu cita de ${serviceName(cancelling)}.` : `Cancelaste la cita de ${clientName(cancelling)}.`)
                    + (cancelling.externalClientId ? ` ${noNotices}` : cancellationEmailNotice(success, personal)));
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
    const nowBlocked = blockChange && blockChange.userId === appointment.userId ? blockChange.blocked : appointment.userId !== null && clientBlocked(appointment.userId);
    const blockButton = (row: Appointment, actions?: ReactNode) => {
        // The shared line stays mounted while the list loads, so its buttons keep the focus.
        const { userId } = row;
        // Un cliente externo no reserva por su cuenta: no hay nada que bloquear.
        if (userId === null) return actions && <div className="mt-5 flex border-t border-line pt-2">{actions}</div>;
        const initiallyBlocked = clientBlocked(userId);
        return businessId !== undefined && (actions !== undefined || initiallyBlocked !== undefined)
            && <ClientBlock key={userId} businessId={businessId} userId={userId} name={clientName(row)} disabled={busy} initiallyBlocked={initiallyBlocked}
                actions={actions} onChange={blocked => setBlockChange({ userId, blocked })} />;
    };
    const actions = (personal || updateStatus && (upcoming || appointment.status === "pending")) && <>
            {personal && <Link href={`/services/${appointment.serviceId}`} className={`${quietButton} inline-flex items-center justify-center text-brand-800 hover:bg-brand-50`}>Ver servicio</Link>}
            {updateStatus && !personal && !upcoming && <button type="button" disabled={busy} onClick={() => updateStatus(appointment, "rejected")}
                className={`${quietButton} text-ink hover:bg-neutral-50`}>Rechazar</button>}
            {updateStatus && !personal && upcoming && <button type="button" disabled={busy} onClick={event => requestReschedule(appointment, event.currentTarget)}
                className={`${quietButton} text-brand-800 hover:bg-brand-50`}>Reprogramar</button>}
            {updateStatus && upcoming && <button type="button" disabled={busy} onClick={event => requestCancellation(appointment, event.currentTarget)}
                className={`${quietButton} text-danger-800 hover:bg-danger-50`}>Cancelar cita</button>}
    </>;
    const tone = eventTone(appointment);
    const duration = Math.round((+appointmentEnd(appointment) - +new Date(appointment.dueDate)) / 60_000);
    const price = agreedPrice(appointment);
    const until = (appointment.group || ["confirmed", "pending"].includes(appointment.status))
        && timeUntil(new Date(appointment.dueDate), appointmentEnd(appointment), new Date());
    const capacity = groupCapacity(appointment);
    // The range already says how long it lasts; the zone only matters to someone looking from another one.
    const timeNotes = [until, !appointment.endsAt && !appointment.session?.endsAt && `${duration} minutos aprox.`,
        personal && Intl.DateTimeFormat().resolvedOptions().timeZone !== calendarTimeZone && "Hora de Costa Rica"].filter(Boolean).join(" · ");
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
            className="detail-in fixed inset-0 m-auto h-fit max-h-[calc(100dvh-24px)] w-[calc(100%-24px)] max-w-[30rem] overflow-y-auto rounded-card border-0 bg-white p-0 text-center text-ink shadow-dialog backdrop:bg-brand-900/60 sm:max-h-[calc(100dvh-48px)]">
            <div className="relative p-5 sm:p-7">
                <button ref={closeButton} type="button" disabled={saving !== null} onClick={dismiss} aria-label={cancelling || moving ? "Volver al detalle" : "Cerrar detalle"}
                    title={cancelling || moving ? "Volver" : "Cerrar"}
                    className="absolute top-5 right-5 z-10 sm:top-7 sm:right-7 flex size-9 after:absolute after:-inset-1 items-center justify-center rounded-lg bg-red-600 text-white shadow-sm transition-transform hover:scale-110 hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50"><AppIcon name="close" className="size-5 stroke-[3]" /></button>
                {/* Each step replaces the detail; hiding it keeps the button that gets the focus back. */}
                <div hidden={cancelling !== null || moving !== null}>
                {notice && <div className="mb-3"><AlertIcon small look="success" /></div>}
                <header className="px-11">
                    <h4 id={headingId} tabIndex={-1} className="break-words text-2xl font-bold focus-visible:outline-2 focus-visible:outline-brand-600">{serviceName(appointment)}</h4>
                    {(appointment.group || isGroupSession(appointment)) && <p className="mt-1 text-sm text-neutral-600">Sesión grupal</p>}
                    {(!appointment.group || appointment.group.blocked) && <p className={`mt-2 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${tone.chip}`}>Estado: {appointment.group ? "horario bloqueado" : tone.label}</p>}
                </header>
                {notice && <p role="status" className="mt-3 rounded-lg bg-success-50 p-3 text-base text-success-900">{notice}</p>}
                <dl className="mt-6 space-y-5 text-left">
                    <DetailRow icon="calendar" label="Cuándo" title={appointmentHours(appointment)}>
                        <div className="flex flex-wrap gap-x-2"><span className="inline-block first-letter:uppercase">{longDate(appointment.dueDate)}</span>{timeNotes && <span className="font-semibold text-brand-800">{timeNotes}</span>}</div>
                    </DetailRow>
                    {personal ? <DetailRow icon="business" name={appointment.service?.catalog && businessName(appointment)} label="Negocio" title={businessName(appointment)}>
                        {appointment.service?.catalog?.business.whatsapp && <ClientPhone phone={formatWhatsapp(appointment.service.catalog.business.whatsapp)} name={businessName(appointment)} className={contactLink} />}
                    </DetailRow> : !appointment.group && <DetailRow icon="profile" name={appointment.user || appointment.externalClient ? clientName(appointment) : undefined} label="Cliente"
                        title={<><span className="min-w-0 break-words">{clientName(appointment)}</span>{nowBlocked && <BlockedChip />}</>}>
                        {appointment.origin && <span className="block"><ClientKind external={!!appointment.externalClientId} /></span>}
                        <Contact row={appointment} />
                    </DetailRow>}
                    {!appointment.group && (price || !personal) && <DetailRow icon="income" label="Precio" title={price || "Sin precio guardado"} />}
                    {appointment.venue && <DetailRow icon="location" label="Lugar" title={appointment.venue.name}>
                        {personal && (appointment.venue.address || appointment.venue.information) && <>
                            {appointment.venue.address && <p className="break-words">{appointment.venue.address}</p>}
                            {appointment.venue.information && <p className="break-words">{appointment.venue.information}</p>}
                        </>}
                    </DetailRow>}
                    {(personal || !appointment.group) && appointment.description && <DetailRow icon="note" label={personal ? "Tu nota" : "Nota del cliente"} title={personal ? "Tu nota" : "Nota"}>
                        <p className="break-words whitespace-pre-wrap">{appointment.description}</p>
                    </DetailRow>}
                    {!personal && !appointment.group && <BookingOrigin row={appointment} />}
                    {!personal && !appointment.group && appointment.internalNote && <DetailRow icon="lock" label="Nota interna" title="Nota interna">
                        <p className="break-words whitespace-pre-wrap">{appointment.internalNote}</p><p className="text-xs text-muted">Solo la ve tu negocio.</p>
                    </DetailRow>}
                </dl>
                {capacity && <SessionCapacity appointment={appointment} />}
                {!personal && appointment.group && <section aria-label="Participantes" className="mt-3 rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm text-brand-950">
                    <h5 className="mt-3 font-bold">Participantes</h5>
                    {!appointment.group.participants.length && <p className="mt-1">Todavía no hay reservas para esta sesión.</p>}
                    <ul className="mt-2 space-y-2 text-left">
                        {appointment.group.participants.map(row => <li key={row.id} className="rounded-lg bg-white p-3">
                            <p className="break-words font-semibold">{clientName(row)}</p>
                            <p className="text-xs">{toneFor(row.status).label}{agreedPrice(row) && ` · ${agreedPrice(row)}`}</p>
                            <Contact row={row} />
                            {row.origin && <p className="text-xs text-muted">{[row.externalClientId ? "Cliente externo" : "Usuario de Virtual Buddy", sourceText(row)].filter(Boolean).join(" · ")}</p>}
                            {row.internalNote && <p className="mt-1 text-xs break-words whitespace-pre-wrap"><span className="font-semibold">Nota interna:</span> {row.internalNote}</p>}
                            {row.description && <p className="mt-1 break-words whitespace-pre-wrap text-xs">{row.description}</p>}
                            {updateStatus && ["confirmed", "pending"].includes(row.status) && new Date(row.dueDate) > new Date() && <div className="mt-2 flex flex-wrap gap-2">
                                <button type="button" disabled={busy} onClick={event => requestCancellation(row, event.currentTarget)} className="min-h-11 max-w-full break-words rounded-lg border border-danger-200 px-3 text-xs font-semibold text-danger-800 focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50">{saving === row.id ? "Guardando…" : `Cancelar cita de ${clientName(row)}`}</button>
                                <button type="button" disabled={busy} onClick={event => requestReschedule(row, event.currentTarget)} className="min-h-11 max-w-full break-words rounded-lg border border-line bg-white px-3 text-xs font-semibold text-brand-800 focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50">Reprogramar a {clientName(row)}</button>
                            </div>}
                            {blockButton(row)}
                        </li>)}
                    </ul>
                </section>}
                {personal && upcoming && <AppointmentDownload compact key={appointment.id} event={{
                    id: appointment.id, serviceName: serviceName(appointment), businessName: businessName(appointment),
                    startsAt: appointment.dueDate, endsAt: appointment.endsAt ?? appointment.session?.endsAt ?? null, status: appointment.status
                }} />}
                {!appointment.group && (!personal && blockButton(appointment, actions ?? null) || actions && <div className="mt-5 flex border-t border-line pt-2">{actions}</div>)}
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
                        <label htmlFor={`${cancellationId}-reason`} className="block text-base font-semibold text-ink">Motivo de la cancelación{cancelling.externalClientId && " (opcional)"}</label>
                        <textarea ref={reasonField} id={`${cancellationId}-reason`} rows={2} maxLength={500} required={!cancelling.externalClientId} value={reason} disabled={saving !== null}
                            aria-invalid={reasonError ? true : undefined} aria-describedby={`${cancellationId}-help`}
                            onChange={event => { setReason(event.target.value); setReasonError(""); }} placeholder="Ej. Tuvimos una emergencia"
                            className="mt-1 w-full rounded-control border border-field bg-white p-3 text-base" />
                        <p id={`${cancellationId}-help`} role={reasonError ? "alert" : undefined} className={`mt-1 text-sm ${reasonError ? "font-semibold text-danger-800" : "text-neutral-600"}`}>{reasonError || (cancelling.externalClientId ? noNotices : "El cliente verá este motivo en su aviso.")}</p>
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
    if (appointment.externalClientId) return `La cita de ${clientName(appointment)} pasó a ${formatAppointment(slot.startsAt)} ${noNotices}`;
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
