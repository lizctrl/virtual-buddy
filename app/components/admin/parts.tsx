import type { ReactNode } from "react";
import { displayMoney } from "@/app/lib/service-pricing";
import { dateFormat, t } from "@/app/lib/i18n";
import type { AdminCommerceAction } from "@/app/lib/commerce-types";

export type ConfirmAction = (action: AdminCommerceAction, title: string, detail: string) => void;

const dateTime = dateFormat({ dateStyle: "medium", timeStyle: "short", timeZone: "America/Costa_Rica" });
const day = dateFormat({ dateStyle: "medium", timeZone: "America/Costa_Rica" });
export const formatDate = (value: string) => dateTime.format(new Date(value)).replace(/\s([ap]\.)\s(m\.)/, "\u00a0$1\u00a0$2");
export const formatDay = (value: string) => day.format(new Date(value));
export const money = (currency: string, amount: string) => displayMoney(amount, currency);
export const formText = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

const tones = { green: "bg-success-100 text-success-900", amber: "bg-pending-100 text-pending-900", red: "bg-danger-50 text-danger-800", orange: "bg-cancelled-100 text-cancelled-900", gray: "bg-neutral-100 text-neutral-700" };
const statuses: Record<string, { label: string; tone: keyof typeof tones }> = {
    PENDING: { get label() { return t("Pendiente"); }, tone: "amber" }, VERIFIED: { get label() { return t("Comprobado"); }, tone: "green" }, APPLIED: { get label() { return t("Ya usado"); }, tone: "gray" },
    ACTIVE: { get label() { return t("Activa"); }, tone: "green" }, EXPIRED: { get label() { return t("Vencida"); }, tone: "red" }, SUSPENDED: { get label() { return t("Suspendida"); }, tone: "amber" },
    CANCELLED: { get label() { return t("Cancelada"); }, tone: "orange" }, APPROVED: { get label() { return t("Aprobada"); }, tone: "green" }, REJECTED: { get label() { return t("Rechazada"); }, tone: "orange" }, REVOKED: { get label() { return t("Retirado"); }, tone: "gray" }
};
export function StatusChip({ value, label }: { value: string; label?: string }) {
    const status = statuses[value] ?? { label: value, tone: "gray" as const };
    return <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold ${tones[status.tone]}`}>{label ?? status.label}</span>;
}

export function Empty({ children }: { children: ReactNode }) { return <p className="text-sm text-neutral-600">{children}</p>; }

/** Filas con línea fina dentro de una sección, sin un recuadro por cada una. */
export function Rows({ children }: { children: ReactNode }) { return <ul className="-my-4 divide-y divide-line sm:-my-5">{children}</ul>; }
export function Row({ title, chip, children, action }: { title: ReactNode; chip?: ReactNode; children?: ReactNode; action?: ReactNode }) {
    return <li className="min-w-0 py-4">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="min-w-0 flex-1 basis-48">
                <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-semibold text-ink"><span className="min-w-0 [overflow-wrap:anywhere]">{title}</span>{chip}</h3>
                {children && <div className="mt-0.5 space-y-0.5 text-sm text-neutral-600 [overflow-wrap:anywhere]">{children}</div>}
            </div>
            {action}
        </div>
    </li>;
}

/** El servidor envía solo las filas más recientes: se dice únicamente cuando faltan. */
export function Partial({ shown, total }: { shown: number; total: number }) {
    return total > shown ? <p className="mt-3 text-sm text-neutral-600">{t("Se muestran {shown} de {total}.", { shown, total })}</p> : null;
}
export const folded = "flex min-h-11 cursor-pointer list-none items-center rounded-lg text-sm font-semibold text-brand-800 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-brand-700 [&::-webkit-details-marker]:hidden";
