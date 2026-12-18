"use client";

import SectionNavigation from "@/app/components/ui/SectionNavigation";
import Link from "next/link";
import AppIcon from "@/app/components/ui/AppIcon";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { apiGet, apiPost } from "@/app/lib/api/client";
import type { AdminCommerceAction, AdminCommerceOverview } from "@/app/lib/commerce-types";
import Button from "@/app/components/ui/Button";
import Input from "@/app/components/ui/Input";
import Select from "@/app/components/ui/Select";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import { calendarInstant } from "@/app/lib/calendar";
import { trapDialogFocus } from "@/app/components/ui/dialog-keyboard";

const endpoint = "/api/v1/admin/commerce";
const date = (value: string) => new Intl.DateTimeFormat("es-CR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Costa_Rica" }).format(new Date(value));
const money = (currency: string, amount: string) => `${currency} ${amount}`;
const statusLabels: Record<string, string> = { PENDING: "Pendiente", VERIFIED: "Verificado", ACTIVE: "Activa", SUSPENDED: "Suspendida", CANCELLED: "Cancelada", APPROVED: "Aprobada", REJECTED: "Rechazada", REVOKED: "Revocado" };
const actionLabels: Record<string, string> = { plan: "Plan creado", payment: "Pago registrado", verifyPayment: "Pago verificado", activate: "Acceso comercial activado", suspend: "Suscripción suspendida", resume: "Suscripción reanudada", cancel: "Suscripción cancelada", revokeOwner: "Acceso de owner revocado" };
const targetLabels: Record<string, string> = { BUSINESS: "Negocio", PAYMENT: "Pago", PLAN: "Plan" };
const status = (value: string) => statusLabels[value] ?? value;
const number = (form: FormData, key: string) => Number(form.get(key));
const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const instant = (form: FormData, key: string) => {
    const value = text(form, key);
    const result = calendarInstant(value.slice(0, 10), value.slice(11, 16));
    result.setUTCSeconds(Number(value.slice(17, 19)) || 0);
    return result.toISOString();
};
type Confirmation = { title: string; detail: string; action: AdminCommerceAction; trigger: HTMLElement | null };

function Panel({ title, detail, children }: { title: string; detail?: string; children: ReactNode }) {
    return <section className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5"><h2 className="text-lg font-semibold text-ink">{title}</h2>{detail && <p className="mt-1 text-sm leading-relaxed text-muted">{detail}</p>}<div className="mt-4">{children}</div></section>;
}
function Empty({ children }: { children: ReactNode }) { return <p className="rounded-xl bg-canvas p-4 text-sm text-muted">{children}</p>; }

export default function AdminPage() {
    const [data, setData] = useState<AdminCommerceOverview | null>(null);
    const [failure, setFailure] = useState<{ message: string; denied: boolean } | null>(null);
    const [version, setVersion] = useState(0);
    const [section, setSection] = useState("inicio");
    const [busy, setBusy] = useState(false);
    // La referencia bloquea un segundo clic de inmediato; busy también actualiza los botones en pantalla.
    const mutating = useRef(false);
    // Conservamos la clave del mismo intento de pago para poder reintentarlo sin duplicarlo en el servidor.
    const paymentAttempt = useRef<{ payload: string; key: string } | null>(null);
    const [period, setPeriod] = useState({ from: "", to: "" });
    const [notice, setNotice] = useState("");
    const [actionError, setActionError] = useState("");
    const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
    const noticeRef = useRef<HTMLParagraphElement>(null);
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
    useEffect(() => { if (notice) noticeRef.current?.focus(); }, [notice]);

    async function mutate(action: AdminCommerceAction, close = false) {
        if (mutating.current) return;
        mutating.current = true; setBusy(true); setActionError(""); setNotice("");
        try {
            const result = await apiPost<unknown>(endpoint, action);
            if (!result.ok) { setActionError(result.message); return; }
            if (close) setConfirmation(null);
            setNotice(result.message || "Cambio registrado correctamente.");
            setVersion(value => value + 1);
        } finally { mutating.current = false; setBusy(false); }
    }
    function confirm(action: AdminCommerceAction, title: string, detail: string, trigger: HTMLElement) {
        setActionError(""); setConfirmation({ action, title, detail, trigger });
    }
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
        confirm({ action: "activate", ...(kind === "request" ? { requestId: Number(id) } : { businessId: Number(id) }), paymentId: number(form, "paymentId"), planId: number(form, "planId"), periodStart: instant(form, "periodStart"), periodEnd: instant(form, "periodEnd") }, "Activar acceso comercial", `Se aplicará el pago #${number(form, "paymentId")} verificado al ${kind === "request" ? "negocio solicitado" : "negocio"} #${id}, con las fechas indicadas. El servidor comprobará importe, moneda y permisos antes de autorizar el acceso.`, document.activeElement as HTMLElement);
    }

    if (failure?.denied) return <section className="mx-auto max-w-xl rounded-card border border-line bg-surface p-8"><p className="text-xs font-semibold uppercase tracking-widest text-brand">Administración de Virtual Buddy</p><h1 className="mt-3 text-2xl font-semibold text-ink">Acceso restringido</h1><p role="alert" className="mt-3 text-sm text-muted">Esta sección requiere autorización de Super Admin. {failure.message}</p><Link href="/dashboard" className="mt-5 inline-flex min-h-11 items-center font-semibold text-brand">Volver a mi cuenta →</Link></section>;
    if (!data) return <RequestFeedback loading="Cargando administración…" error={failure?.message} onRetry={() => { setFailure(null); setVersion(value => value + 1); }} successFocusId="admin-title" />;

    const pendingRequests = data.requests.filter(row => row.status === "PENDING");
    const verifiedPayments = data.payments.filter(row => row.status === "VERIFIED" && !row.appliedAt);
    const businessName = (id: number) => data.businesses.find(row => row.id === id)?.name ?? `Negocio #${id}`;
    const userName = (id: number) => { const user = data.users.find(row => row.id === id); return user ? `${user.name} ${user.last_name}`.trim() : `Usuario #${id}`; };
    const targets = [...pendingRequests.map(row => ({ value: `request:${row.id}`, label: `Solicitud #${row.id} · ${row.name}` })), ...data.businesses.filter(row => row.state).map(row => ({ value: `business:${row.id}`, label: businessName(row.id) }))];
    const activePlans = data.plans.filter(row => row.state);
    const sections = [{ id: "inicio", label: "Inicio" }, { id: "operacion", label: "Negocios, usuarios y owners" }, { id: "solicitudes", label: "Solicitudes" }, { id: "suscripciones", label: "Suscripciones y pagos" }, { id: "planes", label: "Planes" }, { id: "auditoria", label: "Auditoría" }];
    return <div className="mx-auto min-w-0 max-w-[90rem] space-y-5 rounded-card border border-white bg-[#F5F9F8] p-3 [overflow-wrap:anywhere] sm:p-5 xl:p-6">
        <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-widest text-brand">Administración de la plataforma</p><h1 id="admin-title" tabIndex={-1} className="mt-2 text-3xl font-semibold tracking-tight text-ink">Virtual Buddy, en perspectiva</h1><p className="mt-2 text-sm text-muted">Operación y suscripciones · Actualizado {date(data.generatedAt)}</p></div><Button type="button" variant="secondary" disabled={busy} onClick={() => setVersion(value => value + 1)}>Actualizar datos</Button></header>
        <SectionNavigation label="Secciones de administración" activeKey={section} className="shadow-card">{sections.map(item => <button key={item.id} type="button" aria-pressed={section === item.id} onClick={() => setSection(item.id)} className={`min-h-11 rounded-control px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-brand ${section === item.id ? "bg-brand-100 text-brand-800" : "bg-white text-muted hover:bg-neutral-50"}`}>{item.label}</button>)}<Link href="/help" className="inline-flex min-h-11 items-center px-3 text-sm text-brand">Soporte</Link><Link href="/profile" className="inline-flex min-h-11 items-center px-3 text-sm text-brand">Mi cuenta</Link></SectionNavigation>
        {notice && <p ref={noticeRef} tabIndex={-1} role="status" className="rounded-xl bg-success-50 p-4 text-sm text-success-900">{notice}</p>}
        {actionError && !confirmation && <p role="alert" className="rounded-xl bg-danger-50 p-4 text-sm text-danger-900">{actionError}</p>}
        {section === "inicio" && <>
            <dl aria-label="Resumen de la plataforma" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{[{ name: "Negocios registrados", value: data.counts.businesses, tone: "bg-brand-50 text-brand-700" }, { name: "Negocios activos", value: data.counts.activeBusinesses, tone: "bg-success-50 text-success-700" }, { name: "Usuarios registrados", value: data.counts.users, tone: "bg-brand-50 text-brand-700" }, { name: "Owners autorizados", value: data.counts.authorizedOwners, tone: "bg-warning-50 text-warning-700" }, { name: "Reservas registradas", value: data.counts.reservations, tone: "bg-danger-50 text-danger-700" }].map(row => <div key={row.name} className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-card"><span className={`mb-4 inline-flex size-10 items-center justify-center rounded-xl ${row.tone}`}><AppIcon name="panel" /></span><dt className="text-xs leading-relaxed text-muted">{row.name}</dt><dd className="mt-2 text-3xl font-semibold tracking-tight text-ink tabular-nums">{row.value}</dd></div>)}</dl>
            <Panel title="Período de actividad" detail="Filtra reservas y cobros por fechas UTC: desde inclusive y hasta exclusive. MRR, ARR y el resto de los indicadores muestran el estado actual."><form method="post" className="flex flex-wrap items-end gap-3" onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); const from = text(form, "from"); const to = text(form, "to"); if (from && to && from >= to) { setActionError("La fecha hasta debe ser posterior a la fecha desde."); return; } setActionError(""); setPeriod({ from, to }); }}><Input name="from" label="Desde (UTC, inclusive)" type="date" defaultValue={period.from} /><Input name="to" label="Hasta (UTC, exclusive)" type="date" defaultValue={period.to} /><Button type="submit" variant="secondary">Aplicar período</Button></form></Panel>
            <p className="text-xs leading-relaxed text-muted">El crecimiento de negocios por fecha aún no está disponible: el registro actual no conserva la fecha de alta del negocio.</p>
            <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,.9fr)_minmax(0,1.4fr)]"><div className="min-w-0 space-y-5">
            <Panel title="Requiere tu atención" detail="Prioriza las operaciones que necesitan revisión humana."><div className="grid gap-3 sm:grid-cols-2">{[{ label: "Solicitudes de activación", value: data.counts.pendingRequests, target: "solicitudes" }, { label: "Pagos por verificar", value: data.counts.pendingPayments, target: "suscripciones" }, { label: "Suscripciones vencidas", value: data.counts.expiredSubscriptions, target: "suscripciones" }, { label: "Próximas renovaciones", value: data.counts.upcomingRenewals, target: "suscripciones" }].map(item => <button key={item.label} type="button" onClick={() => setSection(item.target)} className="min-h-24 rounded-xl border border-brand-100 bg-brand-50/50 p-4 text-left focus-visible:outline-2 focus-visible:outline-brand"><span className="block text-2xl font-semibold text-ink">{item.value}</span><span className="mt-1 block text-sm text-muted">{item.label} →</span></button>)}</div></Panel>
            <Panel title="Ingresos de Virtual Buddy" detail="Suscripciones de la plataforma. Los importes de servicios de los negocios no forman parte de estos indicadores.">{data.recurring.length ? <div className="grid gap-4 md:grid-cols-2">{data.recurring.map(row => <div key={row.currency} className="rounded-xl border border-line p-4"><h3 className="font-semibold text-ink">{row.currency}</h3><dl className="mt-3 space-y-2 text-sm"><div className="flex flex-wrap justify-between gap-2"><dt>MRR</dt><dd className="font-semibold">{money(row.currency, row.mrr)}</dd></div><div className="flex flex-wrap justify-between gap-2"><dt>ARR</dt><dd className="font-semibold">{money(row.currency, row.arr)}</dd></div><div className="flex flex-wrap justify-between gap-2"><dt>Pagos verificados</dt><dd className="font-semibold">{money(row.currency, row.collected)}</dd></div></dl></div>)}</div> : <Empty>Todavía no hay importes para mostrar. Crea un plan autorizado y registra pagos reales para comenzar.</Empty>}</Panel>
            </div><div className="min-w-0"><CashTrend data={data} /></div></div>

        </>}
        {section === "solicitudes" && <Panel title="Solicitudes de negocio" detail={`Mostrando ${data.requests.length} de ${data.totals.requests}. Revisa solicitud y pago antes de activar un owner.`}>{data.requests.length ? <ul className="divide-y divide-line">{data.requests.map(row => <li key={row.id} className="flex flex-wrap items-start justify-between gap-3 py-4"><div className="min-w-0"><h3 className="font-semibold break-words text-ink">{row.name}</h3><p className="mt-1 text-sm break-words text-muted">{row.description}</p><p className="mt-2 text-xs text-muted">Solicitud #{row.id} · {userName(row.userId)} · {date(row.createdAt)}</p></div><span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">{status(row.status)}</span></li>)}</ul> : <Empty>No hay solicitudes de activación.</Empty>}<Button type="button" variant="secondary" className="mt-4" onClick={() => setSection("suscripciones")}>Revisar pagos y activaciones</Button></Panel>}
        {section === "planes" && <div className="grid gap-5 xl:grid-cols-2"><Panel title="Planes comerciales" detail={`Mostrando ${data.plans.length} de ${data.totals.plans}. No hay precios preestablecidos.`}>{data.plans.length ? <ul className="divide-y divide-line">{data.plans.map(row => <li key={row.id} className="py-3"><p className="font-semibold break-words">{row.name}</p><p className="text-sm text-muted">{money(row.currency, row.amount)} · Cada {row.intervalMonths} {row.intervalMonths === 1 ? "mes" : "meses"} · {row.state ? "Activo" : "Inactivo"}</p></li>)}</ul> : <Empty>Aún no se han configurado planes.</Empty>}</Panel><Panel title="Crear plan" detail="Registra únicamente un importe comercial autorizado."><form method="post" onSubmit={handlePlan} className="space-y-4"><fieldset disabled={busy} className="space-y-4"><Input name="name" label="Nombre del plan" required maxLength={100} /><div className="grid gap-3 sm:grid-cols-2"><Input name="amount" label="Importe" type="number" min="0.01" step="0.01" required /><Input name="currency" label="Moneda (código ISO)" placeholder="CRC" required minLength={3} maxLength={3} /></div><Input name="intervalMonths" label="Período de facturación (meses)" type="number" min={1} max={12} step={1} required /><Button type="submit">{busy ? "Guardando…" : "Guardar plan"}</Button></fieldset></form></Panel></div>}
        {section === "suscripciones" && <div className="space-y-5">
            <Panel title="Pagos" detail={`Mostrando ${data.payments.length} de ${data.totals.payments}. Registrar y verificar son operaciones distintas.`}>{data.payments.length ? <ul className="divide-y divide-line">{data.payments.map(row => <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0"><p className="font-semibold">Pago #{row.id} · {money(row.currency, row.amount)}</p><p className="text-sm break-words text-muted">{row.method} · {row.reference} · {date(row.paidAt)}</p><p className="mt-1 text-xs text-muted">{row.requestId ? `Solicitud #${row.requestId}` : `Negocio #${row.businessId}`} · {status(row.status)}{row.appliedAt ? " · Aplicado" : ""}</p></div>{row.status === "PENDING" && <Button type="button" variant="secondary" disabled={busy} onClick={event => confirm({ action: "verifyPayment", paymentId: row.id }, "Verificar pago recibido", `Confirma que comprobaste la recepción de ${money(row.currency, row.amount)}, referencia ${row.reference}. Esto no activa todavía la suscripción.`, event.currentTarget)}>Verificar recepción</Button>}</li>)}</ul> : <Empty>No hay pagos registrados.</Empty>}</Panel>
            <div className="grid gap-5 xl:grid-cols-2"><Panel title="Registrar pago recibido" detail="SINPE Móvil, transferencia u otro método identificado por referencia.">{targets.length ? <form method="post" onSubmit={handlePayment}><fieldset disabled={busy} className="space-y-4"><Select name="target" label="Solicitud o negocio" options={targets} required /><div className="grid gap-3 sm:grid-cols-2"><Input name="amount" label="Importe recibido" type="number" min="0.01" step="0.01" required /><Input name="currency" label="Moneda (código ISO)" placeholder="CRC" minLength={3} maxLength={3} required /></div><Input name="method" label="Método de pago" placeholder="SINPE Móvil o transferencia" required maxLength={100} /><Input name="reference" label="Referencia comprobable" required maxLength={200} /><Input name="paidAt" label="Fecha y hora del pago (hora de Costa Rica)" type="datetime-local" step={1} required /><Button type="submit">{busy ? "Registrando…" : "Registrar como pendiente"}</Button></fieldset></form> : <Empty>Primero debe existir una solicitud o un negocio con suscripción.</Empty>}</Panel>
            <Panel title="Activar o renovar suscripción" detail="Requiere pago verificado sin aplicar y un período completo del plan. Para renovar antes del vencimiento, conserva el mismo plan e inicia exactamente al terminar el período actual. Las fechas se interpretan en Costa Rica.">{targets.length && activePlans.length && verifiedPayments.length ? <form method="post" onSubmit={handleActivation}><fieldset disabled={busy} className="space-y-4"><Select name="target" label="Destino de la activación" options={targets} required /><Select name="planId" label="Plan autorizado" options={activePlans.map(row => ({ value: row.id, label: `${row.name} · ${money(row.currency, row.amount)}` }))} required /><Select name="paymentId" label="Pago verificado" options={verifiedPayments.map(row => ({ value: row.id, label: `#${row.id} · ${money(row.currency, row.amount)} · ${row.reference}` }))} required /><Input name="periodStart" label="Inicio del período (hora de Costa Rica)" type="datetime-local" step={1} required /><Input name="periodEnd" label="Fin del período (hora de Costa Rica)" type="datetime-local" step={1} required /><Button type="submit">Revisar activación</Button></fieldset></form> : <Empty>Para activar necesitas una solicitud o negocio, un plan activo y un pago verificado disponible.</Empty>}</Panel></div>
            <Panel title="Suscripciones" detail={`Mostrando ${data.subscriptions.length} de ${data.totals.subscriptions}. El vencimiento impide nuevas reservas sin eliminar las citas históricas.`}>{data.subscriptions.length ? <ul className="divide-y divide-line">{data.subscriptions.map(row => <li key={row.id} className="flex flex-wrap items-start justify-between gap-3 py-4"><div><h3 className="font-semibold">{businessName(row.businessId)} · {row.status === "ACTIVE" && new Date(row.periodEnd) <= new Date(data.generatedAt) ? "Vencida" : status(row.status)}</h3><p className="mt-1 text-sm text-muted">{money(row.currency, row.amount)} · {date(row.periodStart)} — {date(row.periodEnd)}</p></div><SubscriptionActions businessId={row.businessId} busy={busy} onConfirm={confirm} /></li>)}</ul> : <Empty>No hay suscripciones registradas.</Empty>}</Panel>
        </div>}
        {section === "operacion" && <div className="space-y-5">
            <Panel title="Negocios" detail={`Mostrando ${data.businesses.length} de ${data.totals.businesses}. El estado del negocio y el acceso comercial son condiciones distintas.`}>{data.businesses.length ? <ul className="divide-y divide-line">{data.businesses.map(row => <li key={row.id} className="py-3"><h3 className="break-words font-semibold">{row.name}</h3><p className="mt-1 text-sm text-muted">#{row.id} · {row.ownerId ? userName(row.ownerId) : "Sin owner"} · {row.state ? "Activo" : "Inactivo"}{row.pilotAccess ? " · Acceso piloto" : ""}</p></li>)}</ul> : <Empty>No hay negocios registrados.</Empty>}</Panel>
            <div className="grid gap-5 xl:grid-cols-2"><Panel title="Usuarios" detail={`Mostrando ${data.users.length} de ${data.totals.users}. Solo información mínima para la administración.`}>{data.users.length ? <ul className="divide-y divide-line">{data.users.map(row => <li key={row.id} className="py-3"><p className="break-words font-semibold">{userName(row.id)}</p><p className="text-sm text-muted">#{row.id} · {row.state ? "Cuenta activa" : "Cuenta inactiva"}</p></li>)}</ul> : <Empty>No hay usuarios registrados.</Empty>}</Panel>
            <Panel title="Autorizaciones de owner" detail={`Mostrando ${data.owners.length} de ${data.totals.owners}. Ser cliente no otorga acceso de administración.`}>{data.owners.length ? <ul className="divide-y divide-line">{data.owners.map(row => <li key={`${row.userId}-${row.businessId}`} className="py-3"><p className="break-words font-semibold">{userName(row.userId)}</p><p className="mt-1 break-words text-sm text-muted">{businessName(row.businessId)} · {row.state && !row.revokedAt ? "Autorización activa" : "Autorización revocada"}</p>{row.revokedAt && <p className="text-xs text-muted">Revocada {date(row.revokedAt)}</p>}{row.state && !row.revokedAt && <form method="post" className="mt-3 flex flex-wrap items-end gap-2" onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); confirm({ action: "revokeOwner", businessId: row.businessId, reason: text(form, "reason") }, "Revocar autorización de owner", `Se retirará el acceso comercial de ${userName(row.userId)} en ${businessName(row.businessId)}. Motivo: ${text(form, "reason")}. Se conserva la cuenta personal y su historial.`, document.activeElement as HTMLElement); }}><Input name="reason" label="Motivo de revocación" required maxLength={500} disabled={busy} /><Button type="submit" variant="secondary" disabled={busy}>Revisar revocación</Button></form>}</li>)}</ul> : <Empty>No hay autorizaciones registradas.</Empty>}</Panel></div>
        </div>}
        {section === "auditoria" && <Panel title="Auditoría de acciones comerciales" detail={`Mostrando ${data.audits.length} de ${data.totals.audits}. Trazabilidad registrada por el servidor.`}>{data.audits.length ? <ul className="divide-y divide-line">{data.audits.map(row => <li key={row.id} className="py-3"><p className="break-words font-semibold">{actionLabels[row.action] ?? row.action}</p><p className="mt-1 break-words text-sm text-muted">{userName(row.actorId)} · {targetLabels[row.targetType] ?? row.targetType} #{row.targetId} · {date(row.createdAt)}</p></li>)}</ul> : <Empty>Todavía no hay acciones comerciales registradas.</Empty>}</Panel>}
        {confirmation && <ConfirmChange confirmation={confirmation} busy={busy} error={actionError} onCancel={() => setConfirmation(null)} onConfirm={() => void mutate(confirmation.action, true)} />}
    </div>;
}

function SubscriptionActions({ businessId, busy, onConfirm }: { businessId: number; busy: boolean; onConfirm: (action: AdminCommerceAction, title: string, detail: string, trigger: HTMLElement) => void }) {
    return <form method="post" className="flex max-w-full flex-wrap items-end gap-2" onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget);const action = text(form, "action") as "suspend" | "cancel" | "revokeOwner" | "resume";onConfirm({ action, businessId, reason: text(form, "reason") }, action === "resume" ? "Reanudar suscripción pagada vigente" : action === "revokeOwner" ? "Revocar acceso de owner" : action === "cancel" ? "Cancelar suscripción" : "Suspender suscripción", `Se aplicará al negocio #${businessId}. Motivo: ${text(form, "reason")}. Se conservarán los datos y las citas existentes.`, document.activeElement as HTMLElement); }}><fieldset disabled={busy} className="flex min-w-0 max-w-full flex-wrap items-end gap-2"><Select name="action" aria-label={`Acción para negocio ${businessId}`} options={[{ value: "suspend", label: "Suspender" }, { value: "resume", label: "Reanudar período pagado vigente" }, { value: "cancel", label: "Cancelar suscripción" }, { value: "revokeOwner", label: "Revocar owner" }]} /><Input name="reason" aria-label={`Motivo para negocio ${businessId}`} placeholder="Motivo de la acción" required maxLength={500} /><Button type="submit" variant="secondary">Revisar cambio</Button></fieldset></form>;
}

function ConfirmChange({ confirmation, busy, error, onCancel, onConfirm }: { confirmation: Confirmation; busy: boolean; error: string; onCancel: () => void; onConfirm: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const cancel = useRef<HTMLButtonElement>(null);
    useEffect(() => { dialog.current?.showModal();cancel.current?.focus();return () => { if (confirmation.trigger?.isConnected) confirmation.trigger.focus(); }; }, [confirmation]);
    return <dialog ref={dialog} aria-labelledby="admin-confirm-title" onKeyDown={trapDialogFocus} onCancel={event => { event.preventDefault();if (!busy) onCancel(); }} className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-card border border-line bg-white p-6 text-ink shadow-xl backdrop:bg-neutral-950/30"><h2 id="admin-confirm-title" className="text-xl font-semibold">{confirmation.title}</h2><p className="mt-3 text-sm leading-relaxed text-muted">{confirmation.detail}</p>{error && <p role="alert" className="mt-3 rounded-xl bg-danger-50 p-3 text-sm text-danger-900">{error}</p>}<div className="mt-5 flex flex-wrap gap-2"><button ref={cancel} type="button" disabled={busy} onClick={onCancel} className="min-h-11 rounded-control border border-line px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-brand">Volver sin cambios</button><Button type="button" disabled={busy} onClick={onConfirm}>{busy ? "Guardando…" : "Confirmar cambio"}</Button></div></dialog>;
}

function CashTrend({ data }: { data: AdminCommerceOverview }) {
    const currencies = [...new Set(data.cashTrend.map(row => row.currency))];
    const current = new Date(data.generatedAt);
    const months = Array.from({ length: 6 }, (_, index) => new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() - 5 + index, 1)).toISOString().slice(0, 7));
    const monthLabel = (month: string) => new Intl.DateTimeFormat("es-CR", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
    return <Panel title="Cobros verificados por mes" detail="Últimos seis meses UTC; incluye el mes actual hasta la fecha de actualización. Separados por moneda, sin sumar monedas diferentes.">{currencies.length ? <div className="grid gap-5 lg:grid-cols-2">{currencies.map(currency => {
        const rows = months.map(month => ({ month, collected: data.cashTrend.find(row => row.month === month && row.currency === currency)?.collected ?? "0.00" }));
        const maximum = Math.max(...rows.map(row => Number(row.collected)), 1);
        return <figure key={currency} className="min-w-0 rounded-xl border border-line p-4"><figcaption className="font-semibold text-ink">{currency}</figcaption><table className="mt-3 w-full text-left text-sm"><caption className="sr-only">Cobros verificados por mes en {currency}</caption><thead><tr className="border-b border-line"><th scope="col" className="py-2 font-medium">Mes UTC</th><th scope="col" className="py-2 text-right font-medium">Cobrado</th></tr></thead><tbody>{rows.map(row => <tr key={row.month} className="border-b border-line last:border-0"><th scope="row" className="py-3 font-normal">{monthLabel(row.month)}</th><td className="w-3/5 py-3 pl-3 text-right"><span className="block break-all">{money(currency, row.collected)}</span><span aria-hidden="true" className="mt-1 block h-2 rounded-full bg-brand-soft"><span className="block h-2 rounded-full bg-brand" style={{ width: `${Math.max(0, Math.min(100, Number(row.collected) / maximum * 100))}%` }} /></span></td></tr>)}</tbody></table></figure>;
    })}</div> : <Empty>No hay pagos verificados en los últimos seis meses. El gráfico aparecerá cuando existan cobros reales.</Empty>}<p className="mt-4 text-xs leading-relaxed text-muted">{data.methodology}</p></Panel>;
}
