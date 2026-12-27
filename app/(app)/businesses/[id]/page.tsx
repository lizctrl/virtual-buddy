"use client";

import AppIcon from "@/app/components/ui/AppIcon";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import BusinessIdentity from "@/app/components/directory/BusinessIdentity";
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
    const [serviceId, setServiceId] = useState<number | null>(null);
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

    const services = catalogs.flatMap(catalog => catalog.services.map(service => ({ ...service, catalogName: catalog.name, catalogId: catalog.id })));
    const visible = catalogId === null ? services : services.filter(service => service.catalogId === catalogId);
    const selected = services.find(service => service.id === serviceId) ?? services[0];

    return (
        <>
            <div lang="es" className="mx-auto max-w-[90rem]">
                <Link href="/explore" className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-lg border border-brand-200 bg-white px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-700">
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
                        <header className="flex flex-wrap items-start justify-between gap-5 border-b border-neutral-200 pb-6">
                            <div className="flex min-w-0 flex-1 items-start gap-4">
                                <BusinessIdentity id={business.id} name={business.name} />
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold text-brand-700">Tu próxima cita, sin llamadas</p>
                                    <h1 ref={title} tabIndex={-1} className="mt-1 text-2xl font-semibold tracking-tight break-words text-neutral-950 outline-none focus-visible:ring-2 focus-visible:ring-brand-600 sm:text-3xl">{business.name}</h1>
                                    {business.location && <p className="mt-2 text-sm text-neutral-600">{business.location.canton} · {business.location.province}</p>}
                                    {business.description && <p className="mt-2 max-w-2xl text-sm leading-relaxed break-words text-neutral-600">{business.description}</p>}
                                    {business.whatsapp && <div className="mt-3"><WhatsappLink number={business.whatsapp} business={business.name} /></div>}
                                </div>
                            </div>
                            <PublicShare kind="business" id={business.id} name={business.name} />
                        </header>
                        <div className="grid min-w-0 gap-6 pt-6 lg:grid-cols-[minmax(0,1fr)_17rem] xl:grid-cols-[minmax(0,1fr)_19rem] xl:gap-8">
                            <div className="min-w-0">
                                <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                                    <div><h2 className="text-xl font-semibold tracking-tight text-neutral-950">Elige tu servicio</h2>
                                        <p className="mt-1 text-sm text-neutral-600">{business.acceptsBookings ? "Después verás las fechas y los horarios disponibles." : "Conoce los servicios de este negocio."}</p></div>
                                    {services.length > 0 && <span className="text-xs text-neutral-500">{services.length} {services.length === 1 ? "servicio" : "servicios"}</span>}
                                </div>
                                {catalogs.length > 1 && <div aria-label="Categorías de servicios" className="mb-4 flex flex-wrap gap-2">
                                    {[{ id: null, name: "Todos" }, ...catalogs].map(catalog => <button key={catalog.id ?? "all"} type="button" aria-pressed={catalogId === catalog.id}
                                        onClick={() => {
                                            setCatalogId(catalog.id);
                                            if (catalog.id !== null && selected?.catalogId !== catalog.id) setServiceId(services.find(service => service.catalogId === catalog.id)?.id ?? null);
                                        }} className="min-h-11 max-w-full rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-medium break-words text-neutral-600 transition-colors hover:border-brand-300 aria-pressed:border-brand-700 aria-pressed:bg-brand-700 aria-pressed:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">{catalog.name}</button>)}
                                </div>}
                                {!business.acceptsBookings && catalogs.length > 0 && <p className="mb-4 rounded-xl bg-neutral-100 p-4 text-sm text-neutral-700">Este emprendimiento todavía no ofrece reservas en línea.</p>}
                                {catalogs.length === 0 && <p role="status" className="rounded-xl bg-white p-5 text-sm text-neutral-700">Este emprendimiento todavía no tiene servicios publicados. Puedes explorar otros negocios.</p>}
                                <fieldset className="min-w-0 space-y-2">
                                    <legend className="sr-only">Servicio para tu reserva</legend>
                                    {visible.map(service => <label key={service.id} className="block min-w-0 cursor-pointer">
                                        <input type="radio" name="public-business-service" value={service.id} checked={selected?.id === service.id} disabled={!business.acceptsBookings}
                                            onChange={() => setServiceId(service.id)} className="peer sr-only" />
                                        <span className="flex min-h-24 min-w-0 items-center gap-4 rounded-xl border border-neutral-200 bg-white p-4 transition-colors peer-checked:border-brand-400 peer-checked:bg-brand-50/60 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-600 peer-disabled:cursor-default">
                                            <span className="min-w-0 flex-1"><span className="block text-base font-semibold break-words text-neutral-900">{service.name}</span>
                                                <span className="mt-1 block text-sm break-words text-neutral-500">{service.catalogName} · {service.durationMinutes} min</span></span>
                                            <span aria-hidden="true" className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${selected?.id === service.id ? "border-brand-700 bg-brand-700 text-white" : "border-neutral-300 text-transparent"}`}>✓</span>
                                        </span>
                                    </label>)}
                                </fieldset>
                                {selected && business.acceptsBookings && <Link href={`/services/${selected.id}`} className="sticky bottom-3 z-20 mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 py-3 shadow-lg text-center text-sm font-semibold text-white hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 lg:hidden"><span className="min-w-0 break-words">Continuar con {selected.name}</span><AppIcon name="forward" className="size-4 shrink-0" /></Link>}
                            </div>
                            {selected && business.acceptsBookings && <aside aria-label="Tu reserva" className="hidden min-w-0 self-start rounded-2xl border border-neutral-200 bg-white p-5 lg:sticky lg:block lg:top-0">
                                <p className="text-xs font-semibold tracking-wide text-brand-700 uppercase">Paso 1 de 3 · Servicio</p>
                                <h2 className="mt-2 text-lg font-semibold text-neutral-950">Tu próxima cita</h2>
                                <div aria-live="polite" aria-atomic="true" className="my-5 border-y border-neutral-100 py-4">
                                    <p className="text-xs text-neutral-500">Servicio seleccionado</p><p className="mt-1 font-semibold break-words text-neutral-900">{selected.name}</p>
                                    <p className="mt-1 text-sm break-words text-neutral-600">{selected.durationMinutes} minutos · {selected.catalogName}</p>
                                </div>
                                <Link href={`/services/${selected.id}`} aria-label={`Ver horarios de ${selected.name}`} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">Elegir fecha y hora <AppIcon name="forward" className="size-4 shrink-0" /></Link>
                                <p className="mt-3 text-xs leading-relaxed text-neutral-500">Verás la disponibilidad antes de confirmar. Elegir un servicio todavía no reserva un horario.</p>
                            </aside>}
                        </div>
                    </section>
                )}
                </div>
            </div>
        </>
    );
}
