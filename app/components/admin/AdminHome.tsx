import type { FormEvent } from "react";
import type { AdminCommerceOverview } from "@/app/lib/commerce-types";
import PanelSection from "@/app/components/dashboard/PanelSection";
import Button from "@/app/components/ui/Button";
import Input from "@/app/components/ui/Input";
import AppIcon from "@/app/components/ui/AppIcon";
import { dateFormat, t } from "@/app/lib/i18n";
import { Empty, folded, formText, money } from "./parts";

export default function AdminHome({ data, period, onPeriod, onError, onOpen }: {
    data: AdminCommerceOverview; period: { from: string; to: string }; onPeriod: (period: { from: string; to: string }) => void;
    onError: (message: string) => void; onOpen: (section: string) => void;
}) {
    const { counts } = data;
    const tasks = [
        { one: t("solicitud de negocio"), many: t("solicitudes de negocio"), value: counts.pendingRequests, target: "solicitudes" },
        { one: t("pago por comprobar"), many: t("pagos por comprobar"), value: counts.pendingPayments, target: "suscripciones" },
        { one: t("suscripción vencida"), many: t("suscripciones vencidas"), value: counts.expiredSubscriptions, target: "suscripciones" },
        { one: t("suscripción por renovar"), many: t("suscripciones por renovar"), value: counts.upcomingRenewals, target: "suscripciones" }
    ].filter(task => task.value > 0);
    function applyPeriod(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget), from = formText(form, "from"), to = formText(form, "to");
        if (from && to && from >= to) { onError(t("La fecha «Hasta» debe ser posterior a la fecha «Desde».")); return; }
        onError("");
        onPeriod({ from, to });
    }
    return <div className="grid min-w-0 items-start gap-4 xl:grid-cols-2">
        <div className="min-w-0 space-y-4">
            <PanelSection id="admin-tasks" icon="reservations" tone="sand" title={t("Por atender")} text={tasks.length ? t("Toca una para abrirla.") : t("Lo que necesite tu revisión aparece aquí.")}>
                {tasks.length ? <ul className="-my-4 divide-y divide-line sm:-my-5">{tasks.map(task => <li key={task.many}>
                    <button type="button" onClick={() => onOpen(task.target)} className="flex min-h-16 w-full items-center gap-4 rounded-lg text-left hover:text-brand focus-visible:outline-2 focus-visible:outline-brand-700">
                        <strong className="min-w-8 text-2xl font-semibold text-ink tabular-nums">{task.value}</strong>
                        <span className="min-w-0 flex-1 text-base font-medium">{task.value === 1 ? task.one : task.many}</span>
                        <AppIcon name="forward" className="size-5 shrink-0 text-brand" />
                    </button>
                </li>)}</ul> : <p className="flex items-center gap-2 text-base font-semibold text-ink"><AppIcon name="success" className="size-5 text-success-700" />{t("Todo al día")}</p>}
            </PanelSection>
            <PanelSection id="admin-numbers" icon="statistics" tone="petrol" title={t("La plataforma")} text={t("Cómo está hoy.")}>
                <dl className="-my-4 divide-y divide-line sm:-my-5">{[
                    [t("Negocios activos"), t("{activeBusinesses} de {businesses}", { activeBusinesses: counts.activeBusinesses, businesses: counts.businesses })], [t("Personas con cuenta"), counts.users],
                    [t("Personas que administran negocios"), counts.authorizedOwners], [period.from || period.to ? t("Reservas del período") : t("Reservas"), counts.reservations]
                ].map(([name, value]) => <div key={name} className="flex min-h-13 items-center justify-between gap-4 py-2">
                    <dt className="text-base text-neutral-700">{name}</dt><dd className="shrink-0 text-lg font-semibold text-ink tabular-nums">{value}</dd>
                </div>)}</dl>
            </PanelSection>
        </div>
        <PanelSection id="admin-income" icon="income" tone="green" title={t("Ingresos de Virtual Buddy")} text={t("Lo que pagan los negocios por su plan.")}>
            {data.recurring.length ? <div className="space-y-6">{data.recurring.map(row => <section key={row.currency} aria-labelledby={`income-${row.currency}`}>
                <h3 id={`income-${row.currency}`} className="text-sm font-semibold text-neutral-600">{row.currency === "CRC" ? t("Colones") : row.currency === "USD" ? t("Dólares") : row.currency}</h3>
                <dl className="mt-1 grid gap-3 sm:grid-cols-3">{[
                    [t("Al mes"), row.mrr], [t("Al año"), row.arr], [period.from || period.to ? t("Cobrado en el período") : t("Cobrado en total"), row.collected]
                ].map(([name, value]) => <div key={name} className="min-w-0"><dt className="text-sm text-neutral-600">{name}</dt><dd className="text-xl font-semibold text-ink tabular-nums [overflow-wrap:anywhere]">{money(row.currency, value)}</dd></div>)}</dl>
                <CashTrend data={data} currency={row.currency} />
            </section>)}</div> : <Empty>{t("Todavía no hay ingresos. Crea un plan y registra el primer pago.")}</Empty>}
            <details className="mt-4 border-t border-line pt-1"><summary className={folded}>{t("Ver otras fechas")}</summary>
                <form method="post" onSubmit={applyPeriod} aria-label={t("Período de actividad")} className="pb-2">
                    <p className="mb-3 text-sm text-neutral-600">{t("Cambia lo cobrado y las reservas. Los días empiezan a medianoche UTC (6:00 p. m. del día anterior en Costa Rica).")}</p>
                    <div className="flex flex-wrap items-end gap-3"><Input name="from" label={t("Desde")} type="date" defaultValue={period.from} /><Input name="to" label={t("Hasta (sin incluir ese día)")} type="date" defaultValue={period.to} /><Button type="submit" variant="secondary">{t("Aplicar fechas")}</Button></div>
                </form></details>
            <details><summary className={folded}>{t("Cómo se calcula")}</summary><p className="pb-2 text-sm leading-relaxed text-neutral-600">{t("«Al mes» es el MRR y «Al año», el ARR.")} {t(data.methodology)}</p></details>
        </PanelSection>
    </div>;
}

function CashTrend({ data, currency }: { data: AdminCommerceOverview; currency: string }) {
    const current = new Date(data.generatedAt);
    const rows = Array.from({ length: 6 }, (_, index) => {
        const month = new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() - 5 + index, 1)).toISOString().slice(0, 7);
        return { month, collected: data.cashTrend.find(row => row.month === month && row.currency === currency)?.collected ?? "0.00" };
    });
    const maximum = Math.max(...rows.map(row => Number(row.collected)), 1);
    const monthLabel = dateFormat({ month: "short", year: "numeric", timeZone: "UTC" });
    return <table className="mt-4 w-full text-left text-sm">
        <caption className="pb-1 text-left text-sm font-semibold text-neutral-600">{t("Cobrado por mes")} <span className="sr-only">{t("en {currency}", { currency })}</span></caption>
        <thead className="sr-only"><tr><th scope="col">{t("Mes")}</th><th scope="col">{t("Cobrado")}</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.month}>
            <th scope="row" className="w-20 py-1.5 sm:w-24 font-normal whitespace-nowrap text-neutral-600">{monthLabel.format(new Date(`${row.month}-01T00:00:00Z`))}</th>
            <td className="py-1.5"><span className="flex items-center gap-3">
                <span aria-hidden="true" className="h-2 min-w-0 flex-1 rounded-full bg-brand-50"><span className="block h-2 rounded-full bg-brand" style={{ width: `${Math.max(0, Math.min(100, Number(row.collected) / maximum * 100))}%` }} /></span>
                <span className="min-w-18 shrink-0 sm:w-28 text-right font-semibold text-ink tabular-nums">{money(currency, row.collected)}</span></span></td>
        </tr>)}</tbody>
    </table>;
}
