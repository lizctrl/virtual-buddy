import type { FormEvent } from "react";
import type { AdminCommerceOverview } from "@/app/lib/commerce-types";
import PanelSection from "@/app/components/dashboard/PanelSection";
import Button from "@/app/components/ui/Button";
import Input from "@/app/components/ui/Input";
import Select from "@/app/components/ui/Select";
import { formatLocale, t } from "@/app/lib/i18n";
import { type ConfirmAction, Empty, folded, formatDate, formatDay, formText, money, Partial, Row, Rows, StatusChip } from "./parts";

/** Los tres pasos de un cobro, en orden, y debajo cómo quedó cada negocio. */
export default function AdminPayments({ data, busy, businessName, confirm, onPayment, onActivation }: {
    data: AdminCommerceOverview; busy: boolean; businessName: (id: number) => string; confirm: ConfirmAction;
    onPayment: (event: FormEvent<HTMLFormElement>) => void; onActivation: (event: FormEvent<HTMLFormElement>) => void;
}) {
    const targets = [...data.requests.filter(row => row.status === "PENDING").map(row => ({ value: `request:${row.id}`, label: t("{name} (solicitud #{id})", { name: row.name, id: row.id }) })),
        ...data.businesses.filter(row => row.state).map(row => ({ value: `business:${row.id}`, label: row.name }))];
    const plans = data.plans.filter(row => row.state);
    const available = data.payments.filter(row => row.status === "VERIFIED" && !row.appliedAt);
    const payer = (row: AdminCommerceOverview["payments"][number]) => row.requestId
        ? t("{name} (solicitud #{id})", { name: data.requests.find(request => request.id === row.requestId)?.name ?? t("Negocio"), id: row.requestId }) : businessName(row.businessId!);
    const missing = [!targets.length && t("una solicitud o un negocio"), !plans.length && t("un plan"), !available.length && t("un pago comprobado")].filter(Boolean);
    return <div className="grid min-w-0 items-start gap-4 xl:grid-cols-2">
        <PanelSection id="admin-pay-1" icon="income" tone="petrol" title={t("1. Registra el pago")} text={t("Queda pendiente hasta que lo compruebes.")}>
            {targets.length ? <form method="post" onSubmit={onPayment}><fieldset disabled={busy} className="min-w-0 space-y-4">
                <Select name="target" label={t("¿Quién pagó?")} options={targets} required />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]"><Input name="amount" label={t("Monto recibido")} type="number" min="0.01" step="0.01" required /><Input name="currency" label={t("Moneda")} defaultValue="CRC" minLength={3} maxLength={3} required /></div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Input name="method" label={t("Método de pago")} placeholder={t("SINPE Móvil")} required maxLength={100} /><Input name="reference" label={t("Número de comprobante")} required maxLength={200} /></div>
                <Input name="paidAt" label={t("Fecha y hora del pago")} type="datetime-local" step={1} required />
                <Button type="submit" className="w-full sm:w-auto">{busy ? t("Registrando…") : t("Registrar pago")}</Button>
            </fieldset></form> : <Empty>{t("Primero debe existir una solicitud o un negocio.")}</Empty>}
        </PanelSection>
        <PanelSection id="admin-pay-2" icon="success" tone="sand" title={t("2. Comprueba que llegó")} text={t("Revisa tu cuenta antes de confirmar.")}>
            {data.payments.length ? <Rows>{[...data.payments].sort((a, b) => Number(b.status === "PENDING") - Number(a.status === "PENDING")).map(row => <Row key={row.id}
                title={money(row.currency, row.amount)} chip={<StatusChip value={row.appliedAt ? "APPLIED" : row.status} />}
                action={row.status === "PENDING" && <Button type="button" variant="secondary" disabled={busy} onClick={() => confirm({ action: "verifyPayment", paymentId: row.id }, t("¿Llegó este pago?"),
                    t("Confirma que recibiste {currency}, comprobante {reference}. Todavía no activa el negocio.", { currency: money(row.currency, row.amount), reference: row.reference }))}>{t("Comprobar pago")}</Button>}>
                <p>{payer(row)}</p><p>{row.method} · {row.reference} · {formatDate(row.paidAt)}</p>
            </Row>)}</Rows> : <Empty>{t("Todavía no hay pagos.")}</Empty>}
            <Partial shown={data.payments.length} total={data.totals.payments} />
        </PanelSection>
        <PanelSection id="admin-pay-3" icon="subscription" tone="green" title={t("3. Activa o renueva")} text={t("Usa un pago ya comprobado.")}>
            {missing.length ? <Empty>{t("Para activar te falta {list}.", { list: new Intl.ListFormat(formatLocale()).format(missing as string[]) })}</Empty> : <form method="post" onSubmit={onActivation}><fieldset disabled={busy} className="min-w-0 space-y-4">
                <Select name="target" label={t("Negocio")} options={targets} required />
                <Select name="planId" label={t("Plan")} options={plans.map(row => ({ value: row.id, label: `${row.name} · ${money(row.currency, row.amount)}` }))} required />
                <Select name="paymentId" label={t("Pago comprobado")} options={available.map(row => ({ value: row.id, label: `${money(row.currency, row.amount)} · ${payer(row)} · ${row.reference}` }))} required />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Input name="periodStart" label={t("Empieza")} type="datetime-local" step={1} required /><Input name="periodEnd" label={t("Termina")} type="datetime-local" step={1} required /></div>
                <p className="text-sm text-neutral-600">{t("En hora de Costa Rica. El período debe durar lo mismo que el plan. Para renovar antes de que venza, usa el mismo plan y empieza justo cuando termina el actual.")}</p>
                <Button type="submit" className="w-full sm:w-auto">{t("Revisar y activar")}</Button>
            </fieldset></form>}
        </PanelSection>
        <PanelSection id="admin-subscriptions" icon="business" tone="petrol" title={t("Suscripciones")} text={t("Si una vence, el negocio no recibe citas nuevas.")}>
            {data.subscriptions.length ? <Rows>{data.subscriptions.map(row => {
                const expired = row.status === "ACTIVE" && new Date(row.periodEnd) <= new Date(data.generatedAt);
                return <li key={row.id} className="min-w-0 py-4">
                    <h3 className="flex flex-wrap items-center gap-2 text-base font-semibold text-ink"><span className="min-w-0 [overflow-wrap:anywhere]">{businessName(row.businessId)}</span><StatusChip value={expired ? "EXPIRED" : row.status} /></h3>
                    <p className="mt-0.5 text-sm text-neutral-600">{money(row.currency, row.amount)} · {expired ? t("Venció el {date}", { date: formatDay(row.periodEnd) }) : t("Hasta el {date}", { date: formatDay(row.periodEnd) })}</p>
                    <details><summary className={folded}>{t("Cambiar suscripción")}</summary><SubscriptionActions name={businessName(row.businessId)} businessId={row.businessId} busy={busy} onConfirm={confirm} /></details>
                </li>;
            })}</Rows> : <Empty>{t("Todavía no hay suscripciones.")}</Empty>}
            <Partial shown={data.subscriptions.length} total={data.totals.subscriptions} />
        </PanelSection>
    </div>;
}

const changes = {
    suspend: { get label() { return t("Suspender"); }, get title() { return t("¿Suspender la suscripción?"); } }, resume: { get label() { return t("Reanudar (si el período pagado sigue vigente)"); }, get title() { return t("¿Reanudar la suscripción?"); } },
    cancel: { get label() { return t("Cancelar suscripción"); }, get title() { return t("¿Cancelar la suscripción?"); } }, revokeOwner: { get label() { return t("Quitar el acceso al negocio"); }, get title() { return t("¿Quitar el acceso al negocio?"); } }
};
function SubscriptionActions({ name, businessId, busy, onConfirm }: { name: string; businessId: number; busy: boolean; onConfirm: ConfirmAction }) {
    return <form method="post" onSubmit={event => {
        event.preventDefault();
        const form = new FormData(event.currentTarget), action = formText(form, "action") as keyof typeof changes, reason = formText(form, "reason");
        onConfirm({ action, businessId, reason }, changes[action].title, t("Negocio: {name}. Motivo: {reason}. Sus datos y las citas que ya tiene se conservan.", { name, reason }));
    }}><fieldset disabled={busy} className="min-w-0 space-y-3 rounded-xl bg-canvas p-3">
        <Select name="action" label={t("Cambio")} aria-label={t("Cambio para {name}", { name })} options={Object.entries(changes).map(([value, change]) => ({ value, label: change.label }))} />
        <Input name="reason" label={t("Motivo")} aria-label={t("Motivo para {name}", { name })} required maxLength={500} />
        <Button type="submit" variant="secondary">{t("Revisar cambio")}</Button>
    </fieldset></form>;
}
