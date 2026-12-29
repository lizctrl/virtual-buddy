"use client";

import { ChevronDown, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import DatePicker from "@/app/components/calendar/DatePicker";
import { BusinessMark } from "@/app/components/directory/BusinessIdentity";
import AppIcon from "@/app/components/ui/AppIcon";
import { trapDialogFocus } from "@/app/components/ui/dialog-keyboard";
import DiscardDraftDialog from "@/app/components/ui/DiscardDraftDialog";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import Select from "@/app/components/ui/Select";
import Switch from "@/app/components/ui/Switch";
import { apiGet, apiPost } from "@/app/lib/api/client";
import { bookingSources, maxInternalNote, type BookingSource } from "@/app/lib/appointment-client";
import { coverHex } from "@/app/lib/business-cover";
import { logoUrl } from "@/app/lib/business-image";
import { calendarDate, calendarTimeZone } from "@/app/lib/calendar";
import type { BookingSlot } from "@/app/lib/flexible-schedule";
import type { OwnedBusiness } from "@/app/lib/owned-businesses";
import { displayMoney } from "@/app/lib/service-pricing";
import { clockTime } from "../agenda-events";
import { sourceIcons } from "../BookingOrigin";
import { loadCatalogs, type Service } from "../business-catalogs";
import { loadPeople, type BusinessPeople } from "../business-clients";
import { failedNotice } from "../PanelSection";
import { panelPrimary, panelSecondary } from "../panel-styles";
import SlotChoices from "../SlotChoices";
import ClientStep from "./ClientStep";
import { appointmentBody, findProblem, sameSlot, slotFor, type AppointmentDraft, type AppointmentStart, type CreatedAppointment, type Problem } from "./new-appointment";

const longDay = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: calendarTimeZone });
const heading = "text-base font-semibold text-ink";
const money = ({ priceAmount, currency }: Service) => priceAmount != null && currency ? Number(priceAmount) === 0 ? "Gratis" : displayMoney(priceAmount, currency) : "Sin precio configurado";

/** Un solo panel para agendar desde Agenda, Reservas, Clientes e Inicio. Montar con una clave nueva cada vez que se abre. */
export default function NewAppointmentDrawer({ business, start, onClose, onCreated, onView }: {
    business: OwnedBusiness; start: AppointmentStart; onClose: () => void; /** La cita ya está guardada. */ onCreated: () => void; onView: (day: string, id: number) => void;
}) {
    const id = useId();
    const title = useRef<HTMLHeadingElement>(null);
    const panel = useRef<HTMLElement>(null);
    const alert = useRef<HTMLParagraphElement>(null);
    const opener = useRef<HTMLElement | null>(null);
    const submitting = useRef(false);
    /** Se perdió una respuesta: la cita pudo quedar guardada. */
    const uncertain = useRef(false);
    const [draft, setDraft] = useState<AppointmentDraft>({ type: start.client?.type ?? "account", client: start.client ?? null, name: "", phone: "", email: "", slot: null, source: "", note: "", notify: true });
    const [people, setPeople] = useState<BusinessPeople | null>(null);
    const [services, setServices] = useState<Service[] | null>(null);
    const [serviceId, setServiceId] = useState<number | null>(null);
    const [loadError, setLoadError] = useState("");
    const [attempt, setAttempt] = useState(0);
    const [slotAttempt, setSlotAttempt] = useState(0);
    const [slots, setSlots] = useState<{ key: string; list?: BookingSlot[]; error?: string } | null>(null);
    const [day, setDay] = useState(start.day ?? "");
    const [choosingDay, setChoosingDay] = useState(false);
    const [notice, setNotice] = useState("");
    const [problem, setProblem] = useState<Problem | null>(null);
    const [error, setError] = useState<{ message: string } | null>(null);
    const [busy, setBusy] = useState(false);
    const [discarding, setDiscarding] = useState(false);

    useEffect(() => {
        opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        title.current?.focus();
        return () => { const target = opener.current; requestAnimationFrame(() => { if (target?.isConnected && document.activeElement === document.body) target.focus({ preventScroll: true }); }); };
    }, []);
    useEffect(() => { if (error) alert.current?.focus(); }, [error]);
    useEffect(() => { if (problem) panel.current?.querySelector<HTMLElement>("[data-problem]")?.focus(); }, [problem]);
    useEffect(() => {
        let active = true;
        Promise.all([loadCatalogs(business.id), loadPeople(business.id)]).then(([catalogs, clients]) => {
            if (!active) return;
            if (!catalogs.ok || !clients.ok) return setLoadError(catalogs.ok ? clients.message : catalogs.message);
            const list = catalogs.data.flatMap(catalog => catalog.services);
            setServices(list);
            setPeople(clients.data);
            if (list.length === 1) setServiceId(list[0].id);
        });
        return () => { active = false; };
    }, [business.id, attempt]);

    const slotKey = `${serviceId}:${slotAttempt}`;
    const wanted = useRef<{ day: string; slot: BookingSlot | null; start: AppointmentStart | null }>({ day, slot: null, start });
    useEffect(() => {
        if (!serviceId) return;
        let active = true;
        apiGet<{ slots: BookingSlot[] }>(`/api/v1/service/${serviceId}/slots`).then(result => {
            if (!active) return;
            if (!result.ok) return setSlots({ key: slotKey, error: result.message });
            const list = result.data.slots.filter(slot => slot.remaining > 0);
            setSlots({ key: slotKey, list });
            // La hora puede llegar antes que el servicio: se acomoda a su duración y se comprueba que siga libre.
            const { slot: previous, start: asked, day: askedDay } = wanted.current;
            const kept = sameSlot(list, previous);
            const next = previous ? { slot: kept, notice: kept ? "" : "Esa hora no está libre para este servicio. Elige otra." } : slotFor(list, { ...asked, day: askedDay || undefined });
            const free = list.some(slot => calendarDate(new Date(slot.startsAt)) === askedDay);
            const text = next.notice || (askedDay && !free ? "Ese día no tiene horas libres para este servicio. Elige otra fecha." : "");
            setDraft(current => ({ ...current, slot: next.slot }));
            setNotice(text);
            if (!askedDay || !free) setChoosingDay(true);
        });
        return () => { active = false; };
    }, [serviceId, slotKey]);

    const service = services?.find(item => item.id === serviceId);
    const current = slots?.key === slotKey ? slots : null;
    const days = [...new Set((current?.list ?? []).map(slot => calendarDate(new Date(slot.startsAt))))];
    const daySlots = (current?.list ?? []).filter(slot => calendarDate(new Date(slot.startsAt)) === day);
    const { slot } = draft;
    const dirty = (!!draft.client && !start.client) || [draft.name, draft.phone, draft.email, draft.note].some(text => text.trim()) || !!draft.source;

    function change(next: Partial<AppointmentDraft>) {
        setDraft(value => ({ ...value, ...next }));
        setProblem(null);
        setError(null);
    }
    function pickDay(next: string) {
        setDay(next);
        setChoosingDay(false);
        setNotice("");
        // Con otra fecha ya no manda la hora que se tocó en la agenda.
        wanted.current = { day: next, slot: null, start: null };
        change({ slot: null });
        requestAnimationFrame(() => document.getElementById(`${id}-day`)?.focus());
    }
    function pickSlot(next: BookingSlot) {
        wanted.current = { day, slot: next, start: null };
        setNotice("");
        change({ slot: next });
    }
    function leave() {
        if (submitting.current) return;
        if (dirty) setDiscarding(true);
        else onClose();
    }

    async function submit() {
        if (submitting.current) return;
        const found = findProblem(draft, serviceId);
        if (found || !service || !slot) {
            if (found?.field === "time" && !day) setChoosingDay(true);
            return setProblem(found);
        }
        submitting.current = true;
        setBusy(true);
        setError(null);
        try {
            const { confirmAppointment, showAppointmentCreated } = await import("./appointment-swal");
            const summary = {
                client: draft.client?.name ?? draft.name.trim(), service: service.name, date: longDay.format(new Date(slot.startsAt)),
                hours: `${clockTime.format(new Date(slot.startsAt))} – ${clockTime.format(new Date(slot.endsAt))}`, duration: `${slot.durationMinutes} min`,
                place: slot.venue?.name, source: draft.source ? bookingSources[draft.source] : undefined
            };
            const result = await confirmAppointment({
                summary, notice: draft.type === "external" ? "Virtual Buddy no le enviará avisos a este cliente." : draft.notify ? "Le avisaremos al cliente en Virtual Buddy." : "No le avisaremos al cliente.",
                save: async () => {
                    const response = await apiPost<CreatedAppointment>(`/api/v1/business/${business.id}/appointments`, appointmentBody(draft, service.id));
                    if (!response.ok && (response.status === 0 || response.status >= 500)) uncertain.current = true;
                    return response;
                }
            });
            if (!result) return;
            if (!result.ok) {
                if (result.status === 409) {
                    // Alguien tomó el horario: se consultan de nuevo antes de elegir otro.
                    wanted.current = { day, slot: null, start: null };
                    change({ slot: null });
                    setSlotAttempt(value => value + 1);
                    if (uncertain.current) onCreated();
                }
                return setError({ message: result.status === 409 && uncertain.current ? `${result.message} Antes, revisa tu agenda: es posible que la cita ya se haya guardado.` : result.message });
            }
            onCreated();
            if (await showAppointmentCreated(summary, result.data)) onView(calendarDate(new Date(result.data.appointment.dueDate)), result.data.appointment.id);
            else onClose();
        } catch {
            setError({ message: "No se pudo abrir la confirmación. Tus datos siguen aquí: inténtalo de nuevo." });
        } finally {
            submitting.current = false;
            setBusy(false);
        }
    }

    const timeProblem = problem?.field === "time" ? problem.message : "";
    return createPortal(<div className="app-shell contents" lang="es">
        <div aria-hidden="true" onClick={leave} className="fixed inset-0 z-50 bg-brand-900/40 motion-safe:animate-[fade-in_.18s_ease-out]" />
        <aside ref={panel} role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={`${id}-text`} aria-busy={busy} tabIndex={-1}
            onKeyDown={event => { if (event.key === "Escape") { event.stopPropagation(); leave(); } else trapDialogFocus(event); }}
            className="fixed inset-0 z-50 flex flex-col bg-white shadow-popover outline-none motion-safe:animate-[sheet-in_.18s_ease-out] sm:left-auto sm:w-[28rem] sm:border-l sm:border-line sm:motion-safe:animate-[drawer-in_.18s_ease-out]">
            <header className="shrink-0 border-b border-line px-4 pt-4 pb-3 sm:px-6">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><h2 ref={title} id={`${id}-title`} tabIndex={-1} className="rounded-sm text-lg font-semibold text-ink outline-none">Nueva cita</h2>
                        <p id={`${id}-text`} className="text-sm text-muted">Agrega una cita a la agenda de tu negocio</p></div>
                    <button type="button" aria-label="Cerrar" disabled={busy} onClick={leave} className="-mt-2 -mr-3 grid size-11 shrink-0 place-items-center rounded-control text-muted hover:bg-neutral-100 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"><X aria-hidden="true" className="size-[1.125rem]" /></button>
                </div>
                <p className="mt-2 flex min-w-0 items-center gap-2 text-sm font-medium text-ink"><span aria-hidden="true" className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-lg text-xs font-bold text-white" style={{ backgroundColor: coverHex(business.coverColor) }}><BusinessMark name={business.name} logo={logoUrl(business)} /></span><span className="min-w-0 truncate">{business.name}</span></p>
            </header>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">
                <fieldset disabled={busy} className="min-w-0 space-y-5">
                    <legend className="sr-only">Datos de la cita</legend>
                    <ClientStep businessId={business.id} draft={draft} people={people} problem={problem} onChange={change} />

                    <section aria-labelledby={`${id}-service`} className="space-y-2 border-t border-line pt-5">
                        <h3 id={`${id}-service`} className={heading}>Servicio</h3>
                        {!services ? <RequestFeedback loading="Cargando tus servicios…" error={loadError} onRetry={() => { setLoadError(""); setAttempt(value => value + 1); }} />
                            : !services.length ? <p className="text-sm text-neutral-700">Todavía no tienes servicios. Crea uno en Servicios para poder agendar.</p>
                            : <Select aria-labelledby={`${id}-service`} value={serviceId ?? ""} error={problem?.field === "service" ? problem.message : undefined} data-problem={problem?.field === "service" ? "" : undefined} className="w-full text-sm"
                                options={[...(serviceId ? [] : [{ value: "", label: "Elige un servicio" }]), ...services.map(item => ({ value: item.id, label: item.name }))]}
                                onChange={event => { setServiceId(Number(event.target.value)); setNotice(""); change({ slot: null }); }} />}
                        {service && <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-neutral-700"><span className="inline-flex items-center gap-1.5"><AppIcon name="hours" className="size-4 text-muted" />{service.durationMinutes} min</span>
                            <span className="inline-flex items-center gap-1.5"><AppIcon name="income" className="size-4 text-muted" />{money(service)}</span></p>}
                    </section>

                    <section aria-labelledby={`${id}-when`} className="space-y-3 border-t border-line pt-5">
                        <h3 id={`${id}-when`} className={heading}>Fecha y hora</h3>
                        {!serviceId ? <p className="text-sm text-muted">{day ? <><span className="inline-block font-medium text-ink first-letter:uppercase">{longDay.format(new Date(`${day}T18:00:00Z`))}</span>{start.start !== undefined && `, ${clockTime.format(+new Date(`${day}T06:00:00Z`) + start.start * 60_000)}`}. </> : ""}Elige primero el servicio para ver las horas libres.</p>
                            : !current?.list ? <RequestFeedback key={slotKey} loading="Buscando horas libres…" error={current?.error} onRetry={() => setSlotAttempt(value => value + 1)} />
                            : !days.length ? <p className="text-sm text-neutral-700">Este servicio no tiene horas libres en los próximos 60 días. Agrega horas en Disponibilidad.</p> : <>
                                {day && <button id={`${id}-day`} type="button" aria-expanded={choosingDay} onClick={() => setChoosingDay(value => !value)} className={`${panelSecondary} w-full justify-between! font-medium`}>
                                    <span className="inline-flex min-w-0 items-center gap-2"><AppIcon name="calendar" className="size-4 shrink-0 text-muted" /><span className="inline-block first-letter:uppercase">{longDay.format(new Date(`${day}T18:00:00Z`))}</span></span><span className="text-brand-strong">{choosingDay ? "Ocultar" : "Cambiar"}</span></button>}
                                {notice && <p role="status" className="rounded-control bg-warning-50 px-3 py-2 text-sm text-warning-800">{notice}</p>}
                                {choosingDay && <DatePicker bare label="Fecha de la cita" value={day} availableDays={days} onChange={pickDay} />}
                                {daySlots.length > 0 && <fieldset className="relative min-w-0"><legend className="mb-1 text-label font-medium text-neutral-700">Horas libres</legend>
                                    <SlotChoices compact slots={daySlots} value={slot} onChange={pickSlot} name={`${id}-time`} /></fieldset>}
                                {slot && <p role="status" className="rounded-control bg-brand-50 px-3 py-2 text-sm text-brand-950"><strong className="font-semibold">{clockTime.format(new Date(slot.startsAt))} – {clockTime.format(new Date(slot.endsAt))}</strong> · {slot.durationMinutes} min{slot.venue && ` · ${slot.venue.name}`}</p>}
                            </>}
                        {timeProblem && <p role="alert" tabIndex={-1} data-problem="" className="text-sm text-danger-800 outline-none">{timeProblem}</p>}
                    </section>

                    {draft.type === "account" && <div className="flex items-center justify-between gap-3 border-t border-line pt-5"><p className="min-w-0 text-sm text-neutral-700"><span className="block font-semibold text-ink">Notificar al cliente</span>Verá la cita en sus notificaciones.</p>
                        <Switch label="Notificar al cliente" checked={draft.notify} disabled={busy} onChange={notify => change({ notify })} /></div>}

                    <details className="group border-t border-line pt-3"><summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-control text-base font-semibold text-ink focus-visible:outline-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">Información adicional
                        <ChevronDown aria-hidden="true" className="size-[1.125rem] shrink-0 text-muted transition-transform group-open:rotate-180" /></summary>
                        <div className="space-y-4 pt-2">
                            <div role="radiogroup" aria-labelledby={`${id}-source`}><p id={`${id}-source`} className="mb-1.5 text-label font-medium text-neutral-700">¿Por dónde te reservó?</p>
                                <div className="flex flex-wrap gap-2">{(Object.keys(bookingSources) as BookingSource[]).map(key => <label key={key} className="relative cursor-pointer">
                                    <input type="radio" name={`${id}-source`} checked={draft.source === key} onChange={() => change({ source: key })} className="peer sr-only" />
                                    <span className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-line bg-white px-3 text-sm text-neutral-700 hover:border-neutral-300 peer-checked:border-brand peer-checked:bg-brand-soft peer-checked:font-semibold peer-checked:text-brand-strong peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand lg:min-h-9"><AppIcon name={sourceIcons[key]} className="size-4 shrink-0" />{bookingSources[key]}</span></label>)}</div></div>
                            <div><label htmlFor={`${id}-note`} className="mb-1.5 block text-label font-medium text-neutral-700">Agregar nota interna</label>
                                <textarea id={`${id}-note`} rows={3} maxLength={maxInternalNote} value={draft.note} aria-describedby={`${id}-note-help`} onChange={event => change({ note: event.target.value })}
                                    className="w-full rounded-control border border-field bg-white p-3 text-sm text-ink hover:border-neutral-500 focus-visible:outline-2 focus-visible:outline-brand" />
                                <p id={`${id}-note-help`} className="text-xs text-muted">Solo la ve tu negocio. El cliente no la recibe.</p></div>
                        </div>
                    </details>
                </fieldset>
            </div>

            <footer className="shrink-0 space-y-2 border-t border-line bg-white px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
                {error && <p ref={alert} role="alert" tabIndex={-1} className={failedNotice}>{error.message}</p>}
                <div className="flex gap-2"><button type="button" disabled={busy} className={`${panelSecondary} flex-1`} onClick={leave}>Cancelar</button>
                    <button type="button" disabled={busy || !services?.length} className={`${panelPrimary} flex-[1.6]`} onClick={() => void submit()}>Agendar cita</button></div>
            </footer>
        </aside>
        {discarding && <DiscardDraftDialog label="Cita sin guardar" question="¿Descartar esta cita?" description="Todavía no se ha agregado a tu agenda." onKeep={() => { setDiscarding(false); requestAnimationFrame(() => title.current?.focus()); }} onDiscard={onClose} />}
    </div>, document.body);
}
