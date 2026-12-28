"use client";

import AppIcon from "@/app/components/ui/AppIcon";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import PanelSection from "@/app/components/dashboard/PanelSection";
import { panelFilter, panelSecondary } from "@/app/components/dashboard/panel-styles";
import { CoverArtIcon } from "@/app/components/directory/BusinessCover";
import BusinessIdentity from "@/app/components/directory/BusinessIdentity";
import Select from "@/app/components/ui/Select";
import { provinces } from "@/app/lib/costa-rica-locations";
import { filterDirectory, loadDirectory } from "@/app/lib/directory";
import { coverHex, isCoverArt } from "@/app/lib/business-cover";
import type { PublicBusiness } from "@/app/lib/public-business";

const pageSize = 12;
const card = "group flex h-full min-w-0 overflow-hidden rounded-card border border-line bg-white transition hover:border-brand hover:shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700";
const cardAction = "inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-brand-800";

export default function ExplorePage() {
    const [tab, setTab] = useState<"businesses" | "services">("businesses");
    const [businesses, setBusinesses] = useState<PublicBusiness[] | null>(null);
    const [search, setSearch] = useState("");
    const [provinceCode, setProvinceCode] = useState(0);
    const [cantonCode, setCantonCode] = useState(0);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);
    const [limit, setLimit] = useState(pageSize);

    const searchInput = useRef<HTMLInputElement>(null);
    const errorAlert = useRef<HTMLDivElement>(null);
    const loadStatus = useRef<HTMLParagraphElement>(null);
    const focusAfterRetry = useRef(false);
    const resultsList = useRef<HTMLUListElement>(null);
    const firstAddedResult = useRef<number | null>(null);
    useEffect(() => { if (error) errorAlert.current?.focus(); }, [error]);
    useEffect(() => {
        const index = firstAddedResult.current;
        firstAddedResult.current = null;
        if (index !== null) resultsList.current?.children[index]?.querySelector<HTMLAnchorElement>("a")?.focus();
    }, [limit]);

    function clearFilters() {
        setSearch(""); setProvinceCode(0); setCantonCode(0); setLimit(pageSize);
        searchInput.current?.focus();
    }

    useEffect(() => {
        let active = true;
        loadDirectory().then(result => {
            if (!active) return;
            if (result.ok) {
                setBusinesses(result.data);
                if (focusAfterRetry.current) {
                    focusAfterRetry.current = false;
                    requestAnimationFrame(() => { if (active) searchInput.current?.focus(); });
                }
            }
            else setError(result.message);
        });
        return () => { active = false; };
    }, [retry]);

    const province = provinces.find(item => item.code === provinceCode);
    const hasFilters = search.trim().length > 0 || provinceCode !== 0 || cantonCode !== 0;
    const { businesses: listedBusinesses, services: listedServices } = filterDirectory(businesses ?? [], search, provinceCode, cantonCode);
    const totals = { businesses: listedBusinesses.length, services: listedServices.length };
    const count = totals[tab];
    const shown = Math.min(count, limit);

    return (
        <>
            <div lang="es" className="mx-auto max-w-[90rem]">
                <header className="mb-5">
                    <h1 className="text-2xl font-bold text-neutral-900">Descubre emprendimientos</h1>
                    <p className="mt-1 text-sm text-muted">Encuentra un servicio, elige la hora y reserva.</p>
                </header>

                <PanelSection id="directory-title" icon="explore" tone="petrol" title="¿Qué buscas?" text="Escribe un negocio, un servicio o un lugar.">
                    <div className="grid min-w-0 items-end gap-3 md:grid-cols-4">
                        <div className={`relative min-w-0 ${province ? "md:col-span-2" : "md:col-span-3"}`}>
                            <svg aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                <circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" />
                            </svg>
                            <label htmlFor="directory-search" className="sr-only">Buscar negocios o servicios</label>
                            <input ref={searchInput} id="directory-search" type="search" placeholder="Buscar negocios o servicios" value={search}
                                onChange={event => { setSearch(event.target.value); setLimit(pageSize); }}
                                className="min-h-11 w-full min-w-0 rounded-control border border-field bg-white py-2 pr-3 pl-11 text-base text-neutral-900 placeholder:text-neutral-600 focus-visible:outline-2 focus-visible:outline-brand-700" />
                        </div>
                        <Select id="directory-province" label="Provincia" value={provinceCode}
                            options={[{ label: "Todas", value: 0 }, ...provinces.map(item => ({ label: item.name, value: item.code }))]}
                            onChange={event => { setProvinceCode(Number(event.target.value)); setCantonCode(0); setLimit(pageSize); }}
                            className="min-w-0 w-full bg-white text-sm" />
                        {province && <Select id="directory-canton" label="Cantón" value={cantonCode}
                            options={[{ label: "Todos", value: 0 }, ...province.cantons.map(([value, label]) => ({ value, label }))]}
                            onChange={event => { setCantonCode(Number(event.target.value)); setLimit(pageSize); }}
                            className="min-w-0 w-full bg-white text-sm" />}
                    </div>
                </PanelSection>

                <section aria-label="Resultados" className="mt-5" aria-busy={!businesses && !error}>
                    {error && (
                        <div ref={errorAlert} role="alert" tabIndex={-1} className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-white p-4 text-sm text-danger-800">
                            <p>No se pudo cargar el directorio. {error}</p>
                            <button type="button" className={panelSecondary} onClick={() => { focusAfterRetry.current = true; setError(""); setBusinesses(null); setRetry(n => n + 1); requestAnimationFrame(() => loadStatus.current?.focus()); }}>Reintentar</button>
                        </div>
                    )}
                    {!businesses && !error && <p ref={loadStatus} role="status" tabIndex={-1} className="py-3 text-sm text-neutral-600">Cargando el directorio…</p>}
                    {businesses && (
                        <>
                            <div className="mb-4 flex flex-wrap items-center gap-2">
                                <div role="group" aria-label="Explorar por" className="flex flex-wrap gap-2">
                                    {(["businesses", "services"] as const).map(mode => (
                                        <button type="button" key={mode} aria-pressed={tab === mode}
                                            onClick={() => { setTab(mode); setLimit(pageSize); }}
                                            className={`${panelFilter} ${tab === mode ? "bg-brand text-white" : "border border-line bg-white text-neutral-800 hover:bg-brand-50"}`}>
                                            {mode === "businesses" ? "Emprendimientos" : "Servicios"} <span className="font-normal tabular-nums">{totals[mode]}</span>
                                        </button>
                                    ))}
                                </div>
                                {hasFilters && <button type="button" className={panelSecondary} onClick={clearFilters}>Limpiar filtros</button>}
                                <p role="status" className="text-sm text-neutral-600 sm:ml-auto">{count > shown ? `Mostrando ${shown} de ${count}` : hasFilters && count > 0 ? `${count} ${count === 1 ? "encontrado" : "encontrados"}` : ""}</p>
                            </div>
                            {count === 0 && (
                                <div role="status" className="rounded-card border border-line bg-white p-7 text-center">
                                    <p className="font-semibold text-neutral-900">{hasFilters ? "No encontramos coincidencias." : "Todavía no hay resultados para mostrar."}</p>
                                    {hasFilters && <p className="mt-1 text-sm text-neutral-600">Prueba con otra palabra u otro lugar.</p>}
                                </div>
                            )}
                            <ul ref={resultsList} id="directory-results" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                {tab === "businesses" ? listedBusinesses.slice(0, limit).map(business => {
                                    const services = business.catalogs.flatMap(catalog => catalog.services);
                                    const summary = business.tagline || business.description;
                                    return (
                                        <li key={business.id} className="min-w-0">
                                            <Link href={`/businesses/${business.id}`} className={`${card} flex-col`}>
                                                <span aria-hidden="true" className="relative block h-14 shrink-0 overflow-hidden text-white" style={{ backgroundColor: coverHex(business.coverColor) }}>
                                                    <span className="absolute inset-0 bg-linear-to-r from-black/10 via-transparent to-white/10" />
                                                    {isCoverArt(business.coverArt) && <CoverArtIcon art={business.coverArt} className="absolute right-4 -bottom-4 size-20 -rotate-12 opacity-30" />}
                                                </span>
                                                <div className="flex flex-1 flex-col px-4 pb-4 sm:px-5">
                                                    <span className="relative -mt-6 self-start rounded-2xl bg-white p-1"><BusinessIdentity name={business.name} color={business.coverColor} /></span>
                                                    <h2 className="mt-2 text-lg leading-snug font-bold text-ink [overflow-wrap:anywhere]">{business.name}</h2>
                                                    {summary && <p className="mt-0.5 line-clamp-2 text-sm text-neutral-700 [overflow-wrap:anywhere]">{summary}</p>}
                                                    {business.location && <p className="mt-2 flex items-start gap-1.5 text-sm text-neutral-600"><AppIcon name="location" className="mt-0.5 size-4 shrink-0 text-brand" />{business.location.canton}, {business.location.province}</p>}
                                                    {services.length > 0 && <p className="mt-2 line-clamp-2 text-sm text-neutral-600 [overflow-wrap:anywhere]">
                                                        {services.slice(0, 3).map(service => service.name).join(", ")}{services.length > 3 && ` y ${services.length - 3} más`}
                                                    </p>}
                                                    <div className="mt-auto pt-4"><div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                                                        <span className="text-sm text-neutral-600">{business.acceptsBookings ? "" : "Sin reservas en línea"}</span>
                                                        <span className={cardAction}>{services.length ? "Ver servicios" : "Ver perfil"}<AppIcon name="forward" className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" /></span>
                                                    </div></div>
                                                </div>
                                            </Link>
                                        </li>
                                    );
                                }) : listedServices.slice(0, limit).map(service => (
                                    <li key={service.id} className="min-w-0">
                                        <Link href={`/services/${service.id}`} className={`${card} flex-col p-4 sm:p-5`}>
                                            <div className="flex min-w-0 items-center gap-3">
                                                <BusinessIdentity name={service.business.name} color={service.business.coverColor} />
                                                <div className="min-w-0">
                                                    <h2 className="text-lg leading-snug font-bold text-ink [overflow-wrap:anywhere]">{service.name}</h2>
                                                    <p className="text-sm text-neutral-600 [overflow-wrap:anywhere]">{service.business.name}{service.business.location && ` · ${service.business.location.canton}`}</p>
                                                </div>
                                            </div>
                                            <div className="mt-auto pt-4"><div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                                                <span className="inline-flex items-center gap-1.5 text-sm text-neutral-600"><AppIcon name="hours" className="size-4 shrink-0" />{service.durationMinutes} min</span>
                                                <span className={cardAction}>Ver horarios<AppIcon name="forward" className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" /></span>
                                            </div></div>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                            {count > limit && (
                                <div className="mt-5 text-center">
                                    <button type="button" className={panelSecondary} aria-controls="directory-results" onClick={() => {
                                        firstAddedResult.current = limit;
                                        setLimit(n => n + pageSize);
                                    }}>Mostrar más</button>
                                </div>
                            )}
                        </>
                    )}
                </section>
            </div>
        </>
    );
}
