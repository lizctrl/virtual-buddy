import type { AdminCommerceOverview } from "@/app/lib/commerce-types";
import PanelSection from "@/app/components/dashboard/PanelSection";
import Button from "@/app/components/ui/Button";
import Input from "@/app/components/ui/Input";
import { t } from "@/app/lib/i18n";
import { type ConfirmAction, Empty, folded, formatDay, formText, Partial, Row, Rows, StatusChip } from "./parts";

/** Negocios, quién los administra y las cuentas de la plataforma. */
export default function AdminDirectory({ data, busy, businessName, userName, confirm }: {
    data: AdminCommerceOverview; busy: boolean; businessName: (id: number) => string; userName: (id: number) => string; confirm: ConfirmAction;
}) {
    return <div className="grid min-w-0 items-start gap-4 xl:grid-cols-2">
        <PanelSection id="admin-businesses" icon="business" tone="petrol" title={t("Negocios")} text={t("Los registrados en Virtual Buddy.")}>
            {data.businesses.length ? <Rows>{data.businesses.map(row => <Row key={row.id} title={row.name} chip={<StatusChip value={row.state ? "ACTIVE" : "CANCELLED"} label={row.state ? t("Activo") : t("Inactivo")} />}>
                <p>{row.ownerId ? userName(row.ownerId) : t("Sin responsable")}{row.pilotAccess && ` ${t("· Acceso de prueba")}`} · #{row.id}</p></Row>)}</Rows> : <Empty>{t("Todavía no hay negocios.")}</Empty>}
            <Partial shown={data.businesses.length} total={data.totals.businesses} />
        </PanelSection>
        <PanelSection id="admin-owners" icon="lock" tone="sand" title={t("Quién administra cada negocio")} text={t("Sin este acceso no se puede atender el negocio.")}>
            {data.owners.length ? <Rows>{data.owners.map(row => {
                const active = row.state && !row.revokedAt, person = userName(row.userId), business = businessName(row.businessId);
                return <li key={`${row.userId}-${row.businessId}`} className="min-w-0 py-4">
                    <h3 className="flex flex-wrap items-center gap-2 text-base font-semibold text-ink"><span className="min-w-0 [overflow-wrap:anywhere]">{person}</span><StatusChip value={active ? "ACTIVE" : "REVOKED"} label={active ? t("Con acceso") : t("Acceso retirado")} /></h3>
                    <p className="mt-0.5 text-sm text-neutral-600 [overflow-wrap:anywhere]">{business}{row.revokedAt && ` ${t("· Retirado el {revokedAt}", { revokedAt: formatDay(row.revokedAt) })}`}</p>
                    {active && <details><summary className={folded}>{t("Quitar acceso")}</summary><form method="post" onSubmit={event => {
                        event.preventDefault();
                        const reason = formText(new FormData(event.currentTarget), "reason");
                        confirm({ action: "revokeOwner", businessId: row.businessId, reason }, t("¿Quitar el acceso al negocio?"), t("{person} ya no podrá administrar {business}. Motivo: {reason}. Su cuenta personal y su historial se conservan.", { person, business, reason }));
                    }}><fieldset disabled={busy} className="min-w-0 space-y-3 rounded-xl bg-canvas p-3">
                        <Input name="reason" label={t("Motivo")} aria-label={t("Motivo para quitar el acceso de {person} a {business}", { person, business })} required maxLength={500} />
                        <Button type="submit" variant="secondary">{t("Revisar cambio")}</Button>
                    </fieldset></form></details>}
                </li>;
            })}</Rows> : <Empty>{t("Todavía nadie tiene acceso.")}</Empty>}
            <Partial shown={data.owners.length} total={data.totals.owners} />
        </PanelSection>
        <PanelSection id="admin-users" icon="clients" tone="green" title={t("Personas con cuenta")} text={t("Solo el nombre y el estado, por privacidad.")} className="xl:col-span-2">
            {data.users.length ? <Rows>{data.users.map(row => <Row key={row.id} title={userName(row.id)} chip={<StatusChip value={row.state ? "ACTIVE" : "CANCELLED"} label={row.state ? t("Activa") : t("Inactiva")} />}><p>#{row.id}</p></Row>)}</Rows> : <Empty>{t("Todavía no hay cuentas.")}</Empty>}
            <Partial shown={data.users.length} total={data.totals.users} />
        </PanelSection>
    </div>;
}
