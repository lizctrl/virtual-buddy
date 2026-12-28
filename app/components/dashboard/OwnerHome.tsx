"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { apiGet } from "@/app/lib/api/client";
import { formatAppointment } from "@/app/lib/calendar";
import type { OwnerOverview } from "@/app/lib/owner-overview-types";
import OwnerToday, { type OwnerDestination } from "./OwnerToday";
import OwnerStatistics, { statisticsPeriods, type Period } from "./OwnerStatistics";
import { panelSecondary } from "./panel-styles";
import RequestFeedback from "@/app/components/ui/RequestFeedback";

const card = "min-w-0 rounded-card border border-line bg-white shadow-card";
function Panel({ title, detail, children, action, className = "" }: {
    title: string; detail?: string; children: ReactNode; action?: ReactNode; className?: string;
}) {
    return <section className={`${card} p-5 ${className}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0"><h3 className="text-lg font-semibold text-ink">{title}</h3>{detail && <p className="mt-1 text-sm text-muted">{detail}</p>}</div>
            {action}
        </div>
        <div className="mt-4">{children}</div>
    </section>;
}

function PausedNotice() {
    return <p role="status" className="rounded-xl border border-warning-100 bg-warning-50 p-4 text-sm text-warning-950">No se admiten nuevas reservas. Tu historial y las citas existentes se conservan; puedes consultar tu agenda y cancelar una reserva si corresponde.</p>;
}

export default function OwnerHome({ businessId, ownerId, onAction, section = "home" }: {
    businessId: number; ownerId: number; onAction: (section: OwnerDestination) => void;
    section?: "home" | "statistics" | "subscription";
}) {
    const [{ from, until }, setPeriod] = useState<Period>(() => statisticsPeriods()[1]);
    // En pantalla el último día se incluye; la API espera el día siguiente como límite.
    const to = until ? new Date(Date.parse(`${until}T00:00:00Z`) + 86400000).toISOString().slice(0, 10) : "";
    const [retry, setRetry] = useState(0);
    // Refreshes the figures without hiding them: an open appointment stays open.
    const [refresh, setRefresh] = useState(0);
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
    }, [businessId, from, to, key, refresh]);

    const reload = () => setRetry(value => value + 1);
    if (section === "statistics") {
        const now = current?.data ?? (latest?.business.id === businessId ? latest : null);
        return <div className="space-y-4">{now && !now.canAcceptBookings && <PausedNotice />}
            <OwnerStatistics now={now} data={current?.data} error={current?.error} period={{ from, until }} onPeriod={setPeriod} onRetry={reload} /></div>;
    }
    if (!current?.data) return <div className={`${card} p-5`}><RequestFeedback loading="Consultando tu negocio…" error={current?.error} onRetry={reload} /></div>;
    const data = current.data;
    // Un estado ACTIVE también puede pertenecer a un período futuro o vencido.
    const subscriptionStatus = data.business.pilotAccess ? "En etapa de prueba" : !data.subscription ? "Sin suscripción"
        : data.subscription.status === "ACTIVE" && !data.canAcceptBookings
            ? +new Date(data.subscription.periodStart) > +new Date() ? "Aún no vigente" : +new Date(data.subscription.periodEnd) <= +new Date() ? "Vencida" : "No disponible"
            : ({ ACTIVE: "Activa", SUSPENDED: "Suspendida", CANCELLED: "Cancelada" }[data.subscription.status] ?? data.subscription.status);

    const paused = !data.canAcceptBookings && <PausedNotice />;
    if (section === "home") return <div className="space-y-4">{paused}<OwnerToday businessId={businessId} ownerId={ownerId} data={data} onChanged={() => setRefresh(value => value + 1)} onAction={onAction} /></div>;

    return <div className="min-w-0 space-y-6 [overflow-wrap:anywhere]">
        {paused}

        <Panel title={subscriptionStatus} className="max-w-3xl">
            {data.subscription ? <dl className="grid gap-4 sm:grid-cols-2"><div><dt className="text-sm text-muted">Importe contratado</dt><dd className="mt-2 text-xl font-semibold">{data.subscription.currency} {data.subscription.amount} / {data.subscription.intervalMonths} meses</dd></div><div><dt className="text-sm text-muted">Vencimiento</dt><dd className="mt-2 font-semibold">{formatAppointment(data.subscription.periodEnd)}</dd></div></dl> : <p className="text-sm text-muted">{data.business.pilotAccess ? "Tu negocio está en etapa de prueba hasta que el equipo de Virtual Buddy lo revise. Todavía no tiene plan ni precio." : "TI debe verificar el pago y activar el plan. No se habilitan permisos desde esta pantalla."}</p>}
            <Link href="/help" className={`${panelSecondary} mt-4`}>Contactar con soporte</Link>
        </Panel>
    </div>;
}
