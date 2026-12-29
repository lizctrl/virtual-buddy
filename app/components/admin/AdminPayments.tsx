import type { FormEvent } from "react";
import type { AdminCommerceOverview } from "@/app/lib/commerce-types";
import PanelSection from "@/app/components/dashboard/PanelSection";
import Button from "@/app/components/ui/Button";
import Input from "@/app/components/ui/Input";
import Select from "@/app/components/ui/Select";
import { type ConfirmAction, Empty, folded, formatDate, formatDay, formText, money, Partial, Row, Rows, StatusChip } from "./parts";

/** Los tres pasos de un cobro, en orden, y debajo cómo quedó cada negocio. */
export default function AdminPayments({ data, busy, businessName, confirm, onPayment, onActivation }: {
    data: AdminCommerceOverview; busy: boolean; businessName: (id: number) => string; confirm: ConfirmAction;
    onPayment: (event: FormEvent<HTMLFormElement>) => void; onActivation: (event: FormEvent<HTMLFormElement>) => void;
}) {
    const targets = [...data.requests.filter(row => row.status === "PENDING").map(row => ({ value: `request:${row.id}`, label: `${row.name} (solicitud #${row.id})` })),
        ...data.businesses.filter(row => row.state).map(row => ({ value: `business:${row.id}`, label: row.name }))];
    const plans = data.plans.filter(row => row.state);
    const available = data.payments.filter(row => row.status === "VERIFIED" && !row.appliedAt);
    const payer = (row: AdminCommerceOverview["payments"][number]) => row.requestId
        ? `${data.requests.find(request => request.id === row.requestId)?.name ?? "Negocio"} (solicitud #${row.requestId})` : businessName(row.businessId!);
    const missing = [!targets.length && "una solicitud o un negocio", !plans.length && "un plan", !available.length && "un pago comprobado"].filter(Boolean);
    return <div className="grid min-w-0 items-start gap-4 xl:grid-cols-2">
        <PanelSection id="admin-pay-1" icon="income" tone="petrol" title="1. Registra el pago" text="Queda pendiente hasta que lo compruebes.">
            {targets.length ? <form method="post" onSubmit={onPayment}><fieldset disabled={busy} className="min-w-0 space-y-4">
                <Select name="target" label="¿Quién pagó?" options={targets} required />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]"><Input name="amount" label="Monto recibido" type="number" min="0.01" step="0.01" required /><Input name="currency" label="Moneda" defaultValue="CRC" minLength={3} maxLength={3} required /></div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Input name="method" label="Método de pago" placeholder="SINPE Móvil" required maxLength={100} /><Input name="reference" label="Número de comprobante" required maxLength={200} /></div>
                <Input name="paidAt" label="Fecha y hora del pago" type="datetime-local" step={1} required />
                <Button type="submit" className="w-full sm:w-auto">{busy ? "Registrando…" : "Registrar pago"}</Button>
            </fieldset></form> : <Empty>Primero debe existir una solicitud o un negocio.</Empty>}
        </PanelSection>
        <PanelSection id="admin-pay-2" icon="success" tone="sand" title="2. Comprueba que llegó" text="Revisa tu cuenta antes de confirmar.">
            {data.payments.length ? <Rows>{[...data.payments].sort((a, b) => Number(b.status === "PENDING") - Number(a.status === "PENDING")).map(row => <Row key={row.id}
                title={money(row.currency, row.amount)} chip={<StatusChip value={row.appliedAt ? "APPLIED" : row.status} />}
                action={row.status === "PENDING" && <Button type="button" variant="secondary" disabled={busy} onClick={event => confirm({ action: "verifyPayment", paymentId: row.id }, "¿Llegó este pago?",
                    `Confirma que recibiste ${money(row.currency, row.amount)}, comprobante ${row.reference}. Todavía no activa el negocio.`, event.currentTarget)}>Comprobar pago</Button>}>
                <p>{payer(row)}</p><p>{row.method} · {row.reference} · {formatDate(row.paidAt)}</p>
            </Row>)}</Rows> : <Empty>Todavía no hay pagos.</Empty>}
            <Partial shown={data.payments.length} total={data.totals.payments} />
        </PanelSection>
        <PanelSection id="admin-pay-3" icon="subscription" tone="green" title="3. Activa o renueva" text="Usa un pago ya comprobado.">
            {missing.length ? <Empty>Para activar te falta {new Intl.ListFormat("es").format(missing as string[])}.</Empty> : <form method="post" onSubmit={onActivation}><fieldset disabled={busy} className="min-w-0 space-y-4">
                <Select name="target" label="Negocio" options={targets} required />
                <Select name="planId" label="Plan" options={plans.map(row => ({ value: row.id, label: `${row.name} · ${money(row.currency, row.amount)}` }))} required />
                <Select name="paymentId" label="Pago comprobado" options={available.map(row => ({ value: row.id, label: `${money(row.currency, row.amount)} · ${payer(row)} · ${row.reference}` }))} required />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Input name="periodStart" label="Empieza" type="datetime-local" step={1} required /><Input name="periodEnd" label="Termina" type="datetime-local" step={1} required /></div>
                <p className="text-sm text-neutral-600">En hora de Costa Rica. El período debe durar lo mismo que el plan. Para renovar antes de que venza, usa el mismo plan y empieza justo cuando termina el actual.</p>
                <Button type="submit" className="w-full sm:w-auto">Revisar y activar</Button>
            </fieldset></form>}
        </PanelSection>
        <PanelSection id="admin-subscriptions" icon="business" tone="petrol" title="Suscripciones" text="Si una vence, el negocio no recibe citas nuevas.">
            {data.subscriptions.length ? <Rows>{data.subscriptions.map(row => {
                const expired = row.status === "ACTIVE" && new Date(row.periodEnd) <= new Date(data.generatedAt);
                return <li key={row.id} className="min-w-0 py-4">
                    <h3 className="flex flex-wrap items-center gap-2 text-base font-semibold text-ink"><span className="min-w-0 [overflow-wrap:anywhere]">{businessName(row.businessId)}</span><StatusChip value={expired ? "EXPIRED" : row.status} /></h3>
                    <p className="mt-0.5 text-sm text-neutral-600">{money(row.currency, row.amount)} · {expired ? "Venció" : "Hasta"} el {formatDay(row.periodEnd)}</p>
                    <details><summary className={folded}>Cambiar suscripción</summary><SubscriptionActions name={businessName(row.businessId)} businessId={row.businessId} busy={busy} onConfirm={confirm} /></details>
                </li>;
            })}</Rows> : <Empty>Todavía no hay suscripciones.</Empty>}
            <Partial shown={data.subscriptions.length} total={data.totals.subscriptions} />
        </PanelSection>
    </div>;
}

const changes = {
    suspend: { label: "Suspender", title: "¿Suspender la suscripción?" }, resume: { label: "Reanudar (si el período pagado sigue vigente)", title: "¿Reanudar la suscripción?" },
    cancel: { label: "Cancelar suscripción", title: "¿Cancelar la suscripción?" }, revokeOwner: { label: "Quitar el acceso al negocio", title: "¿Quitar el acceso al negocio?" }
};
function SubscriptionActions({ name, businessId, busy, onConfirm }: { name: string; businessId: number; busy: boolean; onConfirm: ConfirmAction }) {
    return <form method="post" onSubmit={event => {
        event.preventDefault();
        const form = new FormData(event.currentTarget), action = formText(form, "action") as keyof typeof changes, reason = formText(form, "reason");
        onConfirm({ action, businessId, reason }, changes[action].title, `Negocio: ${name}. Motivo: ${reason}. Sus datos y las citas que ya tiene se conservan.`, document.activeElement as HTMLElement);
    }}><fieldset disabled={busy} className="min-w-0 space-y-3 rounded-xl bg-canvas p-3">
        <Select name="action" label="Cambio" aria-label={`Cambio para ${name}`} options={Object.entries(changes).map(([value, change]) => ({ value, label: change.label }))} />
        <Input name="reason" label="Motivo" aria-label={`Motivo para ${name}`} required maxLength={500} />
        <Button type="submit" variant="secondary">Revisar cambio</Button>
    </fieldset></form>;
}
