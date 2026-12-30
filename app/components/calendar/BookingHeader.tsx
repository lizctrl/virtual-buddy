import Link from "next/link";
import { logoUrl } from "@/app/lib/business-image";
import BusinessIdentity from "@/app/components/directory/BusinessIdentity";
import PublicShare from "@/app/components/directory/PublicShare";
import AppIcon from "@/app/components/ui/AppIcon";
import { displayMoney } from "@/app/lib/service-pricing";
import { t } from "@/app/lib/i18n";
import type { Ref } from "react";

export interface BookingService {
    id: number; name: string; business: string; businessId: number; coverColor?: string | null; logoVersion?: string | null;
    priceAmount?: string | null; currency?: string | null; durationMinutes: number;
}

const action = "inline-flex min-h-11 items-center gap-1 rounded text-sm font-medium text-brand-strong underline-offset-4 transition-colors duration-150 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 sm:min-h-10";

/** Con quién y qué se reserva: primero el negocio, después el servicio. `booked`: la cita ya se hizo y no hay nada que cambiar. */
export default function BookingHeader({ service, booked = false, titleRef }: { service: BookingService; booked?: boolean; titleRef?: Ref<HTMLHeadingElement> }) {
    const profile = `/businesses/${service.businessId}`;
    const price = service.priceAmount != null && service.currency ? displayMoney(service.priceAmount, service.currency) : "";
    return <header className="min-w-0 rounded-card border border-line bg-surface px-4 sm:px-6">
        <div className="flex min-w-0 items-start gap-3 py-4 sm:items-center sm:gap-4 sm:py-5">
            <BusinessIdentity name={service.business} color={service.coverColor} logo={logoUrl({ id: service.businessId, logoVersion: service.logoVersion })} large />
            <div className="min-w-0 flex-1">
                <h1 className="text-[1.375rem] leading-tight font-semibold tracking-tight text-ink [overflow-wrap:anywhere] sm:text-[1.75rem]">{service.business}</h1>
                <Link href={profile} className={`${action} -mb-2.5`}>{t("Ver negocio")}<AppIcon name="open" className="size-[1.125rem] shrink-0" /></Link>
            </div>
            <PublicShare kind="service" id={service.id} name={service.name} compact />
        </div>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 border-t border-line pt-1 pb-4 sm:gap-x-4 sm:py-4">
            <p className="col-start-1 row-start-1 text-xs text-muted sm:text-label">{booked ? t("Servicio reservado") : t("Servicio seleccionado")}</p>
            <div className="col-span-2 col-start-1 row-start-2 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 sm:col-span-1 sm:mt-0.5">
                <h2 ref={titleRef} tabIndex={-1} className="min-w-0 rounded-sm text-xl leading-snug font-semibold text-ink [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700 sm:text-[1.375rem]">{service.name}</h2>
                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                    <span className="inline-flex items-center gap-1.5"><AppIcon name="hours" className="size-[1.125rem] shrink-0 text-brand" />{service.durationMinutes} {t("minutos")}</span>
                    {price && <span className="inline-flex items-center gap-1.5"><AppIcon name="income" className="size-[1.125rem] shrink-0 text-brand" /><span><strong className="font-semibold text-ink tabular-nums">{price}</strong> {t("por persona")}</span></span>}
                </p>
            </div>
            {!booked && <Link href={`${profile}#business-services`} className={`${action} col-start-2 row-start-1 sm:row-end-3`}>{t("Cambiar servicio")}</Link>}
        </div>
    </header>;
}
