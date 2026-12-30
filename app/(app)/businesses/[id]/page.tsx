"use client";

import PageLayout, { PageCrumb, PageToolbar } from "@/app/components/layout/PageLayout";
import AppIcon from "@/app/components/ui/AppIcon";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { panelCount, panelFilter, panelSecondary } from "@/app/components/dashboard/panel-styles";
import { logoUrl } from "@/app/lib/business-image";
import BusinessCover from "@/app/components/directory/BusinessCover";
import PublicShare from "@/app/components/directory/PublicShare";
import WhatsappLink from "@/app/components/ui/WhatsappLink";
import Input from "@/app/components/ui/Input";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import { apiGet } from "@/app/lib/api/client";
import { matchesSearch } from "@/app/lib/directory";
import { displayMoney } from "@/app/lib/service-pricing";
import { t } from "@/app/lib/i18n";
import type { PublicBusiness } from "@/app/lib/public-business";

/** Con pocos servicios se encuentran de un vistazo: el buscador aparece a partir de esta cantidad. */
const searchFrom = 6;

export default function BusinessDetailPage() {
    const { id } = useParams<{ id: string }>();
    return <BusinessDetail key={id} id={id} />;
}

function BusinessDetail({ id }: { id: string }) {
    const [catalogId, setCatalogId] = useState<number | null>(null);
    const [search, setSearch] = useState("");
    const [business, setBusiness] = useState<PublicBusiness | null>(null);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);
    const [unavailable, setUnavailable] = useState(false);
    const title = useRef<HTMLHeadingElement>(null);
    const searchInput = useRef<HTMLInputElement>(null);
    const focusAfterRetry = useRef(false);

    useEffect(() => {
        let active = true;
        apiGet<{ business: PublicBusiness }>(`/api/v1/business/${encodeURIComponent(id)}`).then(result => {
            if (!active) return;
            if (result.ok) {
                setBusiness(result.data.business);
                // «Cambiar servicio» llega aquí con el ancla: los servicios existen hasta que termina la carga.
                if (window.location.hash === "#business-services" && !focusAfterRetry.current) requestAnimationFrame(() => {
                    const services = active && document.getElementById("business-services");
                    if (services) { services.focus({ preventScroll: true }); services.scrollIntoView({ block: "start" }); }
                });
                if (focusAfterRetry.current) {
                    focusAfterRetry.current = false;
                    requestAnimationFrame(() => { if (active) title.current?.focus(); });
                }
            } else {
                setUnavailable(result.status === 404);
                setError(result.message);
            }
        });
        return () => { active = false; };
    }, [id, retry]);

    function reloadBusiness() {
        focusAfterRetry.current = true;
        setBusiness(null);
        setError("");
        setUnavailable(false);
        setRetry(value => value + 1);
    }

    const catalogs = business?.catalogs.filter(catalog => catalog.services.length > 0) ?? [];

    const total = catalogs.reduce((sum, catalog) => sum + catalog.services.length, 0);
    const visible = catalogs.filter(catalog => catalogId === null || catalog.id === catalogId)
        .map(catalog => ({ ...catalog, services: catalog.services.filter(service => matchesSearch(search, service.name, catalog.name)) }))
        .filter(catalog => catalog.services.length > 0);
    const found = visible.reduce((sum, catalog) => sum + catalog.services.length, 0);
    const serviceCard = "flex h-full min-w-0 items-center justify-between gap-4 rounded-card border border-line bg-surface p-4";

    return <PageLayout>
        {business && <PageCrumb>{business.name}</PageCrumb>}
        {!business && <div aria-busy={!error}>
            <RequestFeedback key={retry} loading={t("Cargando emprendimiento…")}
                error={error ? unavailable
                    ? t("Este emprendimiento ya no está disponible. Vuelve a Explorar para encontrar otro negocio.")
                    : t("No se pudo cargar el emprendimiento. {error}", { error }) : null}
                onRetry={unavailable ? undefined : reloadBusiness} />
            {/* Salida mientras no hay perfil; con el perfil a la vista basta la barra superior. */}
            <Link href="/explore" className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-brand-800 hover:underline focus-visible:outline-2 focus-visible:outline-brand-700"><AppIcon name="explore" className="size-4 shrink-0" /> {t("Explorar negocios")}</Link>
        </div>}

        {business && <>
            <header>
                <BusinessCover name={business.name} cover={business} logo={logoUrl(business)}
                    title={<h1 ref={title} tabIndex={-1} className="page-title rounded-sm break-words outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700">{business.name}</h1>}
                    actions={<PublicShare kind="business" id={business.id} name={business.name} />}>
                    {business.description && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed break-words text-muted">{business.description}</p>}
                    {(business.location || business.whatsapp) && <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                        {business.location && <p className="flex items-start gap-1.5 text-sm text-muted"><AppIcon name="location" className="mt-0.5 size-4 shrink-0 text-brand" />{business.location.canton}, {business.location.province}</p>}
                        {business.whatsapp && <WhatsappLink number={business.whatsapp} business={business.name} />}
                    </div>}
                </BusinessCover>
            </header>
            {catalogs.length === 0
                ? <p role="status" className="rounded-card border border-line bg-surface p-5 text-sm text-neutral-700">{t("Este emprendimiento todavía no tiene servicios publicados. Puedes explorar otros negocios.")}</p>
                : <section aria-labelledby="business-services" className="min-w-0 space-y-4">
                    <div>
                        <h2 id="business-services" tabIndex={-1} className="scroll-mt-20 rounded-sm text-lg font-semibold text-ink outline-none md:scroll-mt-4">{business.acceptsBookings ? t("Elige tu servicio") : t("Servicios")}</h2>
                        <p className="mt-1 text-sm text-muted">{business.acceptsBookings ? t("Selecciona un servicio para consultar sus horarios disponibles.") : t("Este emprendimiento todavía no ofrece reservas en línea.")}</p>
                    </div>
                    <PageToolbar label={t("Buscar y filtrar servicios")}
                        start={catalogs.length > 1 && <div role="group" aria-label={t("Categorías de servicios")} className="flex min-w-0 flex-wrap gap-1">
                            {[{ id: null, name: t("Todos"), services: { length: total } }, ...catalogs].map(catalog => <button key={catalog.id ?? "all"} type="button" aria-pressed={catalogId === catalog.id} onClick={() => setCatalogId(catalog.id)}
                                className={`${panelFilter} [overflow-wrap:anywhere]`}>{catalog.name} <span className={panelCount}>{catalog.services.length}</span></button>)}
                        </div>}
                        end={total >= searchFrom && <div className="w-full sm:w-64">
                            <Input ref={searchInput} type="search" aria-label={t("Buscar un servicio")} placeholder={t("Buscar un servicio")} value={search} onChange={event => setSearch(event.target.value)} className="w-full bg-surface text-sm" />
                        </div>} />
                    <p role="status" className="sr-only">{search.trim() && found > 0 ? `${found} ${found === 1 ? t("servicio encontrado") : t("servicios encontrados")}` : ""}</p>
                    {!found && <div role="status" className="rounded-card border border-line bg-surface p-6 text-center">
                        <p className="font-semibold text-ink">{t("No encontramos ese servicio.")}</p>
                        <button type="button" className={`${panelSecondary} mt-3`} onClick={() => { setSearch(""); setCatalogId(null); searchInput.current?.focus(); }}>{t("Ver todos los servicios")}</button>
                    </div>}
                    <div className="space-y-6">
                        {visible.map(catalog => <section key={catalog.id} aria-labelledby={`catalog-${catalog.id}`} className="min-w-0">
                            <h3 id={`catalog-${catalog.id}`} className="mb-3 font-semibold text-ink [overflow-wrap:anywhere]">{catalog.name}</h3>
                            <ul className="grid min-w-0 gap-3 lg:grid-cols-2">
                                {catalog.services.map(service => {
                                    const details = <span className="min-w-0 flex-1">
                                        <span className="block font-semibold text-ink [overflow-wrap:anywhere]">{service.name}</span>
                                        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted">
                                            <span className="inline-flex items-center gap-1.5"><AppIcon name="hours" className="size-4 shrink-0" />{service.durationMinutes} {t("min")}</span>
                                            {service.priceAmount != null && service.currency && <span className="font-semibold text-ink tabular-nums">{displayMoney(service.priceAmount, service.currency)}</span>}
                                        </span>
                                    </span>;
                                    return <li key={service.id} className="min-w-0">{business.acceptsBookings
                                        ? <Link href={`/services/${service.id}`} className={`${serviceCard} group transition-[border-color,box-shadow] hover:border-brand hover:shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700`}>{details}
                                            <span className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-control bg-brand-soft px-3 text-sm font-semibold text-brand-strong transition-colors group-hover:bg-brand group-hover:text-on-brand">{t("Reservar")}<AppIcon name="forward" className="size-4 shrink-0" /></span></Link>
                                        : <div className={serviceCard}>{details}</div>}</li>;
                                })}
                            </ul>
                        </section>)}
                    </div>
                </section>}
        </>}
    </PageLayout>;
}
