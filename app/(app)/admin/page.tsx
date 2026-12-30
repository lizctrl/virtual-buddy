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
import { t } from "@/app/lib/i18n";
import type { AdminCommerceAction, AdminCommerceOverview } from "@/app/lib/commerce-types";

const endpoint = "/api/v1/admin/commerce";
const actionLabels: Record<string, string> = { get plan() { return t("Plan creado"); }, get payment() { return t("Pago registrado"); }, get verifyPayment() { return t("Pago comprobado"); }, get activate() { return t("Negocio activado"); }, get suspend() { return t("Suscripción suspendida"); }, get resume() { return t("Suscripción reanudada"); }, get cancel() { return t("Suscripción cancelada"); }, get revokeOwner() { return t("Acceso al negocio retirado"); } };
const targetLabels: Record<string, string> = { get BUSINESS() { return t("Negocio"); }, get PAYMENT() { return t("Pago"); }, get PLAN() { return t("Plan"); } };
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
    get plan() { return t("¡Plan creado correctamente!"); }, get payment() { return t("¡Pago registrado correctamente!"); }, get verifyPayment() { return t("¡Pago comprobado correctamente!"); }, get activate() { return t("¡Negocio activado correctamente!"); },
    get suspend() { return t("¡Suscripción suspendida correctamente!"); }, get resume() { return t("¡Suscripción reanudada correctamente!"); }, get cancel() { return t("¡Suscripción cancelada correctamente!"); }, get revokeOwner() { return t("¡Acceso retirado correctamente!"); }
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
            const labels = { busy: t("Guardando cambios…"), failed: t("No pudimos guardar el cambio") };
            const result = question ? await confirmAction({ ...labels, ...question, action: t("Sí, confirmar"), cancel: t("Volver"), danger: ["suspend", "cancel", "revokeOwner"].includes(action.action), request })
                : await runRequest({ ...labels, request });
            if (!result?.ok) return;
            setVersion(value => value + 1);
            setBusy(false);
            await showSuccess({ title: done[action.action], text: t("Quedó registrado en el historial.") });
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
        const target = (kind === "request" ? data?.requests : data?.businesses)?.find(row => row.id === Number(id))?.name ?? t("Negocio");
        confirm({ action: "activate", ...(kind === "request" ? { requestId: Number(id) } : { businessId: Number(id) }), paymentId, planId: number(form, "planId"), periodStart, periodEnd }, t("¿Activar este negocio?"), t("{target}: se usará el pago de {currency} y podrá recibir citas nuevas. Período: {periodStart} al {periodEnd}", { target, currency: paid ? money(paid.currency, paid.amount) : `#${paymentId}`, periodStart: formatDate(periodStart), periodEnd: formatDate(periodEnd) }));
    }

    if (failure?.denied) return <section aria-labelledby="admin-denied" className="mx-auto max-w-lg rounded-card border border-line bg-surface p-6 text-center shadow-card">
        <AlertIcon look="warning" small />
        <h1 id="admin-denied" className="mt-4 text-2xl font-bold text-ink">{t("Acceso restringido")}</h1>
        <p role="alert" className="mt-2 text-base text-neutral-700">{t("Solo puede entrar quien administra Virtual Buddy.")} {failure.message}</p>
        <Link href="/dashboard" className={`${panelPrimary} mt-5`}>{t("Volver a mi cuenta")}</Link>
    </section>;
    if (!data) return <RequestFeedback loading={t("Cargando administración…")} error={failure?.message} onRetry={() => { setFailure(null); setVersion(value => value + 1); }} successFocusId="admin-title" />;

    const businessName = (id: number) => data.businesses.find(row => row.id === id)?.name ?? t("Negocio #{id}", { id });
    const userName = (id: number) => { const user = data.users.find(row => row.id === id); return user ? `${user.name} ${user.last_name}`.trim() : t("Persona #{id}", { id }); };
    const sections: { id: AdminSection; label: string; icon: AppIconName; text: string; pending?: number }[] = [
        { id: "inicio", label: t("Inicio"), icon: "panel", text: t("Lo pendiente y cómo va la plataforma.") },
        { id: "solicitudes", label: t("Solicitudes"), icon: "reservations", text: t("Personas que quieren abrir su negocio."), pending: data.counts.pendingRequests },
        { id: "suscripciones", label: t("Pagos"), icon: "income", text: t("Registra, comprueba y activa, en ese orden."), pending: data.counts.pendingPayments },
        { id: "operacion", label: t("Negocios y personas"), icon: "business", text: t("Quién usa Virtual Buddy.") },
        { id: "planes", label: t("Planes"), icon: "subscription", text: t("Lo que paga cada negocio.") },
        { id: "auditoria", label: t("Historial"), icon: "hours", text: t("Los cambios hechos desde aquí.") }
    ];
    const current = sections.find(item => item.id === section)!;
    function open(next: string) { setSection(next as AdminSection); setActionError(""); }
    return <PageLayout>
        <PageCrumb>{current.label}</PageCrumb>
        <PageHeader id="admin-title" title={section === "inicio" ? t("Administración") : current.label} description={current.text}
            secondaryActions={<><p className="text-sm text-muted">{formatDate(data.generatedAt)}</p><Button type="button" variant="secondary" disabled={busy} onClick={() => setVersion(value => value + 1)}>{t("Actualizar")}</Button></>} />
        <SectionNavigation label={t("Secciones de administración")} activeKey={section}>{sections.map(item => <button key={item.id} type="button" aria-pressed={section === item.id} onClick={() => open(item.id)}
            className="inline-flex min-h-11 items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium aria-pressed:bg-brand-100 aria-pressed:font-semibold focus-visible:outline-2 focus-visible:outline-brand-700">
            <AppIcon name={item.icon} className="size-[18px] shrink-0" /><span className="min-w-0 flex-1">{item.label}</span>
            {!!item.pending && <span className="grid min-w-6 place-items-center rounded-full bg-pending-100 px-1.5 py-0.5 text-xs font-bold text-pending-900 tabular-nums">{item.pending}<span className="sr-only"> {t("por atender")}</span></span>}
        </button>)}</SectionNavigation>
        {actionError && <p role="alert" className={failedNotice}>{actionError}</p>}
        {section === "inicio" && <AdminHome data={data} period={period} onPeriod={setPeriod} onError={setActionError} onOpen={open} />}
        {section === "suscripciones" && <AdminPayments data={data} busy={busy} businessName={businessName} confirm={confirm} onPayment={handlePayment} onActivation={handleActivation} />}
        {section === "operacion" && <AdminDirectory data={data} busy={busy} businessName={businessName} userName={userName} confirm={confirm} />}
        {section === "solicitudes" && <PanelSection id="admin-requests" icon="reservations" tone="sand" title={t("Solicitudes de negocio")} text={t("Revisa el pago antes de activar.")}>
            {data.requests.length ? <Rows>{data.requests.map(row => <Row key={row.id} title={row.name} chip={<StatusChip value={row.status} />}
                action={row.status === "PENDING" && <Button type="button" variant="secondary" onClick={() => open("suscripciones")}>{t("Ir a pagos")}</Button>}>
                <p>{row.description}</p><p>{userName(row.userId)} · {formatDate(row.createdAt)} · #{row.id}</p></Row>)}</Rows> : <Empty>{t("No hay solicitudes.")}</Empty>}
            <Partial shown={data.requests.length} total={data.totals.requests} />
        </PanelSection>}
        {section === "planes" && <div className="grid min-w-0 items-start gap-4 xl:grid-cols-2">
            <PanelSection id="admin-plans" icon="subscription" tone="petrol" title={t("Planes")} text={t("Los que puedes asignar a un negocio.")}>
                {data.plans.length ? <Rows>{data.plans.map(row => <Row key={row.id} title={row.name} chip={!row.state && <StatusChip value="CANCELLED" label={t("Inactivo")} />}>
                    <p>{money(row.currency, row.amount)} {row.intervalMonths === 1 ? t("cada mes") : row.intervalMonths === 12 ? t("cada año") : t("cada {intervalMonths} meses", { intervalMonths: row.intervalMonths })}</p></Row>)}</Rows> : <Empty>{t("Todavía no hay planes.")}</Empty>}
                <Partial shown={data.plans.length} total={data.totals.plans} />
            </PanelSection>
            <PanelSection id="admin-new-plan" icon="add" tone="green" title={t("Nuevo plan")} text={t("Ponle el precio que ya decidiste.")}>
                <form method="post" onSubmit={handlePlan}><fieldset disabled={busy} className="min-w-0 space-y-4">
                    <Input name="name" label={t("Nombre del plan")} required maxLength={100} />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]"><Input name="amount" label={t("Precio")} type="number" min="0.01" step="0.01" required /><Input name="currency" label={t("Moneda")} defaultValue="CRC" required minLength={3} maxLength={3} /></div>
                    <Input name="intervalMonths" label={t("Se paga cada (meses)")} type="number" min={1} max={12} step={1} defaultValue={1} required />
                    <Button type="submit" className="w-full sm:w-auto">{busy ? t("Guardando…") : t("Guardar plan")}</Button>
                </fieldset></form>
            </PanelSection>
        </div>}
        {section === "auditoria" && <PanelSection id="admin-audit" icon="hours" tone="petrol" title={t("Historial de cambios")} text={t("Quién hizo cada cambio y cuándo.")}>
            {data.audits.length ? <Rows>{data.audits.map(row => <Row key={row.id} title={actionLabels[row.action] ?? row.action}>
                <p>{row.targetType === "BUSINESS" ? businessName(row.targetId) : `${targetLabels[row.targetType] ?? row.targetType} #${row.targetId}`} · {userName(row.actorId)} · {formatDate(row.createdAt)}</p></Row>)}</Rows> : <Empty>{t("Todavía no hay cambios.")}</Empty>}
            <Partial shown={data.audits.length} total={data.totals.audits} />
        </PanelSection>}
    </PageLayout>;
}
