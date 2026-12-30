"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/app/lib/api/client";
import { formatAppointment } from "@/app/lib/calendar";
import type { OwnerOverview } from "@/app/lib/owner-overview-types";
import OwnerStatistics, { statisticsPeriods, type Period } from "./OwnerStatistics";
import { useOwnerInsights } from "./OwnerInsights";
import AppIcon from "@/app/components/ui/AppIcon";
import { displayMoney } from "@/app/lib/service-pricing";
import PanelSection, { PublishedChip } from "./PanelSection";
import { panelSecondary } from "./panel-styles";
import { t } from "@/app/lib/i18n";
import RequestFeedback from "@/app/components/ui/RequestFeedback";

const card = "min-w-0 rounded-card border border-line bg-surface shadow-card";
function PausedNotice() {
    return <p role="status" className="rounded-xl border border-warning-100 bg-warning-50 p-4 text-sm text-warning-950">{t("No se admiten nuevas reservas. Tu historial y las citas existentes se conservan; puedes consultar tu agenda y cancelar una reserva si corresponde.")}</p>;
}

/** Estadísticas y Suscripción. Inicio está en home/BusinessDashboard. */
export default function OwnerHome({ businessId, section }: {
    businessId: number; section: "statistics" | "subscription";
}) {
    const [{ from, until }, setPeriod] = useState<Period>(() => statisticsPeriods()[1]);
    // En pantalla el último día se incluye; la API espera el día siguiente como límite.
    const to = until ? new Date(Date.parse(`${until}T00:00:00Z`) + 86400000).toISOString().slice(0, 10) : "";
    const [retry, setRetry] = useState(0);
    // Una consulta anterior no debe llenar las tarjetas de otro negocio o de otro rango.
    const key = `${businessId}:${from}:${to}:${retry}`;
    const [result, setResult] = useState<{ key: string; data?: OwnerOverview; error?: string } | null>(null);
    /** La última respuesta buena: lo que no depende de las fechas sigue a la vista mientras se consultan otras. */
    const [latest, setLatest] = useState<OwnerOverview | null>(null);
    const current = result?.key === key ? result : null;
    useEffect(() => {
        let active = true;
        apiGet<OwnerOverview>(`/api/v1/owner/overview?${new URLSearchParams({ businessId: String(businessId), from, to })}`)
            .then(response => {
                if (!active) return;
                if (response.ok) setLatest(response.data);
                setResult(previous => response.ok ? { key, data: response.data } : previous?.key === key && previous.data ? previous : { key, error: response.message });
            });
        return () => { active = false; };
    }, [businessId, from, to, key]);
    const insights = useOwnerInsights(businessId, from, to, section === "statistics");

    const reload = () => setRetry(value => value + 1);
    if (section === "statistics") {
        const now = current?.data ?? (latest?.business.id === businessId ? latest : null);
        return <div className="space-y-4">{now && !now.canAcceptBookings && <PausedNotice />}
            <OwnerStatistics insights={insights} now={now} data={current?.data} error={current?.error} period={{ from, until }} onPeriod={setPeriod} onRetry={reload} /></div>;
    }
    if (!current?.data) return <div className={`${card} p-5`}><RequestFeedback loading={t("Consultando tu negocio…")} error={current?.error} onRetry={reload} /></div>;
    const data = current.data;
    // Un estado ACTIVE también puede pertenecer a un período futuro o vencido.
    const subscriptionStatus = data.business.pilotAccess ? t("En etapa de prueba") : !data.subscription ? t("Sin suscripción")
        : data.subscription.status === "ACTIVE" && !data.canAcceptBookings
            ? +new Date(data.subscription.periodStart) > +new Date() ? t("Aún no vigente") : +new Date(data.subscription.periodEnd) <= +new Date() ? t("Vencida") : t("No disponible")
            : ({ ACTIVE: t("Activa"), SUSPENDED: t("Suspendida"), CANCELLED: t("Cancelada") }[data.subscription.status] ?? data.subscription.status);

    const paused = !data.canAcceptBookings && <PausedNotice />;

    const { subscription, business } = data;
    return <div className="min-w-0 max-w-3xl space-y-4 [overflow-wrap:anywhere]">
        {paused}
        <PanelSection id="subscription-title" icon="subscription" tone={business.pilotAccess ? "petrol" : data.canAcceptBookings ? "green" : "sand"} title={subscriptionStatus} text={business.name}
            aside={<PublishedChip on={data.canAcceptBookings} yes={t("Recibe reservas")} no={t("Reservas en pausa")} />}>
            {subscription ? <dl className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col-reverse justify-end"><dt className="text-sm text-neutral-600">{subscription.intervalMonths === 1 ? t("Cada mes") : t("Cada {intervalMonths} meses", { intervalMonths: subscription.intervalMonths })}</dt><dd className="mb-0.5 text-2xl font-bold tracking-tight text-ink tabular-nums">{displayMoney(subscription.amount, subscription.currency)}</dd></div>
                <div className="flex flex-col-reverse justify-end"><dt className="text-sm text-neutral-600">{t("Vencimiento")}</dt><dd className="mb-0.5 text-lg font-bold text-ink">{formatAppointment(subscription.periodEnd)}</dd></div>
            </dl> : <p className="text-sm text-neutral-700">{business.pilotAccess ? t("Tu negocio está en etapa de prueba hasta que el equipo de Virtual Buddy lo revise. Todavía no tiene plan ni precio.") : t("El equipo de Virtual Buddy activa tu plan cuando confirma el pago.")}</p>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line pt-4">
                <p className="text-sm text-neutral-600">{t("¿Tienes dudas sobre tu plan?")}</p>
                <Link href="/help" className={panelSecondary}><AppIcon name="help" className="size-4 shrink-0" />{t("Contactar con soporte")}</Link>
            </div>
        </PanelSection>
    </div>;
}
