"use client";

import { ChevronDown, LoaderCircle, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import DatePicker from "@/app/components/calendar/DatePicker";
import { BusinessMark } from "@/app/components/directory/BusinessIdentity";
import AppIcon from "@/app/components/ui/AppIcon";
import { showFailure } from "@/app/components/ui/alerts";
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
import type { Appointment } from "../agenda-events";
import SlotChoices from "../SlotChoices";
import ClientStep from "./ClientStep";
import { FieldLabel, PickerField, ReadOnlyField } from "./fields";
import { dateFormat, formatLocale, t } from "@/app/lib/i18n";
import { appointmentBody, missingFields, sameSlot, slotFor, type AppointmentDraft, type AppointmentStart, type CreatedAppointment } from "./new-appointment";

const longDay = dateFormat({ weekday: "long", day: "numeric", month: "long", timeZone: calendarTimeZone });
const shortDay = dateFormat({ weekday: "short", day: "numeric", month: "short", timeZone: calendarTimeZone });
const andList = (items: string[]) => new Intl.ListFormat(formatLocale(), { type: "conjunction" }).format(items);
const noon = (day: string) => new Date(`${day}T18:00:00Z`);
const money = ({ priceAmount, currency }: Service) => priceAmount != null && currency ? Number(priceAmount) === 0 ? t("Gratis") : displayMoney(priceAmount, currency) : t("Sin precio configurado");

/** Un solo panel para agendar desde Agenda, Reservas, Clientes e Inicio. Montar con una clave nueva cada vez que se abre. */
export default function NewAppointmentDrawer({ business, ownerId, start, onClose, onCreated, onView }: {
    business: OwnedBusiness; ownerId: number; start: AppointmentStart; onClose: () => void; /** La cita ya está guardada. */ onCreated: () => void; onView: (day: string, id: number) => void;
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
    /** Un solo selector abierto a la vez. */
    const [picker, setPicker] = useState<"day" | "time" | null>(null);
    const [recent, setRecent] = useState<(number | null)[]>([]);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState<{ message: string } | null>(null);
    const [busy, setBusy] = useState(false);
    const [saving, setSaving] = useState(false);
    const [closing, setClosing] = useState(false);
    const closeTimer = useRef(0);
    const [discarding, setDiscarding] = useState(false);

    useEffect(() => {
        opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        title.current?.focus();
        return () => { const target = opener.current; requestAnimationFrame(() => { if (target?.isConnected && document.activeElement === document.body) target.focus({ preventScroll: true }); }); };
    }, []);
    useEffect(() => { if (error) alert.current?.focus(); }, [error]);
    useEffect(() => () => window.clearTimeout(closeTimer.current), []);
    // El selector se abre dentro del panel: que se vea entero sin tener que buscarlo.
    useEffect(() => { if (picker) document.getElementById(`${id}-picker`)?.scrollIntoView?.({ block: "nearest" }); }, [picker, id]);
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
        // Solo una ayuda: si falla, queda el buscador.
        apiGet<{ appointments: Appointment[] }>(`/api/v1/appointment?${new URLSearchParams({ state: "true", ownerId: String(ownerId), businessId: String(business.id), limit: "20", sortBy: "id", sortOrder: "desc" })}`)
            .then(result => { if (active && result.ok) setRecent(result.data.appointments.map(row => row.userId)); });
        return () => { active = false; };
    }, [business.id, ownerId, attempt]);

    const slotKey = `${serviceId}:${slotAttempt}`;
    const wanted = useRef<{ day: string; slot: BookingSlot | null; start: AppointmentStart | null; /** Abrir el selector que falta al terminar de cargar. */ open?: boolean }>({ day, slot: null, start });
    useEffect(() => {
        if (!serviceId) return;
        let active = true;
        apiGet<{ slots: BookingSlot[] }>(`/api/v1/service/${serviceId}/slots`).then(result => {
            if (!active) return;
            if (!result.ok) return setSlots({ key: slotKey, error: result.message });
            const list = result.data.slots.filter(slot => slot.remaining > 0);
            setSlots({ key: slotKey, list });
            // La hora puede llegar antes que el servicio: se acomoda a su duración y se comprueba que siga libre.
            const { slot: previous, start: asked, day: askedDay, open } = wanted.current;
            const kept = sameSlot(list, previous);
            const next = previous ? { slot: kept, notice: kept ? "" : t("Esa hora no está libre para este servicio. Elige otra.") } : slotFor(list, { ...asked, day: askedDay || undefined });
            const shownDay = askedDay || (list.length ? calendarDate(new Date(list[0].startsAt)) : "");
            const free = list.some(slot => calendarDate(new Date(slot.startsAt)) === shownDay);
            wanted.current = { ...wanted.current, day: shownDay, open: false };
            setDay(shownDay);
            setDraft(current => ({ ...current, slot: next.slot }));
            setNotice(next.notice || (shownDay && !free ? t("Ese día no tiene horas libres para este servicio. Elige otra fecha.") : ""));
            if (open) setPicker(next.slot || !list.length ? null : free ? "time" : "day");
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
        setError(null);
    }
    function pickDay(next: string) {
        setDay(next);
        setPicker(serviceId ? "time" : null);
        setNotice("");
        // Con otra fecha ya no manda la hora que se tocó en la agenda.
        wanted.current = { day: next, slot: null, start: null };
        change({ slot: null });
        requestAnimationFrame(() => document.getElementById(`${id}-${serviceId ? "time" : "day"}`)?.focus());
    }
    function pickSlot(next: BookingSlot) {
        wanted.current = { day, slot: next, start: null };
        setNotice("");
        change({ slot: next });
    }
    function leave() {
        if (submitting.current) return;
        if (dirty) setDiscarding(true);
        else close();
    }
    function close() {
        // El aviso puede cerrarse después de salir de esta pantalla.
        if (!title.current) return;
        setClosing(true);
        closeTimer.current = window.setTimeout(onClose, 160);
    }

    async function submit() {
        if (submitting.current) return;
        if (missing.length || !service || !slot) return;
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
                summary, notice: draft.type === "external" ? t("Virtual Buddy no le enviará avisos a este cliente.") : draft.notify ? t("Le avisaremos al cliente en Virtual Buddy.") : t("No le avisaremos al cliente."),
                save: async () => {
                    setSaving(true);
                    const response = await apiPost<CreatedAppointment>(`/api/v1/business/${business.id}/appointments`, appointmentBody(draft, service.id)).finally(() => setSaving(false));
                    if (!response.ok && (response.status === 0 || response.status >= 500)) uncertain.current = true;
                    return response;
                }
            });
            if (!result) return;
            if (!result.ok) {
                if (result.status === 409) {
                    // Alguien tomó el horario: se consultan de nuevo antes de elegir otro.
                    wanted.current = { day, slot: null, start: null, open: true };
                    change({ slot: null });
                    setSlotAttempt(value => value + 1);
                    if (uncertain.current) onCreated();
                }
                const message = result.status === 409 && uncertain.current ? t("{message} Antes, revisa tu agenda: es posible que la cita ya se haya guardado.", { message: result.message }) : result.message;
                await showFailure(t("No pudimos agendar la cita"), { ...result, message });
                return;
            }
            onCreated();
            if (await showAppointmentCreated(summary, result.data)) onView(calendarDate(new Date(result.data.appointment.dueDate)), result.data.appointment.id);
            else close();
        } catch {
            setError({ message: t("No se pudo abrir la confirmación. Tus datos siguen aquí: inténtalo de nuevo.") });
        } finally {
            submitting.current = false;
            setBusy(false);
        }
    }

    const missing = missingFields(draft, serviceId);
    const hours = slot && `${clockTime.format(new Date(slot.startsAt))} – ${clockTime.format(new Date(slot.endsAt))}`;
    const asked = !serviceId && start.start !== undefined && day === start.day ? clockTime.format(+new Date(`${day}T06:00:00Z`) + start.start * 60_000) : "";
    const slotState = !serviceId ? t("Elige un servicio primero.") : !current ? t("Buscando horas libres…") : current.list && !days.length ? t("Este servicio no tiene horas libres en los próximos 60 días. Agrega horas en Disponibilidad.") : "";
    const toggle = (next: "day" | "time") => setPicker(value => value === next ? null : next);

    return createPortal(<div className="app-shell contents">
        <div aria-hidden="true" onClick={leave} className={`fixed inset-0 z-50 bg-overlay/25 transition-opacity duration-150 motion-safe:animate-[fade-in_.18s_ease-out] ${closing ? "opacity-0" : ""}`} />
        <aside ref={panel} role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={`${id}-text`} aria-busy={busy} tabIndex={-1}
            onKeyDown={event => {
                if (event.key !== "Escape") return trapDialogFocus(event);
                event.stopPropagation();
                if (!picker) return leave();
                setPicker(null);
                document.getElementById(`${id}-${picker}`)?.focus();
            }}
            className={`fixed inset-0 z-50 flex flex-col overflow-hidden bg-raised shadow-popover outline-none [--app-control:2.75rem] motion-safe:transition-transform motion-safe:duration-150 motion-safe:animate-[sheet-in_.18s_ease-out] sm:left-auto sm:w-[36.5rem] sm:rounded-l-2xl sm:motion-safe:animate-[drawer-in_.18s_ease-out] ${closing ? "max-sm:translate-y-full sm:translate-x-full" : ""}`}>
            <header className="shrink-0 px-4 pt-4 sm:px-6 sm:pt-5">
                <div className="border-b border-line pb-3">
                    <div className="flex items-start gap-3 sm:gap-4">
                        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong sm:size-14"><AppIcon name="add" className="size-6 sm:size-7" /></span>
                        <div className="min-w-0 flex-1 self-center"><h2 ref={title} id={`${id}-title`} tabIndex={-1} className="rounded-sm text-xl leading-tight font-semibold text-ink outline-none sm:text-2xl">{t("Nueva cita")}</h2>
                            <p id={`${id}-text`} className="mt-0.5 text-sm text-muted [@media(max-height:42rem)]:sr-only">{t("Agrega una cita a la agenda de tu negocio.")}</p></div>
                        <button type="button" aria-label={t("Cerrar")} disabled={busy} onClick={leave} className="-mt-1.5 -mr-2 grid size-11 shrink-0 place-items-center rounded-control text-muted hover:bg-neutral-100 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"><X aria-hidden="true" className="size-5" /></button>
                    </div>
                    <p className="mt-3 flex min-w-0 items-center gap-2.5 text-sm font-semibold text-ink"><span aria-hidden="true" className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg text-xs font-bold text-white" style={{ backgroundColor: coverHex(business.coverColor) }}><BusinessMark name={business.name} logo={logoUrl(business)} /></span><span className="min-w-0 truncate">{business.name}</span></p>
                </div>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
                <fieldset disabled={busy} className="min-w-0 space-y-5">
                    <legend className="sr-only">{t("Datos de la cita")}</legend>
                    <ClientStep businessId={business.id} draft={draft} people={people} recent={recent} onChange={change} />

                    {!services ? <RequestFeedback loading={t("Cargando tus servicios…")} error={loadError} onRetry={() => { setLoadError(""); setAttempt(value => value + 1); }} />
                        : !services.length ? <p className="text-sm text-neutral-700">{t("Todavía no tienes servicios. Crea uno en Servicios para poder agendar.")}</p> : <>
                        <div>
                            <div className="grid gap-3 min-[22.5rem]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] sm:grid-cols-2 sm:gap-4">
                                <div className="min-w-0"><FieldLabel htmlFor={`${id}-service`} required>{t("Servicio")}</FieldLabel>
                                    <div className="relative"><AppIcon name="services" className="pointer-events-none absolute top-1/2 left-3 z-10 size-[1.125rem] -translate-y-1/2 text-muted" />
                                        <Select id={`${id}-service`} required value={serviceId ?? ""} className="w-full truncate pl-10 text-sm" options={[...(serviceId ? [] : [{ value: "", label: t("Elegir un servicio") }]), ...services.map(item => ({ value: item.id, label: item.name }))]}
                                            onChange={event => { wanted.current.open = true; setPicker(null); setServiceId(Number(event.target.value) || null); setNotice(""); change({ slot: null }); }} /></div></div>
                                <ReadOnlyField id={`${id}-duration`} label={t("Duración")} icon="hours">{service ? t("{durationMinutes} minutos", { durationMinutes: service.durationMinutes }) : <span className="text-muted">--</span>}</ReadOnlyField>
                            </div>
                            {service && <p className="mt-1.5 text-label text-muted">{money(service)}</p>}
                        </div>

                        <div className="space-y-2">
                            <div className="grid gap-3 min-[22.5rem]:grid-cols-2 sm:gap-4">
                                <PickerField id={`${id}-day`} label={t("Fecha")} icon="calendar" placeholder={t("Elegir fecha")} open={picker === "day"} controls={`${id}-picker`} onClick={() => toggle("day")}
                                    value={day && <span className="inline-block max-w-full truncate align-bottom first-letter:uppercase">{shortDay.format(noon(day))}<span className="max-sm:hidden"> {day.slice(0, 4)}</span></span>} />
                                <PickerField id={`${id}-time`} label={t("Hora")} icon="hours" placeholder={t("Elegir horario")} open={picker === "time"} controls={`${id}-picker`} disabled={!daySlots.length} describedBy={`${id}-hours`} onClick={() => toggle("time")}
                                    value={slot ? clockTime.format(new Date(slot.startsAt)) : asked} />
                            </div>
                            {current?.error ? <RequestFeedback key={slotKey} loading="" error={current.error} onRetry={() => setSlotAttempt(value => value + 1)} />
                                : <p id={`${id}-hours`} role="status" className="text-label text-muted empty:hidden">{slotState || (slot && [hours, slot.venue?.name].filter(Boolean).join(" · "))}</p>}
                            {notice && <p role="status" className="rounded-control bg-warning-50 px-3 py-2 text-sm text-warning-800">{notice}</p>}
                            {picker && <div id={`${id}-picker`} className="rounded-xl border border-line p-3">
                                {picker === "day" ? <DatePicker key={slotKey} bare label={t("Fecha de la cita")} value={day} availableDays={current?.list ? days : undefined} min={calendarDate(new Date())} onChange={pickDay} />
                                    : <fieldset className="relative min-w-0" onClick={event => {
                                        // Con el teclado se puede recorrer la lista; con un toque, elegir cierra.
                                        if (event.target instanceof HTMLInputElement && event.detail > 0) { setPicker(null); requestAnimationFrame(() => document.getElementById(`${id}-time`)?.focus({ preventScroll: true })); }
                                    }}><legend className="mb-2 text-sm font-medium text-ink">{t("Horas libres")}</legend><SlotChoices compact slots={daySlots} value={slot} onChange={pickSlot} name={`${id}-time`} /></fieldset>}
                            </div>}
                        </div>
                    </>}

                    <details className="group rounded-xl border border-line"><summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-brand sm:px-4 [&::-webkit-details-marker]:hidden">
                        <AppIcon name="note" className="size-5 shrink-0 text-muted" /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink">{t("Información adicional")}</span><span className="block text-label text-muted">{t("Origen de la cita y nota interna.")}</span></span>
                        <ChevronDown aria-hidden="true" className="size-[1.125rem] shrink-0 text-muted transition-transform group-open:rotate-180" /></summary>
                        <div className="space-y-4 px-3 pt-1 pb-4 sm:px-4">
                            <div role="radiogroup" aria-labelledby={`${id}-source`}><p id={`${id}-source`} className="mb-1.5 text-sm font-medium text-ink">{t("¿Por dónde te reservó?")}</p>
                                <div className="flex flex-wrap gap-2">{(Object.keys(bookingSources) as BookingSource[]).map(key => <label key={key} className="relative cursor-pointer">
                                    <input type="radio" name={`${id}-source`} checked={draft.source === key} onChange={() => change({ source: key })} className="peer sr-only" />
                                    <span className="inline-flex min-h-11 items-center gap-1.5 rounded-control border border-line bg-surface px-3 text-sm text-neutral-700 hover:border-neutral-300 peer-checked:border-brand peer-checked:bg-brand-soft peer-checked:font-semibold peer-checked:text-brand-strong peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand lg:pointer-fine:min-h-9"><AppIcon name={sourceIcons[key]} className="size-4 shrink-0" />{bookingSources[key]}</span></label>)}</div></div>
                            <div><FieldLabel htmlFor={`${id}-note`}>{t("Agregar nota interna")}</FieldLabel>
                                <textarea id={`${id}-note`} rows={3} maxLength={maxInternalNote} value={draft.note} aria-describedby={`${id}-note-help`} onChange={event => change({ note: event.target.value })}
                                    className="w-full rounded-control border border-field bg-surface p-3 text-sm text-ink hover:border-neutral-500 focus-visible:outline-2 focus-visible:outline-brand" />
                                <p id={`${id}-note-help`} className="text-label text-muted">{t("Solo la ve tu negocio. El cliente no la recibe.")}</p></div>
                        </div>
                    </details>

                    {draft.type === "account" && <div className="flex items-center gap-3"><span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-control bg-brand-soft text-brand-strong"><AppIcon name="notifications" /></span>
                        <p className="min-w-0 flex-1 text-label text-muted"><span className="block text-sm font-semibold text-ink">{t("Notificar al cliente")}</span>{t("El cliente recibirá un aviso sobre su cita.")}</p>
                        <Switch label={t("Notificar al cliente")} checked={draft.notify} disabled={busy} onChange={notify => change({ notify })} /></div>}
                </fieldset>
            </div>

            <footer className="shrink-0 space-y-3 border-t border-line bg-surface px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
                {error && <p ref={alert} role="alert" tabIndex={-1} className={failedNotice}>{error.message}</p>}
                <div id={`${id}-summary`} role="status">{!services?.length ? null : missing.length ? <p className="text-label text-muted">{t("Para agendar falta {list}.", { list: andList(missing) })}</p>
                    : service && slot && <div className="rounded-control bg-brand-50 px-3 py-2 text-label text-neutral-700"><p className="font-semibold break-words text-ink">{service.name} · {draft.client?.name ?? draft.name.trim()}</p>
                        <p><span className="inline-block first-letter:uppercase">{longDay.format(new Date(slot.startsAt))}</span> · {clockTime.format(new Date(slot.startsAt))} · {slot.durationMinutes} {t("minutos")}</p></div>}</div>
                <div className="flex gap-3"><button type="button" disabled={busy} className={`${panelSecondary} flex-1`} onClick={leave}>{t("Cancelar")}</button>
                    <button type="button" disabled={busy || !services?.length || missing.length > 0} aria-describedby={`${id}-summary`} className={`${panelPrimary} flex-[1.85]`} onClick={() => void submit()}>
                        {saving ? <LoaderCircle aria-hidden="true" className="size-[1.125rem] shrink-0 motion-safe:animate-spin" /> : <AppIcon name="book" className="size-[1.125rem] shrink-0" />}{saving ? t("Agendando…") : t("Agendar cita")}</button></div>
            </footer>
        </aside>
        {discarding && <DiscardDraftDialog question={t("¿Descartar esta cita?")} description={t("Todavía no se ha agregado a tu agenda.")} onKeep={() => { setDiscarding(false); requestAnimationFrame(() => title.current?.focus()); }} onDiscard={() => { setDiscarding(false); close(); }} />}
    </div>, document.body);
}
