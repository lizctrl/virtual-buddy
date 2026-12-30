"use client";

import PageLayout, { PageCrumb, PageHeader } from "@/app/components/layout/PageLayout";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import AdminDirectory from "@/app/components/admin/AdminDirectory";
import AdminHome from "@/app/components/admin/AdminHome";
import AdminPayments from "@/app/components/admin/AdminPayments";
import { Empty, formatDate, formText as text, money, Partial, Row, Rows, StatusChip } from "@/app/components/admin/parts";
import PanelSection, { failedNotice } from "@/app/components/dashboard/PanelSection";
import { panelPrimary } from "@/app/components/dashboard/panel-styles";
import AlertIcon from "@/app/components/ui/AlertIcon";
import { confirmAction, runRequest, showSuccess } from "@/app/components/ui/alerts";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import Button from "@/app/components/ui/Button";
import Input from "@/app/components/ui/Input";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import SectionNavigation from "@/app/components/ui/SectionNavigation";
import { apiGet, apiPost } from "@/app/lib/api/client";
import { calendarInstant } from "@/app/lib/calendar";
import { useUrlPlace } from "@/app/lib/url-place";
import type { AdminCommerceAction, AdminCommerceOverview } from "@/app/lib/commerce-types";

const endpoint = "/api/v1/admin/commerce";
const actionLabels: Record<string, string> = { plan: "Plan creado", payment: "Pago registrado", verifyPayment: "Pago comprobado", activate: "Negocio activado", suspend: "Suscripción suspendida", resume: "Suscripción reanudada", cancel: "Suscripción cancelada", revokeOwner: "Acceso al negocio retirado" };
const targetLabels: Record<string, string> = { BUSINESS: "Negocio", PAYMENT: "Pago", PLAN: "Plan" };
const number = (form: FormData, key: string) => Number(form.get(key));
const instant = (form: FormData, key: string) => {
    const value = text(form, key);
    const result = calendarInstant(value.slice(0, 10), value.slice(11, 16));
    result.setUTCSeconds(Number(value.slice(17, 19)) || 0);
    return result.toISOString();
};
type AdminSection = "inicio" | "solicitudes" | "suscripciones" | "operacion" | "planes" | "auditoria";
/** El nombre de cada sección en la dirección. */
const adminPlaces: Record<AdminSection, string> = { inicio: "inicio", solicitudes: "solicitudes", suscripciones: "pagos", operacion: "negocios", planes: "planes", auditoria: "historial" };
const done: Record<AdminCommerceAction["action"], string> = {
    plan: "¡Plan creado correctamente!", payment: "¡Pago registrado correctamente!", verifyPayment: "¡Pago comprobado correctamente!", activate: "¡Negocio activado correctamente!",
    suspend: "¡Suscripción suspendida correctamente!", resume: "¡Suscripción reanudada correctamente!", cancel: "¡Suscripción cancelada correctamente!", revokeOwner: "¡Acceso retirado correctamente!"
};

export default function AdminPage() {
    const [data, setData] = useState<AdminCommerceOverview | null>(null);
    const [failure, setFailure] = useState<{ message: string; denied: boolean } | null>(null);
    const [version, setVersion] = useState(0);
    const [section, setSection] = useUrlPlace<AdminSection>("seccion", adminPlaces, "inicio");
    const [busy, setBusy] = useState(false);
    // La referencia bloquea un segundo clic de inmediato; busy también actualiza los botones en pantalla.
    const mutating = useRef(false);
    // Conservamos la clave del mismo intento de pago para poder reintentarlo sin duplicarlo en el servidor.
    const paymentAttempt = useRef<{ payload: string; key: string } | null>(null);
    const [period, setPeriod] = useState({ from: "", to: "" });
    const [actionError, setActionError] = useState("");
    useEffect(() => {
        // Si cambian los filtros o salimos de la pantalla, no aplicamos una respuesta que llegue tarde.
        let current = true;
        apiGet<AdminCommerceOverview>(endpoint + (period.from || period.to ? `?${new URLSearchParams(Object.entries(period).filter(([, value]) => value))}` : "")).then(result => {
            if (!current) return;
            if (result.ok) { setData(result.data); setFailure(null); }
            else { setData(null); setFailure({ message: result.message, denied: result.status === 401 || result.status === 403 }); }
        });
        return () => { current = false; };
    }, [version, period]);

    async function mutate(action: AdminCommerceAction, question?: { title: string; text: string }) {
        if (mutating.current) return;
        mutating.current = true; setBusy(true); setActionError("");
        try {
            const request = () => apiPost<unknown>(endpoint, action);
            const labels = { busy: "Guardando cambios…", failed: "No pudimos guardar el cambio" };
            const result = question ? await confirmAction({ ...labels, ...question, action: "Sí, confirmar", cancel: "Volver", danger: ["suspend", "cancel", "revokeOwner"].includes(action.action), request })
                : await runRequest({ ...labels, request });
            if (!result?.ok) return;
            setVersion(value => value + 1);
            setBusy(false);
            await showSuccess({ title: done[action.action], text: "Quedó registrado en el historial." });
        } finally { mutating.current = false; setBusy(false); }
    }
    const confirm = (action: AdminCommerceAction, title: string, text: string) => void mutate(action, { title, text });
    function handlePlan(event: FormEvent<HTMLFormElement>) {
        event.preventDefault(); const form = new FormData(event.currentTarget);
        void mutate({ action: "plan", name: text(form, "name"), amount: text(form, "amount"), currency: text(form, "currency").toUpperCase(), intervalMonths: number(form, "intervalMonths") });
    }
    function handlePayment(event: FormEvent<HTMLFormElement>) {
        event.preventDefault(); if (mutating.current) return; const form = new FormData(event.currentTarget);
        const [kind, id] = text(form, "target").split(":");
        const fields = { action: "payment" as const, ...(kind === "request" ? { requestId: Number(id) } : { businessId: Number(id) }), amount: text(form, "amount"), currency: text(form, "currency").toUpperCase(), method: text(form, "method"), reference: text(form, "reference"), paidAt: instant(form, "paidAt") };
        const payload = JSON.stringify(fields);
        // Solo generamos otra clave cuando cambian los datos del pago, no por cada clic en Enviar.
        if (paymentAttempt.current?.payload !== payload) paymentAttempt.current = { payload, key: crypto.randomUUID() };
        void mutate({ ...fields, idempotencyKey: paymentAttempt.current.key });
    }
    function handleActivation(event: FormEvent<HTMLFormElement>) {
        event.preventDefault(); if (mutating.current) return; const form = new FormData(event.currentTarget);
        const [kind, id] = text(form, "target").split(":");
        const paymentId = number(form, "paymentId"), periodStart = instant(form, "periodStart"), periodEnd = instant(form, "periodEnd");
        const paid = data?.payments.find(row => row.id === paymentId);
        const target = (kind === "request" ? data?.requests : data?.businesses)?.find(row => row.id === Number(id))?.name ?? "Negocio";
        confirm({ action: "activate", ...(kind === "request" ? { requestId: Number(id) } : { businessId: Number(id) }), paymentId, planId: number(form, "planId"), periodStart, periodEnd }, "¿Activar este negocio?", `${target}: se usará el pago de ${paid ? money(paid.currency, paid.amount) : `#${paymentId}`} y podrá recibir citas nuevas. Período: ${formatDate(periodStart)} al ${formatDate(periodEnd)}`);
    }

    if (failure?.denied) return <section aria-labelledby="admin-denied" className="mx-auto max-w-lg rounded-card border border-line bg-surface p-6 text-center shadow-card">
        <AlertIcon look="warning" small />
        <h1 id="admin-denied" className="mt-4 text-2xl font-bold text-ink">Acceso restringido</h1>
        <p role="alert" className="mt-2 text-base text-neutral-700">Solo puede entrar quien administra Virtual Buddy. {failure.message}</p>
        <Link href="/dashboard" className={`${panelPrimary} mt-5`}>Volver a mi cuenta</Link>
    </section>;
    if (!data) return <RequestFeedback loading="Cargando administración…" error={failure?.message} onRetry={() => { setFailure(null); setVersion(value => value + 1); }} successFocusId="admin-title" />;

    const businessName = (id: number) => data.businesses.find(row => row.id === id)?.name ?? `Negocio #${id}`;
    const userName = (id: number) => { const user = data.users.find(row => row.id === id); return user ? `${user.name} ${user.last_name}`.trim() : `Persona #${id}`; };
    const sections: { id: AdminSection; label: string; icon: AppIconName; text: string; pending?: number }[] = [
        { id: "inicio", label: "Inicio", icon: "panel", text: "Lo pendiente y cómo va la plataforma." },
        { id: "solicitudes", label: "Solicitudes", icon: "reservations", text: "Personas que quieren abrir su negocio.", pending: data.counts.pendingRequests },
        { id: "suscripciones", label: "Pagos", icon: "income", text: "Registra, comprueba y activa, en ese orden.", pending: data.counts.pendingPayments },
        { id: "operacion", label: "Negocios y personas", icon: "business", text: "Quién usa Virtual Buddy." },
        { id: "planes", label: "Planes", icon: "subscription", text: "Lo que paga cada negocio." },
        { id: "auditoria", label: "Historial", icon: "hours", text: "Los cambios hechos desde aquí." }
    ];
    const current = sections.find(item => item.id === section)!;
    function open(next: string) { setSection(next as AdminSection); setActionError(""); }
    return <PageLayout>
        <PageCrumb>{current.label}</PageCrumb>
        <PageHeader id="admin-title" title={section === "inicio" ? "Administración" : current.label} description={current.text}
            secondaryActions={<><p className="text-sm text-muted">{formatDate(data.generatedAt)}</p><Button type="button" variant="secondary" disabled={busy} onClick={() => setVersion(value => value + 1)}>Actualizar</Button></>} />
        <SectionNavigation label="Secciones de administración" activeKey={section}>{sections.map(item => <button key={item.id} type="button" aria-pressed={section === item.id} onClick={() => open(item.id)}
            className="inline-flex min-h-11 items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium aria-pressed:bg-brand-100 aria-pressed:font-semibold focus-visible:outline-2 focus-visible:outline-brand-700">
            <AppIcon name={item.icon} className="size-[18px] shrink-0" /><span className="min-w-0 flex-1">{item.label}</span>
            {!!item.pending && <span className="grid min-w-6 place-items-center rounded-full bg-pending-100 px-1.5 py-0.5 text-xs font-bold text-pending-900 tabular-nums">{item.pending}<span className="sr-only"> por atender</span></span>}
        </button>)}</SectionNavigation>
        {actionError && <p role="alert" className={failedNotice}>{actionError}</p>}
        {section === "inicio" && <AdminHome data={data} period={period} onPeriod={setPeriod} onError={setActionError} onOpen={open} />}
        {section === "suscripciones" && <AdminPayments data={data} busy={busy} businessName={businessName} confirm={confirm} onPayment={handlePayment} onActivation={handleActivation} />}
        {section === "operacion" && <AdminDirectory data={data} busy={busy} businessName={businessName} userName={userName} confirm={confirm} />}
        {section === "solicitudes" && <PanelSection id="admin-requests" icon="reservations" tone="sand" title="Solicitudes de negocio" text="Revisa el pago antes de activar.">
            {data.requests.length ? <Rows>{data.requests.map(row => <Row key={row.id} title={row.name} chip={<StatusChip value={row.status} />}
                action={row.status === "PENDING" && <Button type="button" variant="secondary" onClick={() => open("suscripciones")}>Ir a pagos</Button>}>
                <p>{row.description}</p><p>{userName(row.userId)} · {formatDate(row.createdAt)} · #{row.id}</p></Row>)}</Rows> : <Empty>No hay solicitudes.</Empty>}
            <Partial shown={data.requests.length} total={data.totals.requests} />
        </PanelSection>}
        {section === "planes" && <div className="grid min-w-0 items-start gap-4 xl:grid-cols-2">
            <PanelSection id="admin-plans" icon="subscription" tone="petrol" title="Planes" text="Los que puedes asignar a un negocio.">
                {data.plans.length ? <Rows>{data.plans.map(row => <Row key={row.id} title={row.name} chip={!row.state && <StatusChip value="CANCELLED" label="Inactivo" />}>
                    <p>{money(row.currency, row.amount)} {row.intervalMonths === 1 ? "cada mes" : row.intervalMonths === 12 ? "cada año" : `cada ${row.intervalMonths} meses`}</p></Row>)}</Rows> : <Empty>Todavía no hay planes.</Empty>}
                <Partial shown={data.plans.length} total={data.totals.plans} />
            </PanelSection>
            <PanelSection id="admin-new-plan" icon="add" tone="green" title="Nuevo plan" text="Ponle el precio que ya decidiste.">
                <form method="post" onSubmit={handlePlan}><fieldset disabled={busy} className="min-w-0 space-y-4">
                    <Input name="name" label="Nombre del plan" required maxLength={100} />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]"><Input name="amount" label="Precio" type="number" min="0.01" step="0.01" required /><Input name="currency" label="Moneda" defaultValue="CRC" required minLength={3} maxLength={3} /></div>
                    <Input name="intervalMonths" label="Se paga cada (meses)" type="number" min={1} max={12} step={1} defaultValue={1} required />
                    <Button type="submit" className="w-full sm:w-auto">{busy ? "Guardando…" : "Guardar plan"}</Button>
                </fieldset></form>
            </PanelSection>
        </div>}
        {section === "auditoria" && <PanelSection id="admin-audit" icon="hours" tone="petrol" title="Historial de cambios" text="Quién hizo cada cambio y cuándo.">
            {data.audits.length ? <Rows>{data.audits.map(row => <Row key={row.id} title={actionLabels[row.action] ?? row.action}>
                <p>{row.targetType === "BUSINESS" ? businessName(row.targetId) : `${targetLabels[row.targetType] ?? row.targetType} #${row.targetId}`} · {userName(row.actorId)} · {formatDate(row.createdAt)}</p></Row>)}</Rows> : <Empty>Todavía no hay cambios.</Empty>}
            <Partial shown={data.audits.length} total={data.totals.audits} />
        </PanelSection>}
    </PageLayout>;
}
