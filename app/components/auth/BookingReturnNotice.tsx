import { t } from "@/app/lib/i18n";
import Link from "next/link";

/** The service comes from authNavigation's validated, local-only destination. */
export default function BookingReturnNotice({ service, registration = false }: { service: string | null; registration?: boolean }) {
    if (!service) return null;
    return (
        <section aria-label={t("Servicio seleccionado")} className="rounded-xl bg-brand-50 p-3 text-sm text-brand-900">
            <p>{registration
                ? t("Después de crear tu cuenta volverás al servicio para elegir la hora de nuevo.")
                : t("Al ingresar volverás al servicio para elegir la hora de nuevo.")}</p>
            <p className="mt-1 text-xs">{t("Los cupos se comprueban al reservar.")}</p>
            <Link href={service} className="mt-2 inline-flex min-h-11 items-center rounded font-semibold underline focus-visible:outline-2 focus-visible:outline-brand-600">{t("Volver al servicio elegido")}</Link>
        </section>
    );
}
