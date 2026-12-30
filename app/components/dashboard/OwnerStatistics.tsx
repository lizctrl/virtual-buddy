"use client";

import { useState, type ReactNode } from "react";
import { PageToolbar } from "@/app/components/layout/PageLayout";
import Input from "@/app/components/ui/Input";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import AppIcon from "@/app/components/ui/AppIcon";
import { bookingSources } from "@/app/lib/appointment-client";
import { dayKey, formatAppointment, parseDay } from "@/app/lib/calendar";
import { ownerMetricWindows } from "@/app/lib/owner-metric-windows";
import type { OwnerOverview, RevenueEstimate } from "@/app/lib/owner-overview-types";
import { displayMoney } from "@/app/lib/service-pricing";
import { toneFor } from "./agenda-events";
import { sourceIcons } from "./BookingOrigin";
import { CancellationNote, InsightCards, TopServices, type InsightsState } from "./OwnerInsights";
import PanelSection from "./PanelSection";
import { dateFormat, t } from "@/app/lib/i18n";
import { panelFilter } from "./panel-styles";

export type Period = { from: string; until: string };

const dayBefore = (key: string) => dayKey(new Date(+parseDay(key)! - 86_400_000));
/** Todos incluyen su último día. La semana y el mes son los mismos de las tarjetas de abajo. */
export function statisticsPeriods(now = new Date()) {
    const { week, month } = ownerMetricWindows(now);
    const lastMonthEnd = dayBefore(month.from);
    return [
        { label: t("Esta semana"), from: week.from, until: dayBefore(week.to) },
        { label: t("Este mes"), from: month.from, until: dayBefore(month.to) },
        { label: t("Mes pasado"), from: lastMonthEnd.slice(0, 8) + "01", until: lastMonthEnd }
    ];
}
const rangeText = dateFormat({ day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function Figure({ label, children, note }: { label: string; children: ReactNode; note?: ReactNode }) {
    // El valor se ve primero; en el orden de lectura el nombre va antes.
    return <div className="flex min-w-0 flex-col-reverse justify-end"><dt className="text-sm text-neutral-600">{label}{note}</dt><dd className="mb-0.5 text-2xl font-bold tracking-tight text-ink tabular-nums">{children}</dd></div>;
}

function Income({ label, revenue }: { label: string; revenue: RevenueEstimate }) {
    return <Figure label={label} note={revenue.missingPrices > 0 && <span className="mt-1 block text-xs text-warning-800">{revenue.missingPrices === 1 ? t("Falta el precio de 1 cita") : t("Faltan los precios de {missingPrices} citas", { missingPrices: revenue.missingPrices })}</span>}>
        {revenue.totals.length ? revenue.totals.map(total => <span key={total.currency} className="block">{displayMoney(total.amount, total.currency)}</span>)
            : <span className="text-sm tracking-normal">{revenue.bookings ? t("Sin precios registrados") : t("Sin citas confirmadas")}</span>}
    </Figure>;
}

/** `now` no depende de las fechas elegidas; `data` y `error` sí. Sin ninguno de los dos, el período está cargando. */
export default function OwnerStatistics({ insights, now, data, error, period, onPeriod, onRetry }: {
    insights: InsightsState; now: OwnerOverview | null; data?: OwnerOverview; error?: string; period: Period; onPeriod: (period: Period) => void; onRetry: () => void;
}) {
    const [custom, setCustom] = useState(false);
    const periods = statisticsPeriods();
    const start = parseDay(period.from), end = parseDay(period.until);
    const automation = data?.automation;
    // El porcentaje solo dice algo cuando también hay reservas creadas por el negocio.
    const compare = !!automation && automation.percentage !== null && automation.percentage < 100;

    return <div className="min-w-0 space-y-6 [overflow-wrap:anywhere]">
        <PageToolbar label={t("Período")} start={<div className="flex flex-wrap gap-1">
                {[...periods, null].map(item => {
                    const active = item ? !custom && item.from === period.from && item.until === period.until : custom;
                    return <button key={item?.label ?? "custom"} type="button" aria-pressed={active}
                        onClick={() => { setCustom(!item); if (item) onPeriod({ from: item.from, until: item.until }); }}
                        className={panelFilter}>{item?.label ?? t("Otras fechas")}</button>;
                })}
            </div>} end={custom && <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 max-sm:w-full"><Input aria-label={t("Desde")} type="date" value={period.from} onChange={event => onPeriod({ ...period, from: event.target.value })} /><span className="text-sm text-muted">{t("a")}</span><Input aria-label={t("Hasta")} type="date" value={period.until} onChange={event => onPeriod({ ...period, until: event.target.value })} /></div>} />
        <PanelSection id="statistics-period" icon="statistics" tone="petrol" title={t("Resultados del período")} text={start && end && +start <= +end ? rangeText.formatRange(start, end) : t("Elige las fechas.")}>
            {!data ? <div className="min-h-60"><RequestFeedback loading={t("Consultando tu negocio…")} error={error} onRetry={onRetry} /></div> : <>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-4">
                    <Figure label={t("Citas en total")}>{data.counts.reservations}</Figure>
                    <Figure label={t("Canceladas o rechazadas")} note={<CancellationNote data={insights.data} />}>{data.counts.cancelled}</Figure>
                    <Figure label={t("Clientes")}>{data.counts.clients}</Figure>
                    <Figure label={t("Reservas hechas por tus clientes")} note={<>
                        {compare && <span className="mt-1 block text-xs"><strong className="font-semibold text-brand-700">{`${data.automation.percentage}%`}</strong> {t("de {count} reservas", { count: data.automation.measured })}</span>}
                        {data.automation.unknown > 0 && <span className="mt-1 block text-xs">{data.automation.unknown === 1 ? t("Sin contar 1 antigua") : t("Sin contar {count} antiguas", { count: data.automation.unknown })}</span>}
                    </>}>{data.automation.autonomous}</Figure>
                </dl>
                {data.sources.some(item => item.source) && <><h3 id="statistics-sources" className="mt-5 border-t border-line pt-4 font-semibold text-ink">{t("Por dónde llegaron")}</h3>
                    <ul aria-labelledby="statistics-sources" className="mt-2 grid gap-x-8 gap-y-1 sm:grid-cols-2">{data.sources.map(({ source, count }) => <li key={source ?? "unknown"} className="flex min-h-9 items-center gap-2 text-sm text-neutral-700">
                        {source ? <AppIcon name={sourceIcons[source]} className="size-4 shrink-0 text-muted" /> : <span aria-hidden="true" className="size-4 shrink-0" />}<span className="min-w-0 flex-1">{source ? bookingSources[source] : t("Sin origen indicado")}</span><span className="font-semibold text-ink tabular-nums">{count}</span></li>)}</ul></>}
                <TopServices insights={insights} />
                <h3 className="mt-5 border-t border-line pt-4 font-semibold text-ink">{t("Últimas reservas recibidas")}</h3>
                {data.activity.length ? <ul className="mt-1 divide-y divide-line">{data.activity.map(item => {
                    const look = toneFor(item.status);
                    return <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm">
                        <span className="min-w-0 flex-1 basis-40 font-medium text-ink">{item.service}</span>
                        <time dateTime={item.createdAt} className="text-neutral-600">{formatAppointment(item.createdAt)}</time>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium sm:min-w-24 sm:text-center ${look.chip}`}>{look.label}</span>
                    </li>;
                })}</ul> : <p className="mt-1 text-sm text-neutral-600">{t("No se hicieron reservas en estas fechas.")}</p>}
            </>}
        </PanelSection>

        <section aria-labelledby="statistics-now" className="space-y-4">
            <div>
                <h2 id="statistics-now" className="text-lg font-semibold text-ink">{t("Tu negocio en este momento")}</h2>
                <p className="mt-0.5 text-sm text-muted">{t("No cambia con el período que eliges arriba.")}</p>
            </div>
            {now && <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-[2fr_1.5fr_2fr]">
                <PanelSection id="statistics-income" icon="income" tone="green" title={t("Ingresos estimados")} text={t("Según el precio de tus citas.")}>
                    <dl className="grid grid-cols-2 gap-4"><Income label={t("Hoy")} revenue={now.metrics.revenue.today} /><Income label={t("Este mes")} revenue={now.metrics.revenue.month} /></dl>
                </PanelSection>
                <PanelSection id="statistics-appointments" icon="calendar" tone="petrol" title={t("Citas")} text={t("Las que tienes por atender.")}>
                    <dl className="grid grid-cols-2 gap-4"><Figure label={t("Hoy")}>{now.counts.today}</Figure><Figure label={t("Próximas")}>{now.counts.upcoming}</Figure></dl>
                </PanelSection>
                <PanelSection id="statistics-clients" icon="clients" tone="petrol" title={t("Clientes con cita")} text={t("Cada persona cuenta una vez.")} className="md:max-xl:col-span-2">
                    <dl className="grid grid-cols-3 gap-4"><Figure label={t("Hoy")}>{now.metrics.clients.today}</Figure><Figure label={t("Esta semana")}>{now.metrics.clients.week}</Figure><Figure label={t("Este mes")}>{now.metrics.clients.month}</Figure></dl>
                </PanelSection>
            </div>}

            {now && <InsightCards insights={insights} />}
        </section>

        {now && <details className="rounded-card border border-line bg-surface px-5 py-1 text-sm"><summary className="min-h-11 cursor-pointer rounded-lg py-3 font-semibold text-ink focus-visible:outline-2 focus-visible:outline-brand">{t("Cómo se calculan estos números")}</summary>
            <div className="max-w-4xl space-y-2 pb-3 text-neutral-600">
                <p><strong className="font-semibold text-ink">{t("Ingresos estimados:")}</strong> {t("suma del precio guardado al reservar en las citas confirmadas de hoy y de todo el mes, incluidas las futuras. Cada moneda va por separado. Es una estimación, no dinero cobrado ni ganancia neta.")}</p>
                <p><strong className="font-semibold text-ink">{t("Clientes con cita:")}</strong> {t("cada persona cuenta una vez por período, aunque tenga varias citas. Incluye confirmadas y pendientes, no canceladas ni rechazadas. La semana va de lunes a domingo.")}</p>
                <p><strong className="font-semibold text-ink">{t("Horas libres:")}</strong> {t("tiempo que tus clientes todavía pueden reservar. Si varios servicios usan la misma hora, cuenta una sola vez. No incluye bloqueos ni sesiones grupales que ya tienen a alguien.")}</p>
                <p><strong className="font-semibold text-ink">{t("Clientes que no han vuelto:")}</strong> {t("personas con alguna cita confirmada, sin otra desde hace más de 60 días y sin ninguna próxima. No incluye clientes bloqueados. Virtual Buddy no sabe si la persona asistió.")}</p>
                <p><strong className="font-semibold text-ink">{t("Servicios que más dejan:")}</strong> {t("suma del precio guardado en las citas confirmadas del período, incluidas las futuras. No descuenta tus gastos.")}</p>
                <p><strong className="font-semibold text-ink">{t("El período que eliges:")}</strong> {t("las citas y los clientes se cuentan por la fecha de la cita, incluidas las canceladas. Las reservas de tus clientes y las últimas recibidas, por el día en que se hicieron. Las reservas antiguas no indican quién las hizo.")}</p>
                <p><strong className="font-semibold text-ink">{t("Por dónde llegaron:")}</strong> {t("cada cita del período cuenta una sola vez, incluidas las canceladas. Las que agendas tú usan el origen que elegiste.")}</p>
                <h3 className="pt-2 font-semibold text-ink">{t("Lo que todavía no medimos")}</h3>
                <dl className="space-y-2">{now.unavailable.map(metric => <div key={metric.label}><dt className="inline font-medium text-ink">{t(metric.label)}: </dt><dd className="inline">{t(metric.reason)}</dd></div>)}</dl>
            </div></details>}
    </div>;
}
