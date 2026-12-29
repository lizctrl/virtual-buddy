"use client";

import { PageCrumb } from "@/app/components/layout/PageLayout";
import AppIcon from "@/app/components/ui/AppIcon";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import PanelSection from "@/app/components/dashboard/PanelSection";
import { panelFilter } from "@/app/components/dashboard/panel-styles";
import BusinessCover from "@/app/components/directory/BusinessCover";
import PublicShare from "@/app/components/directory/PublicShare";
import WhatsappLink from "@/app/components/ui/WhatsappLink";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import { apiGet } from "@/app/lib/api/client";
import type { PublicBusiness } from "@/app/lib/public-business";

export default function BusinessDetailPage() {
    const { id } = useParams<{ id: string }>();
    return <BusinessDetail key={id} id={id} />;
}

function BusinessDetail({ id }: { id: string }) {
    const [catalogId, setCatalogId] = useState<number | null>(null);
    const [business, setBusiness] = useState<PublicBusiness | null>(null);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);
    const [unavailable, setUnavailable] = useState(false);
    const title = useRef<HTMLHeadingElement>(null);
    const focusAfterRetry = useRef(false);

    useEffect(() => {
        let active = true;
        apiGet<{ business: PublicBusiness }>(`/api/v1/business/${encodeURIComponent(id)}`).then(result => {
            if (!active) return;
            if (result.ok) {
                setBusiness(result.data.business);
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

    const visible = catalogId === null ? catalogs : catalogs.filter(catalog => catalog.id === catalogId);
    const serviceCard = "flex h-full min-h-18 min-w-0 items-center gap-3 rounded-xl border border-line bg-white p-4";

    return (
        <>
            <div lang="es" className="mx-auto max-w-[90rem]">
                {business && <PageCrumb>{business.name}</PageCrumb>}
                <Link href="/explore" className="mb-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-brand-800 hover:underline focus-visible:outline-2 focus-visible:outline-brand-700">
                    <AppIcon name="back" className="size-4 shrink-0" /> Volver a Explorar
                </Link>

                <div aria-busy={!business && !error}>
                {!business && <RequestFeedback key={retry} loading="Cargando emprendimiento…"
                    error={error ? unavailable
                        ? "Este emprendimiento ya no está disponible. Vuelve a Explorar para encontrar otro negocio."
                        : `No se pudo cargar el emprendimiento. ${error}` : null}
                    onRetry={unavailable ? undefined : reloadBusiness} />}

                {business && (
                    <section className="min-w-0">
                        <header>
                            <BusinessCover name={business.name} cover={business}
                                title={<h1 ref={title} tabIndex={-1} className="text-2xl font-semibold tracking-tight break-words text-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-brand-600 sm:text-3xl">{business.name}</h1>}
                                actions={<PublicShare kind="business" id={business.id} name={business.name} />}>
                                {business.location && <p className="mt-2 text-sm text-neutral-600">{business.location.canton} · {business.location.province}</p>}
                                {business.description && <p className="mt-2 max-w-2xl text-sm leading-relaxed break-words text-neutral-600">{business.description}</p>}
                                {business.whatsapp && <div className="mt-3"><WhatsappLink number={business.whatsapp} business={business.name} /></div>}
                            </BusinessCover>
                        </header>
                        {catalogs.length === 0
                            ? <p role="status" className="mt-4 rounded-card border border-line bg-white p-5 text-sm text-neutral-700">Este emprendimiento todavía no tiene servicios publicados. Puedes explorar otros negocios.</p>
                            : <PanelSection id="business-services" icon="services" tone="petrol" className="mt-4"
                                title={business.acceptsBookings ? "Elige tu servicio" : "Servicios"}
                                text={business.acceptsBookings ? "Toca uno para ver sus días y horas." : "Este emprendimiento todavía no ofrece reservas en línea."}>
                                {catalogs.length > 1 && <div role="group" aria-label="Categorías de servicios" className="mb-5 flex flex-wrap gap-2">
                                    {[{ id: null, name: "Todos" }, ...catalogs].map(catalog => <button key={catalog.id ?? "all"} type="button" aria-pressed={catalogId === catalog.id} onClick={() => setCatalogId(catalog.id)}
                                        className={`${panelFilter} max-w-full [overflow-wrap:anywhere] ${catalogId === catalog.id ? "bg-brand text-white" : "border border-line bg-white text-neutral-800 hover:bg-brand-50"}`}>{catalog.name}</button>)}
                                </div>}
                                <div className="space-y-6">
                                    {visible.map(catalog => <section key={catalog.id} aria-labelledby={`catalog-${catalog.id}`} className="min-w-0">
                                        <h3 id={`catalog-${catalog.id}`} className="mb-2 font-semibold text-ink [overflow-wrap:anywhere]">{catalog.name}</h3>
                                        <ul className="grid min-w-0 gap-3 md:grid-cols-2 2xl:grid-cols-3">
                                            {catalog.services.map(service => {
                                                const details = <span className="min-w-0 flex-1">
                                                    <span className="block font-semibold text-ink [overflow-wrap:anywhere]">{service.name}</span>
                                                    <span className="mt-0.5 flex items-center gap-1.5 text-sm text-neutral-600"><AppIcon name="hours" className="size-4 shrink-0" />{service.durationMinutes} min</span>
                                                </span>;
                                                return <li key={service.id} className="min-w-0">{business.acceptsBookings
                                                    ? <Link href={`/services/${service.id}`} className={`${serviceCard} group transition-colors hover:border-brand hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700`}>{details}
                                                        <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-brand-800">Ver horarios<AppIcon name="forward" className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" /></span></Link>
                                                    : <div className={serviceCard}>{details}</div>}</li>;
                                            })}
                                        </ul>
                                    </section>)}
                                </div>
                            </PanelSection>}
                    </section>
                )}
                </div>
            </div>
        </>
    );
}
