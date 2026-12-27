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
    peach: "bg-warning-50 text-warning-700",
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

function IncomeCard({ title, revenue }: { title: string; revenue: RevenueEstimate }) {
    return <section aria-label={title} className={`${card} flex flex-col p-4 last:col-span-2 xl:last:col-span-1 2xl:p-5`}>
        <div className="mb-4 flex items-center justify-between gap-2 max-sm:hidden"><IconBadge icon="income" tone="peach" /><span className="rounded-full bg-neutral-50 px-2 py-1 text-[10px] font-semibold tracking-wide text-neutral-600 uppercase">Estimado</span></div>
        <h4 className="text-xs font-medium leading-relaxed text-muted">{title}</h4>
        {revenue.totals.length ? <ul className="mt-2 space-y-1">{revenue.totals.map(total => <li key={total.currency} className="text-xl font-semibold tracking-tight text-ink tabular-nums [overflow-wrap:anywhere] sm:text-2xl">{formatServiceMoney(total.amount, total.currency)}</li>)}</ul>
            : <p className="mt-2 text-sm font-semibold text-ink">{revenue.bookings ? "Sin precios registrados" : "Sin citas confirmadas"}</p>}
        {revenue.missingPrices > 0 && <p className="mt-3 text-xs leading-relaxed text-warning-800">Estimación incompleta: {revenue.missingPrices} {revenue.missingPrices === 1 ? "cita confirmada" : "citas confirmadas"} sin precio registrado.</p>}
    </section>;
}

function ClientBookingsCard({ automation }: { automation: OwnerOverview["automation"] }) {
    // Hoy solo se registra el origen de las reservas hechas por clientes. El porcentaje
    // aparece cuando también haya reservas creadas por el negocio con las que compararlo.
    const compare = automation.percentage !== null && automation.percentage < 100;
    return <Panel title="Reservas hechas por tus clientes" detail="Según la fecha en que se hizo la reserva, dentro del período elegido.">
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><span className="text-3xl font-semibold tracking-tight text-ink tabular-nums">{automation.autonomous}</span>{compare && <span className="text-sm text-muted"><strong className="font-semibold text-brand-700">{`${automation.percentage}%`}</strong> de {automation.measured} reservas</span>}</p>
        {automation.unknown > 0 && <p className="mt-3 text-xs leading-relaxed text-muted"><span>{automation.unknown}</span> {automation.unknown === 1 ? "reserva antigua no indica" : "reservas antiguas no indican"} {automation.unknown === 1 ? "quién la hizo y no se cuenta" : "quién las hizo y no se cuentan"} aquí.</p>}
    </Panel>;
}

export default function OwnerHome({ businessId, name, onAction, section = "home" }: {
    businessId: number; name: string; onAction: (section: "appointments" | "availability" | "catalogs") => void;
    section?: "home" | "statistics" | "subscription";
}) {
    const today = calendarDate(new Date());
    const [from, setFrom] = useState(today.slice(0, 7) + "-01");
    const [until, setUntil] = useState(today);
    // En pantalla el último día se incluye; la API espera el día siguiente como límite.
    const to = until ? new Date(Date.parse(`${until}T00:00:00Z`) + 86400000).toISOString().slice(0, 10) : "";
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

    const filters = <div className="flex min-w-0 flex-wrap gap-3"><Input label="Desde" type="date" value={from} onChange={event => setFrom(event.target.value)} /><Input label="Hasta" type="date" value={until} onChange={event => setUntil(event.target.value)} /></div>;
    if (!current?.data) return <div className={`${card} space-y-4 p-5`}>{filters}<RequestFeedback loading="Consultando tu negocio…" error={current?.error} onRetry={() => setRetry(value => value + 1)} /></div>;
    const data = current.data;
    // Un estado ACTIVE también puede pertenecer a un período futuro o vencido.
    const subscriptionStatus = data.business.pilotAccess ? "En etapa de prueba" : !data.subscription ? "Sin suscripción"
        : data.subscription.status === "ACTIVE" && !data.canAcceptBookings
            ? +new Date(data.subscription.periodStart) > +new Date() ? "Aún no vigente" : +new Date(data.subscription.periodEnd) <= +new Date() ? "Vencida" : "No disponible"
            : ({ ACTIVE: "Activa", SUSPENDED: "Suspendida", CANCELLED: "Cancelada" }[data.subscription.status] ?? data.subscription.status);
    const clientCards = [
        { label: "Clientes con cita hoy", value: data.metrics.clients.today },
        { label: "Clientes con cita esta semana", value: data.metrics.clients.week },
        { label: "Clientes con cita este mes", value: data.metrics.clients.month },
    ] as const;

    return <div className="min-w-0 space-y-6 p-0 [overflow-wrap:anywhere] ">
        <header className="flex flex-wrap items-center justify-between gap-4 px-1 py-1">
            <div className="min-w-0"><p className="text-sm text-muted">{section === "home" ? `Hola, ${name}` : "Tu negocio, con claridad"}</p><h2 id="business-overview-title" tabIndex={-1} className="mt-1 text-xl font-semibold tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-brand">{section === "home" ? "Así va tu negocio" : section === "statistics" ? "Estadísticas del negocio" : "Tu suscripción"}</h2><p className="mt-2 flex items-center gap-2 text-xs text-muted"><AppIcon name="calendar" className="size-3.5 shrink-0" />Hora de Costa Rica · {data.business.name}</p></div>
            <div className="flex flex-wrap items-center gap-3"><span className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${data.canAcceptBookings ? "bg-success-50 text-success-800" : "bg-warning-50 text-warning-900"}`}><span aria-hidden="true" className={`size-1.5 rounded-full ${data.canAcceptBookings ? "bg-success-500" : "bg-warning-500"}`} />{subscriptionStatus}</span></div>
        </header>
        {section === "home" && <section className="owner-welcome" aria-label="Organiza tu negocio">
            <div className="relative z-10 max-w-2xl"><h3 className="text-2xl font-semibold sm:text-3xl">{data.todayAppointments.length ? `${data.counts.today} ${data.counts.today === 1 ? "cita" : "citas"} para hoy` : "Tu día, bien organizado."}</h3><p className="mt-3 max-w-xl text-sm leading-relaxed text-white/90">Consulta tus reservas, organiza tus servicios y comparte los horarios en los que puedes atender.</p><div className="mt-5 flex flex-wrap gap-3"><Button variant="secondary" onClick={() => onAction("appointments")}>Revisar reservas</Button><Button variant="secondary" onClick={() => onAction("availability")}>Gestionar disponibilidad</Button></div></div>
            <div className="owner-attention" data-pending={data.todayAppointments.some(item => item.status === "pending")}><p className="text-xs font-semibold uppercase tracking-wide">Tu agenda de hoy</p><p className="mt-2 text-xl font-semibold">{data.todayAppointments.filter(item => item.status === "pending").length ? "Hay citas pendientes" : "Todo en orden"}</p><p className="mt-2 text-sm">{data.todayAppointments.length ? "Consulta los detalles antes de empezar el día." : data.canAcceptBookings ? "No tienes citas activas para hoy. Tus clientes pueden reservar en los horarios publicados." : "No tienes citas activas para hoy."}</p></div>
        </section>}
        {!data.canAcceptBookings && <p role="status" className="rounded-xl border border-warning-100 bg-warning-50 p-4 text-sm text-warning-950">No se admiten nuevas reservas. Tu historial y las citas existentes se conservan; puedes consultar tu agenda y cancelar una reserva si corresponde.</p>}

        {section === "subscription" ? <Panel title={subscriptionStatus}>
            {data.subscription ? <dl className="grid gap-4 sm:grid-cols-2"><div><dt className="text-sm text-muted">Importe contratado</dt><dd className="mt-2 text-xl font-semibold">{data.subscription.currency} {data.subscription.amount} / {data.subscription.intervalMonths} meses</dd></div><div><dt className="text-sm text-muted">Vencimiento</dt><dd className="mt-2 font-semibold">{formatAppointment(data.subscription.periodEnd)}</dd></div></dl> : <p className="text-sm text-muted">{data.business.pilotAccess ? "Tu negocio está en etapa de prueba hasta que el equipo de Virtual Buddy lo revise. Todavía no tiene plan ni precio." : "TI debe verificar el pago y activar el plan. No se habilitan permisos desde esta pantalla."}</p>}
            <Link href="/help" className="mt-4 inline-flex min-h-11 items-center font-semibold text-brand underline">Contactar con soporte</Link>
        </Panel> : <>
            <section aria-label="Clientes e ingresos del período actual" className="space-y-3">
                <h3 className="text-lg font-semibold text-ink">Clientes e ingresos estimados</h3>
                <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
                    <dl className="contents">{clientCards.map(({ label, value }) => <div key={label} className={`${card} p-4 2xl:p-5`}><div className="mb-4 max-sm:hidden"><IconBadge icon="clients" /></div><dt className="text-xs font-medium leading-relaxed text-muted">{label}</dt><dd className="mt-2 text-3xl font-semibold tracking-tight text-ink tabular-nums">{value}</dd></div>)}</dl>
                    <IncomeCard title="Ingresos estimados hoy" revenue={data.metrics.revenue.today} />
                    <IncomeCard title="Ingresos estimados este mes" revenue={data.metrics.revenue.month} />
                </div>
                <details className="px-1 text-xs leading-relaxed text-muted"><summary className="w-fit cursor-pointer rounded-lg py-2 font-medium text-neutral-600 focus-visible:outline-2 focus-visible:outline-brand">Cómo se calculan estos indicadores</summary><div className="max-w-4xl space-y-2 pb-2 pt-1"><p>Períodos actuales en Costa Rica. La semana va de lunes a domingo. Estos indicadores no cambian con el filtro de fechas de abajo.</p><p>Cada cliente cuenta una vez por período, aunque tenga varias citas. Incluye confirmadas y pendientes; excluye canceladas y rechazadas.</p><p>Suma del precio guardado al reservar para las citas confirmadas de hoy y del mes completo, incluidas las futuras. Las monedas se muestran por separado. Es una estimación de servicios reservados, no dinero cobrado ni ganancia neta.</p></div></details>
            </section>

            <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(15rem,1fr)]">
                <div className="min-w-0 space-y-5">
                    {section === "home" && <div className="grid min-w-0 gap-5 lg:grid-cols-2">
                        <Panel title="Agenda de hoy" detail="Hasta diez citas activas. Abre la agenda para ver todos los detalles." action={<button type="button" onClick={() => onAction("appointments")} className="inline-flex min-h-11 items-center gap-1 rounded-lg text-xs font-semibold text-brand focus-visible:outline-2 focus-visible:outline-brand">Ver agenda diaria <AppIcon name="forward" className="size-4 shrink-0" /></button>}>
                            {data.todayAppointments.length ? <ol className="space-y-3">{data.todayAppointments.map(appointment => <li key={appointment.id} className="flex min-w-0 gap-3"><time dateTime={appointment.dueDate} className="w-16 shrink-0 pt-3 text-xs font-medium text-muted">{new Intl.DateTimeFormat("es-CR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Costa_Rica" }).format(new Date(appointment.dueDate))}</time><div className={`min-w-0 flex-1 rounded-xl border-l-[3px] p-3 ${appointment.status === "pending" ? "border-danger-300 bg-danger-50/70" : "border-success-300 bg-success-50/70"}`}><p className="text-sm font-semibold text-ink">{appointment.service}</p><p className="mt-1 text-xs text-muted">{appointment.client}</p><p className="mt-2 text-[11px] font-medium text-neutral-600">{appointment.status === "pending" ? "Pendiente" : "Confirmada"}{appointment.endsAt ? ` · Hasta ${new Intl.DateTimeFormat("es-CR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Costa_Rica" }).format(new Date(appointment.endsAt))}` : ""}</p></div></li>)}</ol> : <div className="rounded-xl border border-dashed border-line bg-neutral-50/70 p-6 text-center"><p className="text-sm font-medium text-muted">No tienes citas activas para hoy.</p></div>}
                        </Panel>
                        <Panel title="Próximas citas" detail="Las cinco próximas reservas confirmadas o pendientes.">
                            {data.appointments.length ? <ul className="divide-y divide-line">{data.appointments.map(appointment => <li key={appointment.id} className="flex min-w-0 gap-3 py-3 first:pt-0"><span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-300" /><div className="min-w-0"><p className="text-sm font-semibold text-ink">{appointment.service}</p><p className="mt-1 text-xs text-muted">{appointment.client}</p><time dateTime={appointment.dueDate} className="mt-2 block text-xs font-medium text-brand-700">{formatAppointment(appointment.dueDate)}</time></div></li>)}</ul> : <p className="text-sm leading-relaxed text-muted">Aún no hay próximas citas. Comparte tu enlace para que tus clientes reserven.</p>}
                        </Panel>
                    </div>}
                    <Panel title="Resumen del período" detail="Las fechas se aplican a este resumen, a la actividad y a las reservas de tus clientes.">
                        <div className="flex min-w-0 flex-wrap items-end justify-between gap-3">{filters}<span className="rounded-lg bg-neutral-50 px-3 py-2 text-xs text-muted">Hora de Costa Rica</span></div>
                        <dl className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2 xl:grid-cols-4">{[["Citas de hoy", data.counts.today], ["Próximas citas", data.counts.upcoming], ["Citas en estas fechas (incluye canceladas)", data.counts.reservations], ["Clientes en estas fechas", data.counts.clients]].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs leading-relaxed text-muted">{label}</dt><dd className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</dd></div>)}</dl>
                    </Panel>
                </div>
                <div className="min-w-0 space-y-5">
                    <ClientBookingsCard automation={data.automation} />
                    {section === "home" && <section className={`${card} relative overflow-hidden bg-brand-50/70 p-5`} aria-label="Accesos rápidos"><IconBadge icon="link" /><h3 className="mt-4 text-base font-semibold tracking-tight text-ink">Tu negocio, a un enlace</h3><p className="mt-2 text-sm leading-relaxed text-muted">Comparte tu página para que tus clientes elijan su próximo horario.</p><Link href={`/businesses/${businessId}`} className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand">Ver página de reservas <AppIcon name="open" className="size-4 shrink-0" /></Link><PublicShare kind="business" id={businessId} name={data.business.name} /><div className="mt-4 grid gap-2 border-t border-brand-100 pt-4"><Button variant="secondary" onClick={() => onAction("availability")}>Configurar disponibilidad</Button><Button variant="secondary" onClick={() => onAction("catalogs")}>Gestionar servicios</Button></div></section>}
                    {section === "home" && <Panel title="Actividad reciente" detail="Las cinco reservas más nuevas del período.">
                        {data.activity.length ? <div className="min-w-0 overflow-x-auto"><table className="w-full table-fixed text-left text-sm"><thead className="bg-brand-50/70 text-[11px] text-neutral-600"><tr><th scope="col" className="rounded-l-lg p-3 font-medium">Servicio</th><th scope="col" className="rounded-r-lg p-3 font-medium">Creada</th></tr></thead><tbody className="divide-y divide-line">{data.activity.map(appointment => <tr key={appointment.id}><td className="p-3 font-medium text-ink">{appointment.service}</td><td className="p-3 text-xs text-muted"><time dateTime={appointment.createdAt}>{formatAppointment(appointment.createdAt)}</time></td></tr>)}</tbody></table></div> : <p className="text-sm text-muted">No se crearon reservas en este período.</p>}
                    </Panel>}
                </div>

            </div>
            <details className={`${card} px-5 py-2 text-sm`}><summary className="min-h-11 cursor-pointer rounded-lg py-3 font-semibold text-ink focus-visible:outline-2 focus-visible:outline-brand">Datos que todavía no medimos</summary><dl className="mt-4 grid gap-4 sm:grid-cols-2">{data.unavailable.map(metric => <div key={metric.label}><dt className="font-medium">{metric.label} · No disponible</dt><dd className="mt-1 text-xs leading-relaxed text-muted">{metric.reason}</dd></div>)}</dl></details>
        </>}
    </div>;
}
