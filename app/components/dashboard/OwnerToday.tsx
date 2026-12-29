"use client";

import { useRef, useState, type ReactNode } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import RowCircle from "@/app/components/ui/RowCircle";
import PublicShare from "@/app/components/directory/PublicShare";
import { apiGet } from "@/app/lib/api/client";
import { calendarDate, calendarInstant, calendarTimeZone } from "@/app/lib/calendar";
import type { OwnerOverview } from "@/app/lib/owner-overview-types";
import { displayMoney } from "@/app/lib/service-pricing";
import { AppointmentDetail } from "./AgendaDay";
import type { Appointment as FullAppointment, AppointmentChange } from "./agenda-events";
import { applyAppointmentChange, saveAppointmentChange } from "./appointment-change";

type Appointment = OwnerOverview["appointments"][number];
export type OwnerDestination = "appointments" | "reservations" | "statistics" | "availability" | "catalogs";

const time = new Intl.DateTimeFormat("es-CR", { hour: "numeric", minute: "2-digit", timeZone: calendarTimeZone });
const day = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: calendarTimeZone });

function Card({ id, title, detail, action, children }: { id: string; title: string; detail?: string; action?: ReactNode; children: ReactNode }) {
    return <section aria-labelledby={id} className="min-w-0 rounded-card border border-line bg-white p-5 shadow-card">
        <div className="-mt-2 mb-1 flex min-h-11 flex-wrap items-center justify-between gap-x-3">
            <h2 id={id} tabIndex={-1} className="text-lg font-semibold text-ink outline-none"><span className="inline-block first-letter:uppercase">{title}</span>{" "}{detail && <span className="ml-2 text-sm font-normal text-muted">{detail}</span>}</h2>
            {action}
        </div>
        {children}
    </section>;
}

function More({ children, onClick }: { children: ReactNode; onClick: () => void }) {
    return <button type="button" onClick={onClick} className="inline-flex min-h-11 items-center gap-1 rounded-lg text-sm font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand">{children}<AppIcon name="forward" className="size-4 shrink-0" /></button>;
}

function Row({ appointment, busy, onOpen }: { appointment: Appointment; busy: boolean; onOpen: (id: number, trigger: HTMLElement) => void }) {
    const pending = appointment.status === "pending";
    return <li className="border-t border-line py-1">
        <button type="button" aria-busy={busy} onClick={event => onOpen(appointment.id, event.currentTarget)}
            className="-mx-2 flex min-h-14 w-[calc(100%+1rem)] min-w-0 items-center gap-x-3 gap-y-1 rounded-lg px-2 py-2 text-left hover:bg-neutral-50 max-sm:flex-wrap max-sm:justify-between focus-visible:outline-2 focus-visible:outline-brand">
            <time dateTime={appointment.dueDate} className="w-20 shrink-0 text-sm font-semibold text-brand-700">{time.format(new Date(appointment.dueDate))}</time>
            <span className="flex min-w-0 flex-1 items-center gap-3 max-sm:order-last max-sm:basis-full"><RowCircle small icon="profile" name={appointment.client} />
                <span className="min-w-0"><span className="block text-sm font-semibold text-ink">{appointment.client}</span><span className="mt-0.5 block text-sm text-muted">{appointment.service}</span></span></span>
            {/* Confirmed is the normal case, as in the list. */}
            {pending ? <span className="shrink-0 rounded-full bg-pending-100 px-2.5 py-1 text-xs font-medium text-pending-900">Pendiente</span> : <span className="sr-only">Confirmada</span>}
            <AppIcon name="forward" className="size-4 shrink-0 text-muted max-sm:hidden" /><span className="sr-only">{busy ? "Abriendo…" : "Ver información completa"}</span>
        </button>
    </li>;
}

const rowLimit = 10;
const countLabel = (count: number) => `${count} ${count === 1 ? "cita" : "citas"}`;

/** Inicio responde tres preguntas: qué tengo hoy, qué viene el próximo día y cómo voy este mes. */
export default function OwnerToday({ businessId, ownerId, data, onChanged, onAction }: { businessId: number; ownerId: number; data: OwnerOverview; onChanged: () => void; onAction: (section: OwnerDestination) => void }) {
    const now = new Date();
    // Con un día lleno se muestran primero las citas que todavía no terminan.
    const unfinished = data.todayAppointments.filter(item => new Date(item.endsAt ?? item.dueDate) > now);
    const todayRows = (data.todayAppointments.length > rowLimit && unfinished.length ? unfinished : data.todayAppointments).slice(0, rowLimit);
    const hidden = data.counts.today - todayRows.length;
    const next = data.nextDay;
    const nextDate = next && day.format(calendarInstant(next.date, "12:00"));
    const isTomorrow = next?.date === calendarDate(new Date(+calendarInstant(calendarDate(now), "12:00") + 86_400_000));
    const revenue = data.metrics.revenue.month, clients = data.metrics.clients.month;

    const [opening, setOpening] = useState<number | null>(null);
    const [openError, setOpenError] = useState("");
    const [detail, setDetail] = useState<{ appointment: FullAppointment; trigger: HTMLElement; anchor: DOMRect } | null>(null);
    const [saving, setSaving] = useState<number | null>(null);
    const [actionError, setActionError] = useState("");
    const request = useRef(0);

    async function load(id: number) {
        // Same authorized agenda query: it is the one that includes the notes and contact details.
        const result = await apiGet<{ appointments: FullAppointment[] }>(`/api/v1/appointment?${new URLSearchParams({
            ownerId: String(ownerId), businessId: String(businessId), business: "true", state: "true", idFrom: String(id), idTo: String(id), limit: "1"
        })}`);
        if (!result.ok) return { message: result.message };
        return { appointment: result.data.appointments[0], message: "Esta cita ya no está disponible. Actualiza la página." };
    }

    async function open(id: number, trigger: HTMLElement) {
        const current = ++request.current;
        setOpening(id);
        setOpenError("");
        const { appointment, message } = await load(id);
        if (current !== request.current) return;
        setOpening(null);
        setActionError("");
        if (appointment) setDetail({ appointment, trigger, anchor: trigger.getBoundingClientRect() });
        else setOpenError(message);
    }

    async function updateStatus(appointment: FullAppointment, status: string, change?: AppointmentChange) {
        setActionError("");
        setSaving(appointment.id);
        const result = await saveAppointmentChange(appointment, status, change);
        setSaving(null);
        if (!result.ok) { setActionError(result.message); return false; }
        setDetail(previous => previous && { ...previous, appointment: applyAppointmentChange(previous.appointment, result.data.appointment.status, change?.slot) });
        onChanged();
        return result.data.email ?? true;
    }

    function close() {
        const connected = detail?.trigger.isConnected;
        setDetail(null);
        // A cancelled or moved booking may have left the list together with its button.
        if (!connected) requestAnimationFrame(() => document.getElementById("today-title")?.focus());
    }

    const rows = (items: Appointment[]) => <ol>{items.map(item => <Row key={item.id} appointment={item} busy={opening === item.id} onOpen={open} />)}</ol>;
    return <div className="min-w-0 space-y-4 [overflow-wrap:anywhere]">
        <div className="grid min-w-0 gap-4 lg:grid-cols-2">
            <Card id="today-title" title="Hoy" detail={data.counts.today ? countLabel(data.counts.today) : undefined}>
                {todayRows.length ? rows(todayRows)
                    : <p className="border-t border-line py-4 text-sm text-muted">No tienes citas para hoy.</p>}
                {hidden > 0 && <p className="border-t border-line pt-3 text-sm text-muted">Y {hidden} más en tu agenda.</p>}
            </Card>
            <Card id="next-title" title={!next ? "Próximo día" : isTomorrow ? "Mañana" : nextDate!} detail={next ? `${isTomorrow ? `${nextDate} · ` : ""}${countLabel(next.total)}` : undefined}
                action={<More onClick={() => onAction("reservations")}>Ver todas</More>}>
                {next ? rows(next.appointments.slice(0, rowLimit)) : <p className="border-t border-line py-4 text-sm text-muted">Aún no hay más citas. Comparte tu página para recibir reservas.</p>}
                {next && next.total > rowLimit && <p className="border-t border-line pt-3 text-sm text-muted">Y {next.total - rowLimit} más ese día.</p>}
            </Card>
        </div>
        {openError && <p role="alert" className="rounded-xl bg-danger-50 p-3 text-sm text-danger-800">{openError}</p>}
        <Card id="month-title" title="Este mes" action={<More onClick={() => onAction("statistics")}>Ver estadísticas</More>}>
            <dl className="flex flex-wrap gap-x-16 gap-y-4 border-t border-line pt-4">
                <div className="flex flex-col-reverse justify-end"><dt className="text-sm text-muted">{clients === 1 ? "Cliente con cita" : "Clientes con cita"}</dt><dd className="text-3xl font-semibold text-ink">{clients}</dd></div>
                <div className="flex flex-col-reverse justify-end"><dt className="text-sm text-muted">Ingresos estimados{revenue.missingPrices > 0 && <span className="mt-1 block text-warning-800">{revenue.missingPrices === 1 ? "Falta el precio de 1 cita" : `Faltan los precios de ${revenue.missingPrices} citas`}</span>}</dt>
                    <dd className="text-3xl font-semibold text-ink">{revenue.totals.length ? revenue.totals.map(total => <span key={total.currency} className="block">{displayMoney(total.amount, total.currency)}</span>) : <span className="text-base">{revenue.bookings ? "Sin precios registrados" : "Sin citas confirmadas"}</span>}</dd></div>
            </dl>
        </Card>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1"><p className="text-sm text-muted">Comparte tu página para que tus clientes reserven.</p><div className="ml-auto"><PublicShare kind="business" id={businessId} name={data.business.name} /></div></div>
        {detail && <AppointmentDetail appointment={detail.appointment} anchor={detail.anchor} trigger={detail.trigger} close={close}
            saving={saving} actionError={actionError} personal={false} updateStatus={updateStatus} />}
    </div>;
}
