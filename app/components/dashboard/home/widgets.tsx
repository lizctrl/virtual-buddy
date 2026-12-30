"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import PublicShare from "@/app/components/directory/PublicShare";
import { showToast } from "@/app/components/ui/alerts";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import { apiGet } from "@/app/lib/api/client";
import { calendarDate, calendarInstant, calendarTimeZone, dayKey, parseDay } from "@/app/lib/calendar";
import type { ActionId, WidgetId, WidgetSize } from "@/app/lib/dashboard-layout";
import { freeTimeDays } from "@/app/lib/owner-insights-types";
import type { RevenueEstimate } from "@/app/lib/owner-overview-types";
import { publicShareData } from "@/app/lib/public-share";
import { displayMoney } from "@/app/lib/service-pricing";
import type { Openings } from "../attention-hours";
import type { Block } from "../agenda-events";
import { loadAppointments } from "../load-appointments";
import { duration, useOwnerInsights } from "../OwnerInsights";
import { panelPrimary, panelSecondary } from "../panel-styles";
import { statisticsPeriods } from "../OwnerStatistics";
import AppointmentRows from "./AppointmentRows";
import { useHome, type OwnerDestination } from "./home-context";
import { dateFormat, msg, t } from "@/app/lib/i18n";
import { weekOccupancy, type DayOccupancy } from "./occupancy";

const dayLength = 86_400_000;
const longDay = dateFormat({ weekday: "long", day: "numeric", month: "long", timeZone: calendarTimeZone });
const shortTime = dateFormat({ weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: calendarTimeZone });
const hour = dateFormat({ hour: "numeric", minute: "2-digit", timeZone: calendarTimeZone });
const weekday = dateFormat({ weekday: "short", timeZone: "UTC" });
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
const plural = (count: number, one: string, many: string) => `${count} ${t(count === 1 ? one : many)}`;

/** Pasteles discretos solo para el icono; la tarjeta siempre es blanca. */
export const tones = {
    brand: "bg-brand-soft text-brand-strong", blue: "bg-group-100 text-group-900", green: "bg-success-100 text-success-700",
    rose: "bg-danger-100 text-danger-700", sand: "bg-pending-100 text-pending-900", orange: "bg-cancelled-100 text-cancelled-900", gray: "bg-neutral-100 text-neutral-700"
};
export type Tone = keyof typeof tones;
const cardBody = "h-full min-w-0 rounded-card border border-line bg-surface shadow-card [overflow-wrap:anywhere]";

export function WidgetSkeleton({ lines = 3 }: { lines?: number }) {
    return <div role="status" className="w-full space-y-3 motion-safe:animate-pulse"><span className="sr-only">{t("Cargando…")}</span>
        {Array.from({ length: lines }, (_, index) => <span key={index} aria-hidden="true" className={`block h-4 rounded bg-neutral-100 ${index === lines - 1 ? "w-2/3" : ""}`} />)}</div>;
}
function Failed({ message, retry }: { message: string; retry: () => void }) {
    return <div role="alert" className="text-sm text-danger-800"><p>{message}</p><button type="button" onClick={retry} className={`${panelSecondary} mt-2`}>{t("Reintentar")}</button></div>;
}
function More({ children, label, onClick }: { children: ReactNode; label?: string; onClick: () => void }) {
    return <button type="button" aria-label={label} onClick={onClick} className="inline-flex min-h-(--app-control) shrink-0 items-center gap-1 rounded-control text-sm font-semibold text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-brand">{children}<AppIcon name="forward" className="size-4 shrink-0" /></button>;
}

function Section({ widget, id, detail, count, action, children }: { widget: WidgetId; id: string; detail?: string; count?: number; action?: ReactNode; children: ReactNode }) {
    const { name: title, icon, tone } = widgetRegistry[widget];
    return <section aria-labelledby={id} className={`${cardBody} @container flex flex-col p-4 sm:p-[var(--home-space,1.25rem)]`}>
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-control ${tones[tone]}`}><AppIcon name={icon} /></span>
            <div className="min-w-0 flex-1 basis-32"><h2 id={id} tabIndex={-1} className="rounded-sm text-[1.0625rem] leading-snug font-semibold text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">{title}{!!count && <span className="ml-2 inline-block min-w-5 rounded-full bg-neutral-100 px-1.5 text-center align-middle text-xs leading-5 font-semibold text-neutral-700 tabular-nums"><span className="sr-only">: </span>{count}</span>}</h2>
                {detail && <p className="text-sm text-muted">{detail}</p>}</div>
            {action}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </section>;
}

/** Tarjeta de una cifra. Toda la tarjeta abre su sección cuando tiene destino. */
function Metric({ id, value, note, extra, destination, open, loading, error, retry }: {
    id: WidgetId; value?: ReactNode; note?: ReactNode; extra?: ReactNode; destination: OwnerDestination; open: string;
    loading: boolean; error?: string; retry: () => void;
}) {
    const { onAction } = useHome();
    const { name: title, icon, tone } = widgetRegistry[id];
    return <section aria-labelledby={`widget-${id}`} className={`${cardBody} @container relative p-3 transition-colors has-[button:hover]:border-neutral-300 sm:p-[var(--home-space,1.25rem)]`}>
        <div className="flex min-w-0 flex-col items-start gap-x-3 gap-y-2 @[11rem]:flex-row">
            <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-control ${tones[tone]} size-[var(--home-icon,2.75rem)]`}><AppIcon name={icon} /></span>
            <div className="w-full min-w-0 flex-1">
                <h2 id={`widget-${id}`} className="text-sm leading-snug font-medium text-neutral-700">{title}</h2>
                {error ? <div className="relative z-10 mt-1"><Failed message={error} retry={retry} /></div> : loading ? <div className="mt-3"><WidgetSkeleton lines={2} /></div> : <>
                    <p className="mt-0.5 text-[1.375rem] @[11rem]:text-[length:var(--home-value,1.75rem)] leading-tight font-semibold tracking-tight text-ink tabular-nums">{value}</p>
                    {note && <p className="mt-1 text-sm text-neutral-700">{note}</p>}
                    {extra && <p className="mt-0.5 text-xs text-muted">{extra}</p>}
                </>}
            </div>
        </div>
        {!error && !loading && <button type="button" aria-label={`${title}: ${open}`} onClick={() => onAction(destination)} className="absolute inset-0 rounded-[inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" />}
    </section>;
}
/** Lo que comparten las cifras del resumen general. */
function useSummary() {
    const { data, error, reload } = useHome();
    return { data, loading: !data, error, retry: reload };
}

const money = ({ totals }: RevenueEstimate) => totals.map(total => displayMoney(total.amount, total.currency)).join(" · ");

function TodayMetric() {
    const { data, ...state } = useSummary();
    const now = new Date();
    const left = data?.todayAppointments.filter(item => new Date(item.dueDate) > now).length ?? 0;
    return <Metric id="today" {...state} destination="appointments" open={t("ver agenda")} value={data?.counts.today}
        note={data && (data.counts.today ? left ? t("{left} por atender", { left }) : data.counts.today === 1 ? t("Ya pasó") : t("Ya pasaron todas") : t("Sin citas para hoy"))} extra={data && t("Ayer: {today}", { today: data.previous.today })} />;
}
function UpcomingMetric() {
    const { data, ...state } = useSummary();
    const first = data?.appointments[0];
    return <Metric id="upcoming" {...state} destination="reservations" open={t("ver reservas")} value={data?.counts.upcoming}
        note={first ? t("La siguiente: {time}", { time: calendarDate(new Date(first.dueDate)) === calendarDate(new Date()) ? t("hoy, {time}", { time: hour.format(new Date(first.dueDate)) }) : shortTime.format(new Date(first.dueDate)) }) : t("Aún no hay más citas")} />;
}
function RevenueMetric() {
    const { data, ...state } = useSummary();
    const revenue = data?.metrics.revenue.month;
    const missing = revenue?.missingPrices ?? 0;
    return <Metric id="revenue" {...state} destination="statistics" open={t("ver estadísticas")}
        value={revenue && (revenue.totals.length ? revenue.totals.map(total => <span key={total.currency} className="block">{displayMoney(total.amount, total.currency)}</span>)
            : <span className="block text-base tracking-normal">{revenue.bookings ? t("Sin precios registrados") : t("Sin citas confirmadas")}</span>)}
        note={missing > 0 ? missing === 1 ? t("Falta el precio de 1 cita") : t("Faltan los precios de {missing} citas", { missing }) : t("Según el precio de tus servicios")}
        extra={data && data.previous.revenue.totals.length > 0 && t("Mes anterior: {revenue}", { revenue: money(data.previous.revenue) })} />;
}
function ClientsMetric() {
    const { data, ...state } = useSummary();
    return <Metric id="clients" {...state} destination="moderation" open={t("ver clientes")} value={data?.metrics.clients.month}
        note={t("Con cita este mes")} extra={data && t("Mes anterior: {clients}", { clients: data.previous.clients })} />;
}
function PendingMetric() {
    const { data, ...state } = useSummary();
    return <Metric id="pending" {...state} destination="reservations" open={t("ver reservas")} value={data?.counts.pending}
        note={data && (data.counts.pending ? t("Esperan tu respuesta") : t("Nada por aprobar"))} />;
}
function CancellationsMetric() {
    const { data, ...state } = useSummary();
    return <Metric id="cancellations" {...state} destination="statistics" open={t("ver estadísticas")} value={data?.counts.cancelled}
        note={t("Canceladas o rechazadas este mes")} />;
}
function FreeMetric() {
    const { business, version } = useHome();
    const [{ from, until }] = useState(() => statisticsPeriods()[1]);
    const to = dayKey(new Date(+parseDay(until)! + dayLength));
    const { now, error, retry } = useOwnerInsights(business.id, from, to, true, version);
    const total = now?.freeTime.reduce((sum, day) => sum + day.minutes, 0) ?? 0;
    return <Metric id="free" loading={!now} error={now ? undefined : error} retry={retry} destination="availability" open={t("ver disponibilidad")}
        value={duration(total)} note={total ? t("Se pueden reservar en {freeTimeDays} días", { freeTimeDays }) : t("Nada libre en {freeTimeDays} días", { freeTimeDays })} />;
}

function AgendaWidget() {
    const { data, error, reload, onAction } = useHome();
    const now = new Date();
    const today = data?.todayAppointments ?? [];
    // Con un día lleno se muestran primero las citas que todavía no terminan.
    const unfinished = today.filter(item => new Date(item.endsAt ?? item.dueDate) > now);
    const rows = (today.length > 8 && unfinished.length ? unfinished : today).slice(0, 8);
    const hidden = (data?.counts.today ?? 0) - rows.length;
    return <Section widget="agenda" id="today-title" detail={capital(longDay.format(now))} action={<More onClick={() => onAction("appointments")}>{t("Ver agenda")}</More>}>
        {error ? <Failed message={error} retry={reload} /> : !data ? <WidgetSkeleton lines={5} /> : rows.length
            ? <AppointmentRows items={rows} nextId={today.find(item => new Date(item.dueDate) > now)?.id} fallbackId="today-title" />
            : <p className="py-3 text-sm text-muted">{t("No tienes citas para hoy.")}</p>}
        {hidden > 0 && <p className="border-t border-line pt-3 text-sm text-muted">{t("Y {count} más en tu agenda.", { count: hidden })}</p>}
    </Section>;
}
function NextDayWidget() {
    const { data, error, reload, onAction } = useHome();
    const next = data?.nextDay;
    const date = next && capital(longDay.format(calendarInstant(next.date, "12:00")));
    return <Section widget="nextday" id="next-title" detail={next ? `${date} · ${plural(next.total, msg("cita"), msg("citas"))}` : undefined} action={<More onClick={() => onAction("reservations")}>{t("Ver todas")}</More>}>
        {error ? <Failed message={error} retry={reload} /> : !data ? <WidgetSkeleton lines={4} /> : next
            ? <AppointmentRows items={next.appointments.slice(0, 8)} fallbackId="next-title" />
            : <p className="py-3 text-sm text-muted">{t("Aún no hay más citas. Comparte tu página para recibir reservas.")}</p>}
        {next && next.total > 8 && <p className="border-t border-line pt-3 text-sm text-muted">{t("Y {count} más ese día.", { count: next.total - 8 })}</p>}
    </Section>;
}

/** Solo asuntos reales, del más urgente al que puede esperar. */
function AttentionWidget() {
    const { business, data, error, reload, onAction } = useHome();
    if (error || !data) return <Section widget="attention" id="attention-title">{error ? <Failed message={error} retry={reload} /> : <WidgetSkeleton lines={3} />}</Section>;
    const { attention: { withoutHours, blocked }, counts } = data;
    const all: (false | { icon: AppIconName; tone: Tone; title: string; action: string; to: OwnerDestination })[] = [
        !data.canAcceptBookings && { icon: "subscription", tone: "rose", title: t("Reservas nuevas en pausa"), action: t("Ver suscripción"), to: "subscription" },
        blocked > 0 && { icon: "block", tone: "rose", title: t("{blocked} con conflicto de horario", { blocked: plural(blocked, msg("cita"), msg("citas")) }), action: blocked === 1 ? t("Revisar cita") : t("Revisar citas"), to: "reservations" },
        counts.pending > 0 && { icon: "reservations", tone: "sand", title: t("{pending} por confirmar", { pending: plural(counts.pending, msg("reserva"), msg("reservas")) }), action: counts.pending === 1 ? t("Responder solicitud") : t("Responder solicitudes"), to: "reservations" },
        counts.services === 0 ? { icon: "services", tone: "brand", title: t("Aún no tienes servicios"), action: t("Crear el primero"), to: "catalogs" }
            : withoutHours.total > 0 && { icon: "hours", tone: "brand", title: t("{total} sin disponibilidad", { total: plural(withoutHours.total, msg("servicio"), msg("servicios")) }), action: t("Configurar horarios"), to: "availability" },
        business.cantonCode === null && { icon: "location", tone: "gray", title: t("Ubicación del negocio pendiente"), action: t("Completar información"), to: "location" }
    ];
    const items = all.filter(item => !!item);
    // Sin pendientes no se estira hasta la altura de su vecina.
    if (!items.length) return <section aria-labelledby="attention-title" className="flex min-w-0 items-center gap-3 rounded-card border border-line bg-surface p-4 shadow-card sm:px-5">
        <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-control ${tones.green}`}><AppIcon name="done" /></span>
        <div className="min-w-0"><h2 id="attention-title" className="text-[1.0625rem] leading-snug font-semibold text-ink"><span className="sr-only">{t("Pendientes:")} </span>{t("¡Todo al día!")}</h2>
            <p className="text-sm text-muted">{t("No tienes tareas pendientes en este momento.")}</p></div>
    </section>;
    return <Section widget="attention" id="attention-title" count={items.length}>
        <ul className="-mx-2 -mt-1">{items.map(({ icon, tone, title, action, to }) => <li key={title} className="border-t border-line first:border-0">
            <button type="button" onClick={() => onAction(to)} className="flex min-h-13 w-full min-w-0 items-center gap-3 rounded-control px-2 py-1.5 text-left hover:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand">
                <span aria-hidden="true" className={`grid size-8 shrink-0 place-items-center rounded-lg ${tones[tone]}`}><AppIcon name={icon} className="size-4" /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm leading-snug font-medium text-ink">{title}</span><span className="block text-xs text-muted">{action}<span className="sr-only">.</span></span></span>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
            </button></li>)}</ul>
    </Section>;
}

export const quickActions: Record<ActionId, { label: string; icon: AppIconName; to?: OwnerDestination }> = {
    appointment: { get label() { return t("Nueva cita"); }, icon: "add", to: "new-appointment" },
    service: { get label() { return t("Crear servicio"); }, icon: "services", to: "catalogs" },
    availability: { get label() { return t("Editar disponibilidad"); }, icon: "hours", to: "availability" },
    block: { get label() { return t("Bloquear tiempo"); }, icon: "block", to: "block" },
    group: { get label() { return t("Crear evento grupal"); }, icon: "clients", to: "group" },
    share: { get label() { return t("Compartir mi negocio"); }, icon: "share" },
    public: { get label() { return t("Ver página pública"); }, icon: "open" }
};
const actionRow = "flex min-h-12 w-full min-w-0 items-center gap-3 rounded-control border border-line bg-surface px-3 py-2 text-left text-sm font-medium text-ink transition-colors hover:border-neutral-300 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-brand";
function ActionsWidget() {
    const { business, actions, onAction } = useHome();
    const shown = actions.filter(action => action.visible);
    const content = (id: ActionId, trailing = true) => <><span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-strong"><AppIcon name={quickActions[id].icon} className="size-4" /></span>
        <span className="min-w-0 flex-1">{quickActions[id].label}</span>{trailing && <AppIcon name="forward" className="size-4 shrink-0 text-muted" />}</>;
    return <Section widget="actions" id="actions-title">
        {shown.length ? <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-2">{shown.map(({ id }) => <li key={id}>{
            id === "public" ? <Link href={`/businesses/${business.id}`} className={actionRow}>{content(id)}</Link>
                : id === "share" ? <PublicShare kind="business" id={business.id} name={business.name} trigger={{ className: actionRow, content: content(id) }} />
                    : <button type="button" className={actionRow} onClick={() => onAction(quickActions[id].to!)}>{content(id)}</button>
        }</li>)}</ul> : <p className="py-3 text-sm text-muted">{t("Elige qué acciones ver en «Personalizar dashboard».")}</p>}
    </Section>;
}

function useOccupancy() {
    const { business: { id: businessId }, ownerId, version } = useHome();
    const [attempt, setAttempt] = useState(0);
    const [result, setResult] = useState<{ days?: DayOccupancy[]; error?: string }>({});
    useEffect(() => {
        let active = true;
        const first = +parseDay(calendarDate(new Date()))!;
        const days = Array.from({ length: 7 }, (_, index) => dayKey(new Date(first + index * dayLength)));
        const from = days[0], to = dayKey(new Date(first + 7 * dayLength));
        Promise.all([
            apiGet<Openings & { blocks: Block[] }>(`/api/v1/business-schedule?${new URLSearchParams({ businessId: String(businessId), from, to })}`),
            loadAppointments(new URLSearchParams({
                state: "true", ownerId: String(ownerId), businessId: String(businessId), limit: "100", sortBy: "dueDate", sortOrder: "asc",
                // Una cita de anoche puede terminar hoy.
                dueDateFrom: calendarInstant(dayKey(new Date(first - dayLength)), "00:00").toISOString(), dueDateTo: calendarInstant(to, "00:00").toISOString()
            }))
        ]).then(([schedule, appointments]) => {
            if (!active) return;
            if (!schedule.ok) setResult({ error: schedule.message });
            else if (!appointments.ok) setResult({ error: appointments.message });
            else setResult({ days: weekOccupancy(days, schedule.data, schedule.data.blocks, appointments.data) });
        });
        return () => { active = false; };
    }, [businessId, ownerId, attempt, version]);
    return { ...result, retry: () => { setResult({}); setAttempt(value => value + 1); } };
}
function OccupancyWidget() {
    const { days, error, retry } = useOccupancy();
    const { onAction } = useHome();
    const booked = days?.reduce((sum, day) => sum + day.booked, 0) ?? 0;
    const open = days?.reduce((sum, day) => sum + day.open, 0) ?? 0;
    const percent = (day: { booked: number; open: number }) => day.open ? Math.round(day.booked / day.open * 100) : 0;
    return <Section widget="occupancy" id="occupancy-title" detail={t("De hoy a los próximos 6 días")} action={<More onClick={() => onAction("availability")}>{t("Ver horario")}</More>}>
        {error ? <Failed message={error} retry={retry} /> : !days ? <WidgetSkeleton lines={4} /> : !open
            ? <p className="py-3 text-sm text-muted">{t("No tienes horas de atención en estos días, así que todavía no hay ocupación que calcular.")}</p>
            : <div className="@container flex flex-1 flex-col justify-center"><div className="grid gap-x-6 gap-y-4 @md:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] @md:items-center">
                <div>
                    <p className="text-3xl font-semibold tracking-tight text-ink tabular-nums">{percent({ booked, open })}%</p>
                    <p className="text-sm text-neutral-700">{t("de tu horario reservado")}</p>
                    <div aria-hidden="true" className="mt-3 h-2 rounded-full bg-neutral-100"><div className="h-full rounded-full bg-brand" style={{ width: `${percent({ booked, open })}%` }} /></div>
                    <dl className="mt-3 grid grid-cols-2 gap-2 text-sm"><div><dt className="text-xs text-muted">{t("Reservadas")}</dt><dd className="font-semibold text-ink">{duration(booked)}</dd></div>
                        <div><dt className="text-xs text-muted">{t("Libres")}</dt><dd className="font-semibold text-ink">{duration(open - booked)}</dd></div></dl>
                </div>
                <ul className="grid grid-cols-7 gap-1 @md:gap-2 @md:border-l @md:border-line @md:pl-6">{days.map(day => <li key={day.date} className="flex min-w-0 flex-col items-center gap-1 text-center text-xs">
                    <span aria-hidden="true" className="order-first flex h-24 w-full max-w-7 items-end rounded-md bg-neutral-100">
                        {day.booked > 0 && <span className="block min-h-1.5 w-full rounded-md bg-brand" style={{ height: `${percent(day)}%` }} />}</span>
                    <span className="text-muted">{capital(weekday.format(parseDay(day.date)!)).replace(".", "")}</span>
                    <span className="font-semibold text-ink tabular-nums">{day.open ? `${percent(day)}%` : <><span aria-hidden="true">–</span><span className="sr-only">{t("Cerrado")}</span></>}</span>
                </li>)}</ul>
            </div></div>}
    </Section>;
}

function LinkWidget() {
    const { business } = useHome();
    const [notice, setNotice] = useState("");
    // Las tarjetas solo se muestran con la cuenta cargada, ya en el navegador.
    const link = publicShareData({ kind: "business", id: business.id, name: business.name }, window.location.origin)?.url;
    async function copy() {
        try {
            await navigator.clipboard.writeText(link!);
            setNotice("");
            void showToast(t("¡Enlace copiado!"));
        } catch {
            setNotice(t("No se pudo copiar. Selecciona el enlace y cópialo."));
        }
    }
    return <Section widget="link" id="link-title">
        <div className="@2xl:grid @2xl:flex-1 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] @2xl:items-center @2xl:gap-6"><div className="min-w-0"><p className="text-sm text-neutral-700">{t("Comparte tu negocio y permite que tus clientes reserven a cualquier hora.")}</p>
        {link && <div className="mt-3 flex min-w-0 items-center gap-1 rounded-control border border-line pl-3">
            <p className="min-w-0 flex-1 truncate py-2 text-sm text-ink select-all">{link.replace(/^https?:\/\//, "")}</p>
            <button type="button" onClick={copy} aria-label={t("Copiar enlace")} className="grid size-11 shrink-0 place-items-center rounded-control text-brand-strong hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand"><AppIcon name="copy" className="size-[1.125rem]" /></button>
        </div>}
        <p role="status" className="min-h-5 pt-1 text-xs font-medium text-neutral-700">{notice}</p></div>
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
            <div className="flex-1 basis-40"><PublicShare kind="business" id={business.id} name={business.name} trigger={{ className: `${panelPrimary} w-full cursor-pointer`, content: <><AppIcon name="share" className="size-4 shrink-0" />{t("Compartir enlace")}</> }} /></div>
            <Link href={`/businesses/${business.id}`} className={`${panelSecondary} flex-1 basis-32`}>{t("Ver página")}<AppIcon name="open" className="size-4 shrink-0" /></Link>
        </div></div>
    </Section>;
}

export const widgetCategories = [msg("Cifras"), msg("Día a día"), msg("Crecimiento")] as const;
export interface WidgetDefinition {
    name: string; /** Nombre corto para la lista de personalizar. */ short?: string; description: string; icon: AppIconName; tone: Tone; category: typeof widgetCategories[number]; component: () => ReactNode;
    /** De dónde salen los datos. Una tarjeta oculta no se monta, así que no consulta nada. */ source: "overview" | "insights" | "schedule" | "business";
}
/**
 * Catálogo de tarjetas. Los tamaños y la visibilidad inicial están en `widgetRules` (dashboard-layout.ts), que también usa la API.
 * Permiso: todas requieren administrar el negocio, y cada API lo comprueba.
 */
export const widgetRegistry: Record<WidgetId, WidgetDefinition> = {
    today: { get name() { return t("Citas de hoy"); }, get description() { return t("Cuántas citas tienes y cuántas faltan."); }, icon: "calendar", tone: "brand", category: "Cifras", component: TodayMetric, source: "overview" },
    upcoming: { get name() { return t("Próximas citas"); }, get description() { return t("Las que vienen y la hora de la siguiente."); }, icon: "hours", tone: "blue", category: "Cifras", component: UpcomingMetric, source: "overview" },
    revenue: { get name() { return t("Ingresos estimados del mes"); }, get short() { return t("Ingresos estimados"); }, get description() { return t("Suma de precios de tus citas confirmadas."); }, icon: "income", tone: "green", category: "Cifras", component: RevenueMetric, source: "overview" },
    clients: { get name() { return t("Clientes activos"); }, get description() { return t("Personas distintas con cita este mes."); }, icon: "clients", tone: "rose", category: "Cifras", component: ClientsMetric, source: "overview" },
    pending: { get name() { return t("Reservas pendientes"); }, get description() { return t("Solicitudes que esperan tu respuesta."); }, icon: "reservations", tone: "sand", category: "Cifras", component: PendingMetric, source: "overview" },
    free: { get name() { return t("Horas disponibles"); }, get description() { return t("Tiempo que todavía pueden reservarte."); }, icon: "hours", tone: "brand", category: "Cifras", component: FreeMetric, source: "insights" },
    cancellations: { get name() { return t("Cancelaciones"); }, get description() { return t("Citas canceladas o rechazadas este mes."); }, icon: "close", tone: "orange", category: "Cifras", component: CancellationsMetric, source: "overview" },
    attention: { get name() { return t("Pendientes||tareas"); }, get description() { return t("Lo que espera una acción tuya."); }, icon: "inbox", tone: "brand", category: "Día a día", component: AttentionWidget, source: "overview" },
    agenda: { get name() { return t("Agenda de hoy"); }, get description() { return t("Tus citas del día, en orden."); }, icon: "calendar", tone: "brand", category: "Día a día", component: AgendaWidget, source: "overview" },
    nextday: { get name() { return t("Próximo día con citas"); }, get description() { return t("La lista del siguiente día ocupado."); }, icon: "calendar", tone: "blue", category: "Día a día", component: NextDayWidget, source: "overview" },
    actions: { get name() { return t("Acciones rápidas"); }, get description() { return t("Atajos a lo que más haces."); }, icon: "actions", tone: "brand", category: "Día a día", component: ActionsWidget, source: "business" },
    occupancy: { get name() { return t("Ocupación semanal"); }, get description() { return t("Qué parte de tu horario ya está reservada."); }, icon: "statistics", tone: "brand", category: "Crecimiento", component: OccupancyWidget, source: "schedule" },
    link: { get name() { return t("Tu enlace de reservas"); }, get short() { return t("Enlace de reservas"); }, get description() { return t("Copia o comparte tu página pública."); }, icon: "link", tone: "brand", category: "Crecimiento", component: LinkWidget, source: "business" }
};
export type { WidgetSize };
