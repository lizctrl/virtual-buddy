"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { apiGet } from "@/app/lib/api/client";
import { calendarDate, formatAppointment } from "@/app/lib/calendar";
import { formatServiceMoney } from "@/app/lib/service-pricing";
import type { OwnerOverview, RevenueEstimate } from "@/app/lib/owner-overview-types";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import Button from "@/app/components/ui/Button";
import Input from "@/app/components/ui/Input";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import PublicShare from "@/app/components/directory/PublicShare";

const card = "min-w-0 rounded-2xl border border-line bg-white shadow-card";
const tones = {
    teal: "bg-brand-50 text-brand-700",
    mint: "bg-success-50 text-success-700",
    peach: "bg-warning-50 text-warning-700",
    blue: "bg-brand-50 text-brand-700",
};

function IconBadge({ icon, tone = "teal" }: { icon: AppIconName; tone?: keyof typeof tones }) {
    return <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}><AppIcon name={icon} className="size-5" /></span>;
}

function Panel({ title, detail, children, action, className = "" }: {
    title: string; detail?: string; children: ReactNode; action?: ReactNode; className?: string;
}) {
    return <section className={`${card} p-5 ${className}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0"><h3 className="font-semibold tracking-tight text-ink">{title}</h3>{detail && <p className="mt-1 text-xs leading-relaxed text-muted">{detail}</p>}</div>
            {action}
        </div>
        <div className="mt-5">{children}</div>
    </section>;
}

function IncomeCard({ title, revenue, tone }: { title: string; revenue: RevenueEstimate; tone: "mint" | "peach" }) {
    return <section aria-label={title} className={`${card} owner-income flex flex-col p-4 2xl:p-5`}>
        <div className="mb-4 flex items-center justify-between gap-2"><IconBadge icon="panel" tone={tone} /><span className="rounded-full bg-neutral-50 px-2 py-1 text-[10px] font-semibold tracking-wide text-neutral-600 uppercase">Estimado</span></div>
        <h4 className="text-xs font-medium leading-relaxed text-muted">{title}</h4>
        {revenue.totals.length ? <ul className="mt-2 space-y-1">{revenue.totals.map(total => <li key={total.currency} className="text-xl font-semibold tracking-tight text-ink tabular-nums [overflow-wrap:anywhere] 2xl:text-2xl">{formatServiceMoney(total.amount, total.currency)}</li>)}</ul>
            : <p className="mt-2 text-sm font-semibold text-ink">{revenue.bookings ? "Sin precios registrados" : "Sin citas confirmadas"}</p>}
        {revenue.missingPrices > 0 && <p className="mt-3 text-xs leading-relaxed text-warning-800">Estimación incompleta: {revenue.missingPrices} {revenue.missingPrices === 1 ? "cita confirmada" : "citas confirmadas"} sin precio registrado.</p>}
    </section>;
}

function AutomationCard({ automation }: { automation: OwnerOverview["automation"] }) {
    // El arco usa el porcentaje que entrega la API. Los registros sin origen quedan fuera de esa medición.
    const percentage = automation.percentage === null ? null : Math.min(100, Math.max(0, automation.percentage));
    return <Panel title="Tu negocio en piloto automático" detail="Reservas que llegan desde tus clientes.">
        <div className="flex items-center justify-center py-2">
            <div className="relative size-40">
                <svg viewBox="0 0 120 120" aria-hidden="true" className="size-full -rotate-90">
                    <circle cx="60" cy="60" r="49" fill="none" stroke="#E1F2F1" strokeWidth="9" />
                    {percentage !== null && <circle cx="60" cy="60" r="49" fill="none" stroke="#08777C" strokeWidth="9" strokeLinecap="round" pathLength="100" strokeDasharray={`${percentage} 100`} />}
                    <circle cx="60" cy="60" r="39" fill="none" stroke="#DCE7E6" strokeDasharray="2 4" />
                </svg>
                <dl className="absolute inset-0 flex flex-col items-center justify-center text-center"><dt className="order-2 mt-1 max-w-24 text-[11px] leading-snug text-muted">Sin intervención manual</dt><dd className="text-2xl font-semibold tracking-tight text-brand-700">{percentage === null ? "No disponible" : `${automation.percentage}%`}</dd></dl>
            </div>
        </div>
        <dl className="mt-4 divide-y divide-line text-sm">
            <div className="flex items-center justify-between gap-3 py-3"><dt className="text-muted">Reservas autónomas registradas</dt><dd className="font-semibold tabular-nums">{automation.autonomous}</dd></div>
            <div className="flex items-center justify-between gap-3 py-3"><dt className="text-muted">Origen histórico desconocido</dt><dd className="font-semibold tabular-nums">{automation.unknown}</dd></div>
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-muted">Método: reservas del cliente / reservas con origen registrado en el período elegido. {automation.measured} reservas medidas; las anteriores sin origen se excluyen.</p>
    </Panel>;
}

export default function OwnerHome({ businessId, name, onAction, section = "home" }: {
    businessId: number; name: string; onAction: (section: "appointments" | "availability" | "catalogs") => void;
    section?: "home" | "statistics" | "subscription";
}) {
    const today = calendarDate(new Date());
    const [from, setFrom] = useState(today.slice(0, 7) + "-01");
    const [to, setTo] = useState(() => calendarDate(new Date(Date.now() + 86400000)));
    const [retry, setRetry] = useState(0);
    // Una consulta anterior no debe llenar las tarjetas de otro negocio o de otro rango.
    const key = `${businessId}:${from}:${to}:${retry}`;
    const [result, setResult] = useState<{ key: string; data?: OwnerOverview; error?: string } | null>(null);
    const current = result?.key === key ? result : null;
    useEffect(() => {
        let active = true;
        apiGet<OwnerOverview>(`/api/v1/owner/overview?${new URLSearchParams({ businessId: String(businessId), from, to })}`)
            .then(response => { if (active) setResult(response.ok ? { key, data: response.data } : { key, error: response.message }); });
        return () => { active = false; };
    }, [businessId, from, to, key]);

    const filters = <div className="flex min-w-0 flex-wrap gap-3"><Input label="Desde" type="date" value={from} onChange={event => setFrom(event.target.value)} /><Input label="Hasta (exclusivo)" type="date" value={to} onChange={event => setTo(event.target.value)} /></div>;
    if (!current?.data) return <div className={`${card} space-y-4 p-5`}>{filters}<RequestFeedback loading="Consultando tu negocio…" error={current?.error} onRetry={() => setRetry(value => value + 1)} /></div>;
    const data = current.data;
    // Un estado ACTIVE también puede pertenecer a un período futuro o vencido.
    const subscriptionStatus = data.business.pilotAccess ? "Piloto acompañado" : !data.subscription ? "Sin suscripción"
        : data.subscription.status === "ACTIVE" && !data.canAcceptBookings
            ? +new Date(data.subscription.periodStart) > +new Date() ? "Aún no vigente" : +new Date(data.subscription.periodEnd) <= +new Date() ? "Vencida" : "No disponible"
            : ({ ACTIVE: "Activa", SUSPENDED: "Suspendida", CANCELLED: "Cancelada" }[data.subscription.status] ?? data.subscription.status);
    const clientCards = [
        { label: "Clientes con cita hoy", value: data.metrics.clients.today, tone: "teal" },
        { label: "Clientes con cita esta semana", value: data.metrics.clients.week, tone: "blue" },
        { label: "Clientes con cita este mes", value: data.metrics.clients.month, tone: "mint" },
    ] as const;

    return <div className="min-w-0 space-y-6 p-0 [overflow-wrap:anywhere] ">
        <header className="flex flex-wrap items-center justify-between gap-4 px-1 py-1">
            <div className="min-w-0"><p className="text-sm text-muted">{section === "home" ? `Hola, ${name}` : "Tu negocio, con claridad"}</p><h2 id="business-overview-title" tabIndex={-1} className="mt-1 text-2xl font-semibold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-brand">{section === "home" ? "Así va tu negocio" : section === "statistics" ? "Estadísticas del negocio" : "Tu suscripción"}</h2><p className="mt-2 flex items-center gap-2 text-xs text-muted"><AppIcon name="calendar" className="size-3.5 shrink-0" />Hora de Costa Rica · {data.business.name}</p></div>
            <div className="flex flex-wrap items-center gap-3"><span className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${data.canAcceptBookings ? "bg-success-50 text-success-800" : "bg-warning-50 text-warning-900"}`}><span aria-hidden="true" className={`size-1.5 rounded-full ${data.canAcceptBookings ? "bg-success-500" : "bg-warning-500"}`} />{subscriptionStatus}</span>{section === "home" && <Button onClick={() => onAction("appointments")}>Abrir agenda <span aria-hidden="true">↗</span></Button>}</div>
        </header>
        {section === "home" && <section className="owner-welcome" aria-label="Organiza tu negocio">
            <div className="relative z-10 max-w-2xl"><p className="text-xs font-semibold uppercase tracking-widest text-white/85">{data.business.name}</p><h3 className="mt-3 text-2xl font-semibold sm:text-3xl">{data.todayAppointments.length ? `${data.counts.today} citas para hoy` : "Tu día, bien organizado."}</h3><p className="mt-3 max-w-xl text-sm leading-relaxed text-white/90">Consulta tus reservas, organiza tus servicios y comparte los horarios en los que puedes atender.</p><div className="mt-5 flex flex-wrap gap-3"><Button variant="secondary" onClick={() => onAction("appointments")}>Revisar reservas</Button><Button variant="secondary" onClick={() => onAction("availability")}>Gestionar disponibilidad</Button></div></div>
            <div className="owner-attention"><p className="text-xs font-semibold uppercase tracking-wide">Tu agenda de hoy</p><p className="mt-2 text-xl font-semibold">{data.todayAppointments.filter(item => item.status === "pending").length ? "Hay citas pendientes" : "Todo en orden"}</p><p className="mt-2 text-sm">{data.todayAppointments.length ? "Consulta los detalles antes de empezar el día." : "No tienes citas activas para hoy. Tus clientes pueden reservar en los horarios publicados."}</p></div>
        </section>}
        {!data.canAcceptBookings && <p role="status" className="rounded-xl border border-warning-100 bg-warning-50 p-4 text-sm text-warning-950">No se admiten nuevas reservas. Tu historial y las citas existentes se conservan; puedes consultar tu agenda y cancelar una reserva si corresponde.</p>}

        {section === "subscription" ? <Panel title={subscriptionStatus}>
            {data.subscription ? <dl className="grid gap-4 sm:grid-cols-2"><div><dt className="text-sm text-muted">Importe contratado</dt><dd className="mt-2 text-xl font-semibold">{data.subscription.currency} {data.subscription.amount} / {data.subscription.intervalMonths} meses</dd></div><div><dt className="text-sm text-muted">Vencimiento</dt><dd className="mt-2 font-semibold">{formatAppointment(data.subscription.periodEnd)}</dd></div></dl> : <p className="text-sm text-muted">{data.business.pilotAccess ? "Tu negocio sigue en el piloto hasta la revisión individual de TI. No se ha asignado un precio ni un plan." : "TI debe verificar el pago y activar el plan. No se habilitan permisos desde esta pantalla."}</p>}
            <Link href="/help" className="mt-4 inline-flex min-h-11 items-center font-semibold text-brand underline">Contactar con soporte</Link>
        </Panel> : <>
            <section aria-label="Clientes e ingresos del período actual" className="space-y-3">
                <h3 className="text-lg font-semibold text-ink">Clientes e ingresos estimados</h3>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                    <dl className="contents">{clientCards.map(({ label, value, tone }) => <div key={label} className={`${card} owner-metric p-4 2xl:p-5`}><div className="mb-4 flex items-center justify-between"><IconBadge icon="profile" tone={tone} /><span className="text-[10px] font-semibold tracking-wide text-neutral-500 uppercase">Clientes</span></div><dt className="text-xs font-medium leading-relaxed text-muted">{label}</dt><dd className="mt-2 text-3xl font-semibold tracking-tight text-ink tabular-nums">{value}</dd></div>)}</dl>
                    <IncomeCard title="Ingresos estimados hoy" revenue={data.metrics.revenue.today} tone="mint" />
                    <IncomeCard title="Ingresos estimados este mes" revenue={data.metrics.revenue.month} tone="peach" />
                </div>
                <details className="px-1 text-xs leading-relaxed text-muted"><summary className="w-fit cursor-pointer rounded-lg py-2 font-medium text-neutral-600 focus-visible:outline-2 focus-visible:outline-brand">Cómo se calculan estos indicadores</summary><div className="max-w-4xl space-y-2 pb-2 pt-1"><p>Períodos actuales en Costa Rica. La semana va de lunes a domingo. Estos indicadores no cambian con el filtro de fechas de abajo.</p><p>Cada cliente cuenta una vez por período, aunque tenga varias citas. Incluye confirmadas y pendientes; excluye canceladas y rechazadas.</p><p>Suma del precio guardado al reservar para las citas confirmadas de hoy y del mes completo, incluidas las futuras. Las monedas se muestran por separado. Es una estimación de servicios reservados, no dinero cobrado ni ganancia neta.</p></div></details>
            </section>

            <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(15rem,1fr)]">
                <div className="min-w-0 space-y-5">
                    {section === "home" && <div className="grid min-w-0 items-start gap-5 ">
                        <Panel title="Agenda de hoy" detail="Hasta diez citas activas. Abre la agenda para ver todos los detalles." action={<button type="button" onClick={() => onAction("appointments")} className="inline-flex min-h-11 items-center gap-1 rounded-lg text-xs font-semibold text-brand focus-visible:outline-2 focus-visible:outline-brand">Ver agenda diaria <span aria-hidden="true">↗</span></button>}>
                            {data.todayAppointments.length ? <ol className="space-y-3">{data.todayAppointments.map(appointment => <li key={appointment.id} className="flex min-w-0 gap-3"><time dateTime={appointment.dueDate} className="w-16 shrink-0 pt-3 text-xs font-medium text-muted">{new Intl.DateTimeFormat("es-CR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Costa_Rica" }).format(new Date(appointment.dueDate))}</time><div className={`min-w-0 flex-1 rounded-xl border-l-[3px] p-3 ${appointment.status === "pending" ? "border-danger-300 bg-danger-50/70" : "border-success-300 bg-success-50/70"}`}><p className="text-sm font-semibold text-ink">{appointment.service}</p><p className="mt-1 text-xs text-muted">{appointment.client}</p><p className="mt-2 text-[11px] font-medium text-neutral-600">{appointment.status === "pending" ? "Pendiente" : "Confirmada"}{appointment.endsAt ? ` · Hasta ${new Intl.DateTimeFormat("es-CR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Costa_Rica" }).format(new Date(appointment.endsAt))}` : ""}</p></div></li>)}</ol> : <div className="rounded-xl border border-dashed border-line bg-neutral-50/70 p-6 text-center"><p className="text-sm font-medium text-muted">No tienes citas activas para hoy.</p></div>}
                        </Panel>

                    </div>}
                    <Panel title="Resumen del período" detail="Los filtros se aplican a este resumen, la actividad y la automatización.">
                        <div className="flex min-w-0 flex-wrap items-end justify-between gap-3">{filters}<span className="rounded-lg bg-neutral-50 px-3 py-2 text-xs text-muted">Hora de Costa Rica</span></div>
                        <dl className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2 xl:grid-cols-4">{[["Citas de hoy", data.counts.today], ["Próximas citas", data.counts.upcoming], ["Reservas en el período", data.counts.reservations], ["Clientes en el período", data.counts.clients]].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs leading-relaxed text-muted">{label}</dt><dd className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</dd></div>)}</dl>
                    </Panel>
                    {section === "home" && <Panel title="Actividad reciente" detail="Últimas cinco reservas creadas en el período; no es un historial completo de cambios.">
                        {data.activity.length ? <div className="min-w-0 overflow-x-auto"><table className="w-full table-fixed text-left text-sm"><thead className="bg-brand-50/70 text-[11px] text-neutral-600"><tr><th scope="col" className="rounded-l-lg p-3 font-medium">Servicio</th><th scope="col" className="rounded-r-lg p-3 font-medium">Creada</th></tr></thead><tbody className="divide-y divide-line">{data.activity.map(appointment => <tr key={appointment.id}><td className="p-3 font-medium text-ink">{appointment.service}</td><td className="p-3 text-xs text-muted"><time dateTime={appointment.createdAt}>{formatAppointment(appointment.createdAt)}</time></td></tr>)}</tbody></table></div> : <p className="text-sm text-muted">No se crearon reservas en este período.</p>}
                    </Panel>}
                </div>
                <div className="min-w-0 space-y-5">
                    {section === "home" && (<Panel title="Próximas citas" detail="Las cinco próximas reservas confirmadas o pendientes.">
                            {data.appointments.length ? <ul className="divide-y divide-line">{data.appointments.map(appointment => <li key={appointment.id} className="flex min-w-0 gap-3 py-3 first:pt-0"><span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-300" /><div className="min-w-0"><p className="text-sm font-semibold text-ink">{appointment.service}</p><p className="mt-1 text-xs text-muted">{appointment.client}</p><time dateTime={appointment.dueDate} className="mt-2 block text-xs font-medium text-brand-700">{formatAppointment(appointment.dueDate)}</time></div></li>)}</ul> : <p className="text-sm leading-relaxed text-muted">Aún no hay próximas citas. Comparte tu enlace para que tus clientes reserven.</p>}
                        </Panel>)}
                    <AutomationCard automation={data.automation} />
                    {section === "home" && <section className={`${card} relative overflow-hidden bg-brand-50/70 p-5`} aria-label="Accesos rápidos"><IconBadge icon="link" /><h3 className="mt-4 text-base font-semibold tracking-tight text-ink">Tu negocio, a un enlace</h3><p className="mt-2 text-sm leading-relaxed text-muted">Comparte tu página para que tus clientes elijan su próximo horario.</p><Link href={`/businesses/${businessId}`} className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand">Ver página de reservas <span aria-hidden="true">↗</span></Link><PublicShare kind="business" id={businessId} name={data.business.name} /><div className="mt-4 grid gap-2 border-t border-brand-100 pt-4"><Button variant="secondary" onClick={() => onAction("availability")}>Configurar disponibilidad</Button><Button variant="secondary" onClick={() => onAction("catalogs")}>Gestionar servicios</Button></div></section>}
                </div>

            </div>
            <details className={`${card} p-5 text-sm`}><summary className="cursor-pointer rounded-lg font-semibold text-ink focus-visible:outline-2 focus-visible:outline-brand">Datos que todavía no medimos</summary><dl className="mt-4 grid gap-4 sm:grid-cols-2">{data.unavailable.map(metric => <div key={metric.label}><dt className="font-medium">{metric.label} · No disponible</dt><dd className="mt-1 text-xs leading-relaxed text-muted">{metric.reason}</dd></div>)}</dl></details>
        </>}
    </div>;
}
