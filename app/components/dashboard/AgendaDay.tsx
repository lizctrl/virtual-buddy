"use client";

import TimeGrid from "@/app/components/calendar/TimeGrid";
import type { CreateAt } from "@/app/components/calendar/CreateLayer";
import AppointmentDownload from "@/app/components/calendar/AppointmentDownload";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import { confirmAction, runRequest, showSuccess } from "@/app/components/ui/alerts";
import RowCircle from "@/app/components/ui/RowCircle";
import { ClientPhone } from "@/app/components/ui/WhatsappLink";
import { formatWhatsapp, whatsappDigits } from "@/app/lib/whatsapp";
import Link from "next/link";
import { bookingSources, sourceOf } from "@/app/lib/appointment-client";
import { ClientKind, sourceIcons } from "./BookingOrigin";
import ClientBlock, { BlockedChip, quietButton, useClientBlocks } from "./ClientBlock";
import RescheduleAppointment from "./RescheduleAppointment";
import { trapDialogFocus } from "@/app/components/ui/dialog-keyboard";
import { useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { calendarDate, calendarInstant, calendarTimeZone, formatAppointment } from "@/app/lib/calendar";
import type { BookingEmailOutcome } from "@/app/lib/booking-email";
import type { BookingSlot, Hours } from "@/app/lib/flexible-schedule";
import { spokenHours } from "./schedule-block-form";
import { agreedPrice, clockTime, timeUntil, groupCapacity, isGroupSession, appointmentEnd, appointmentHours, businessName, clientName, dayLength, serviceName, eventTone, noNotices, toneFor, type Appointment, type UpdateStatus, type Block } from "./agenda-events";

interface Props {
    day: string;
    title: string;
    appointments: Appointment[];
    blocks: Block[];
    hours?: Hours[];
    loading: boolean;
    loadError: string;
    saving: number | null;
    personal: boolean;
    filtered?: boolean;
    updateStatus?: UpdateStatus;
    calendar: ReactNode;
    onCreate?: CreateAt;
    /** Abre el detalle de esta cita cuando ya está en pantalla. */ openId?: number;
}

export default function AgendaDay({ day, title, appointments, blocks, hours = [], loading, loadError, saving, personal, filtered, updateStatus, calendar, onCreate, openId }: Props) {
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
            <section aria-label="Horario del día" className="relative min-w-0 self-start overflow-hidden rounded-xl border border-line bg-surface">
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
                close={() => setDetail(null)} saving={saving} personal={personal} updateStatus={updateStatus} />}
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

export function AppointmentDetail({ appointment, anchor, trigger, close, saving, personal, updateStatus }: {
    appointment: Appointment;
    anchor: DOMRect;
    trigger: HTMLElement;
    close: () => void;
    saving: number | null;
    personal: boolean;
    updateStatus: Props["updateStatus"];
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const closeButton = useRef<HTMLButtonElement>(null);
    const headingId = useId();
    const [moving, setMoving] = useState<Appointment | null>(null);
    const movingTrigger = useRef<HTMLButtonElement | null>(null);
    const submitting = useRef(false);

    /** El detalle puede haberse cerrado: una cita que pasa a otro día sale de esta vista. */
    function focusTitle() { dialog.current?.querySelector<HTMLElement>("h4")?.focus(); }
    /** Una sola acción a la vez, desde la pregunta hasta el resultado. */
    async function once(task: () => Promise<void>) {
        if (!updateStatus || submitting.current || saving !== null) return;
        submitting.current = true;
        try { await task(); } finally { submitting.current = false; }
    }
    function keepReservation() {
        if (submitting.current || saving !== null) return;
        setMoving(null);
        requestAnimationFrame(() => {
            if (movingTrigger.current?.isConnected) movingTrigger.current.focus();
            else closeButton.current?.focus();
        });
    }
    const cancelAppointment = (row: Appointment) => once(async () => {
        const external = !!row.externalClientId;
        const when: [string, string] = ["Fecha", `${longDate(row.dueDate)}, ${clockTime.format(new Date(row.dueDate))}`];
        const result = await confirmAction({
            title: personal ? "¿Cancelar tu cita?" : "¿Cancelar esta cita?", danger: true,
            text: personal ? "Tu lugar quedará libre y avisaremos al negocio. Si cambias de idea, tendrás que reservar de nuevo."
                : appointment.group ? "Se liberará únicamente el cupo de esta persona. Las demás reservas siguen igual." : "La hora quedará libre y no podrás deshacerlo.",
            details: [personal ? ["Negocio", businessName(row)] : ["Cliente", clientName(row)], ["Servicio", serviceName(row)], when],
            action: personal ? "Sí, cancelar mi cita" : "Sí, cancelar cita", cancel: personal ? "Conservar mi cita" : "Conservar cita",
            busy: "Cancelando cita…", failed: "No pudimos cancelar la cita",
            ...(!personal && { reason: {
                label: `Motivo de la cancelación${external ? " (opcional)" : ""}`, placeholder: "Ej. Tuvimos una emergencia",
                help: external ? noNotices : "El cliente verá este motivo en su aviso.",
                ...(!external && { required: "Escribe el motivo para que el cliente sepa qué pasó." })
            } }),
            request: reason => personal ? updateStatus!(row, "cancelled") : updateStatus!(row, "cancelled", reason ? { reason } : {})
        });
        if (!result?.ok) return;
        await showSuccess({
            title: "¡Cita cancelada correctamente!",
            text: (personal ? `Cancelaste tu cita de ${serviceName(row)}.` : `Cancelaste la cita de ${clientName(row)}.`) + (external ? ` ${noNotices}` : emailNotice(result.data.email, personal))
        });
        focusTitle();
    });
    const rejectAppointment = () => once(async () => {
        const result = await confirmAction({
            title: "¿Rechazar esta reserva?", danger: true, text: "La solicitud se cerrará sin confirmar la cita.",
            details: [["Cliente", clientName(appointment)], ["Servicio", serviceName(appointment)], ["Fecha", `${longDate(appointment.dueDate)}, ${clockTime.format(new Date(appointment.dueDate))}`]],
            action: "Sí, rechazar", busy: "Rechazando reserva…", failed: "No pudimos rechazar la reserva", request: () => updateStatus!(appointment, "rejected")
        });
        if (!result?.ok) return;
        await showSuccess({ title: "¡Reserva rechazada correctamente!", text: `Rechazaste la solicitud de ${clientName(appointment)}.` });
        focusTitle();
    });
    const reschedule = (slot: BookingSlot, reason: string) => once(async () => {
        const row = moving!;
        const result = await runRequest({ busy: "Reprogramando cita…", failed: "No pudimos reprogramar la cita", request: () => updateStatus!(row, row.status, { slot, reason }) });
        if (!result.ok) return;
        setMoving(null);
        await showSuccess({
            title: "¡Cita reprogramada correctamente!",
            text: row.externalClientId ? noNotices : `El cliente verá el aviso en Virtual Buddy.${emailNotice(result.data.email, false)}`,
            details: [["Cliente", clientName(row)], ["Servicio", serviceName(row)], ["Antes", formatAppointment(row.dueDate)], ["Ahora", formatAppointment(slot.startsAt)]]
        });
        focusTitle();
    });
    function requestReschedule(row: Appointment, trigger: HTMLButtonElement) {
        movingTrigger.current = trigger;
        setMoving(row);
    }
    function dismiss() {
        if (submitting.current || saving !== null) return;
        if (moving) keepReservation();
        else close();
    }
    const busy = saving !== null || moving !== null;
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
            {updateStatus && !personal && !upcoming && <button type="button" disabled={busy} onClick={() => void rejectAppointment()}
                className={`${quietButton} text-ink hover:bg-neutral-50`}>Rechazar</button>}
            {updateStatus && !personal && upcoming && <button type="button" disabled={busy} onClick={event => requestReschedule(appointment, event.currentTarget)}
                className={`${quietButton} text-brand-800 hover:bg-brand-50`}>Reprogramar</button>}
            {updateStatus && upcoming && <button type="button" disabled={busy} onClick={() => void cancelAppointment(appointment)}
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
            className="detail-in fixed inset-0 m-auto h-fit max-h-[calc(100dvh-24px)] w-[calc(100%-24px)] max-w-[30rem] overflow-y-auto rounded-card border-0 bg-raised p-0 text-center text-ink shadow-dialog backdrop:bg-overlay/60 sm:max-h-[calc(100dvh-48px)]">
            <div className="relative p-5 sm:p-7">
                <button ref={closeButton} type="button" disabled={saving !== null} onClick={dismiss} aria-label={moving ? "Volver al detalle" : "Cerrar detalle"}
                    title={moving ? "Volver" : "Cerrar"}
                    className="absolute top-5 right-5 z-10 sm:top-7 sm:right-7 flex size-9 after:absolute after:-inset-1 items-center justify-center rounded-lg bg-red-600 text-white shadow-sm transition-transform hover:scale-110 hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50"><AppIcon name="close" className="size-5 stroke-[3]" /></button>
                {/* Each step replaces the detail; hiding it keeps the button that gets the focus back. */}
                <div hidden={moving !== null}>
                <header className="px-11">
                    <h4 id={headingId} tabIndex={-1} className="break-words text-2xl font-bold focus-visible:outline-2 focus-visible:outline-brand-600">{serviceName(appointment)}</h4>
                    {(appointment.group || isGroupSession(appointment)) && <p className="mt-1 text-sm text-neutral-600">Sesión grupal</p>}
                    {(!appointment.group || appointment.group.blocked) && <p className={`mt-2 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${tone.chip}`}>Estado: {appointment.group ? "horario bloqueado" : tone.label}</p>}
                </header>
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
                        {appointment.group.participants.map(row => <li key={row.id} className="rounded-lg bg-surface p-3">
                            <p className="break-words font-semibold">{clientName(row)}</p>
                            <p className="text-xs">{toneFor(row.status).label}{agreedPrice(row) && ` · ${agreedPrice(row)}`}</p>
                            <Contact row={row} />
                            {row.origin && <p className="text-xs text-muted">{[row.externalClientId ? "Cliente externo" : "Usuario de Virtual Buddy", sourceText(row)].filter(Boolean).join(" · ")}</p>}
                            {row.internalNote && <p className="mt-1 text-xs break-words whitespace-pre-wrap"><span className="font-semibold">Nota interna:</span> {row.internalNote}</p>}
                            {row.description && <p className="mt-1 break-words whitespace-pre-wrap text-xs">{row.description}</p>}
                            {updateStatus && ["confirmed", "pending"].includes(row.status) && new Date(row.dueDate) > new Date() && <div className="mt-2 flex flex-wrap gap-2">
                                <button type="button" disabled={busy} onClick={() => void cancelAppointment(row)} className="min-h-11 max-w-full break-words rounded-lg border border-danger-200 px-3 text-xs font-semibold text-danger-800 focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50">{saving === row.id ? "Guardando…" : `Cancelar cita de ${clientName(row)}`}</button>
                                <button type="button" disabled={busy} onClick={event => requestReschedule(row, event.currentTarget)} className="min-h-11 max-w-full break-words rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-brand-800 focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50">Reprogramar a {clientName(row)}</button>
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
                {moving && <RescheduleAppointment key={moving.id} appointment={moving} saving={saving !== null} onSave={(slot, reason) => void reschedule(slot, reason)} onClose={keepReservation} />}
            </div>
        </dialog>
    );
}

/** The change is already saved; only say what the person should do about the email. Undefined: none was tried. */
function emailNotice(outcome: BookingEmailOutcome | undefined, personal: boolean) {
    if (!outcome) return "";
    if (outcome === "accepted") return " El aviso por correo está en camino para ti y para " + (personal ? "el negocio." : "el cliente.");
    return personal ? " No pudimos enviar el correo, pero el negocio verá el aviso en Virtual Buddy."
        : " No pudimos enviar el correo. Avísale al cliente por otro medio.";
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
