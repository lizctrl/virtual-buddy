"use client";

import AppIcon from "@/app/components/ui/AppIcon";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { parseServicePrice, serviceCurrencies, formatServiceMoney } from "@/app/lib/service-pricing";
import Input from "@/app/components/ui/Input";
import Select from "@/app/components/ui/Select";
import { apiPost, apiPut, type ApiResult } from "@/app/lib/api/client";
import { defaultDuration, maxDuration } from "@/app/lib/calendar";

import { loadCatalogs, type Catalog, type Service } from "./business-catalogs";
import { panelPrimary as primary, panelSecondary as secondary } from "./panel-styles";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import DiscardDraftDialog from "@/app/components/ui/DiscardDraftDialog";
import { catalogDurationError, catalogNameError, serviceFormFields } from "./catalog-form";

function countLabel(count: number, singular: string, plural: string) {
    return `${count} ${count === 1 ? singular : plural}`;
}

function PriceFields({ service, disabled }: { service?: Service; disabled: boolean }) {
    return <div className="grid gap-3 sm:grid-cols-2"><Input name="priceAmount" label="Precio del servicio" inputMode="decimal" defaultValue={service?.priceAmount ?? ''} placeholder="Ej. 15000.00" disabled={disabled} /><Select name="currency" label="Moneda del precio" defaultValue={service?.currency ?? ''} disabled={disabled} options={[{ label: 'Sin precio configurado', value: '' }, ...serviceCurrencies.map(value => ({ label: value, value }))]} /><p className="text-xs text-neutral-600 sm:col-span-2">Para dejar el servicio sin precio, vacía ambos campos. Los cambios se aplican a nuevas reservas; no modifican las anteriores.</p></div>;
}
function priceFields(form: FormData, previous?: Service) {
    const amount = String(form.get('priceAmount') ?? '').trim(), currency = String(form.get('currency') ?? '');
    return parseServicePrice(!amount && !currency ? previous?.priceAmount != null ? { priceAmount: null, currency: null } : {} : { priceAmount: amount, currency });
}

export default function CatalogsServices({ businessId }: { businessId: number }) {
    const [catalogs, setCatalogs] = useState<Catalog[] | null>(null);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [editor, setEditor] = useState<"catalog" | "service" | number | null>(null);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState<{ name?: string; catalogId?: string; durationMinutes?: string }>({});
    const [notice, setNotice] = useState("");
    const [retry, setRetry] = useState(0);
    const [dirty, setDirty] = useState(false);
    const [pendingChange, setPendingChange] = useState<{ editor: typeof editor; catalogId?: number | null } | null>(null);
    const discardTrigger = useRef<HTMLElement | null>(null);
    const submitting = useRef(false);
    const errorRef = useRef<HTMLParagraphElement>(null);
    const titleRef = useRef<HTMLHeadingElement>(null);
    const triggerRef = useRef<HTMLElement | null>(null);
    useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
    useEffect(() => {
        if (!dirty) return;
        const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);
    const selected = catalogs?.find(catalog => catalog.id === selectedId);
    const visible = selected ? [selected] : catalogs ?? [];
    const serviceCount = catalogs?.reduce((total, catalog) => total + catalog.services.length, 0) ?? 0;
    const visibleCount = selected?.services.length ?? serviceCount;

    useEffect(() => {
        let active = true;
        loadCatalogs(businessId).then(result => {
            if (!active) return;
            if (result.ok) { setCatalogs(result.data); setLoadError(""); }
            else setLoadError(result.message);
        });
        return () => { active = false; };
    }, [businessId, retry]);

    function open(next: typeof editor) {
        const closing = editor !== null && next === null;
        if (next !== null && editor === null) triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setEditor(next);
        setDirty(false);
        setError("");
        setFieldErrors({});
        setNotice("");
        if (closing) requestAnimationFrame(() => {
            if (triggerRef.current?.isConnected) triggerRef.current.focus();
            else titleRef.current?.focus();
        });
    }

    function navigate(next: typeof editor, catalogId?: number | null) {
        if (submitting.current || pendingChange) return;
        if (editor !== null && dirty) {
            discardTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            setPendingChange({ editor: next, catalogId });
            return;
        }
        if (catalogId !== undefined) setSelectedId(catalogId);
        open(next);
    }

    function keepDraft() {
        setPendingChange(null);
        requestAnimationFrame(() => discardTrigger.current?.focus());
    }

    async function save<T>(request: () => Promise<ApiResult<T>>, update: (data: T) => void, message: string) {
        if (submitting.current || pendingChange) return;
        submitting.current = true;
        setSaving(true);
        setError("");
        setNotice("");
        try {
            const result = await request();
            if (!result.ok) {
                setError(result.message);
                requestAnimationFrame(() => errorRef.current?.focus());
                return;
            }
            update(result.data);
            open(null);
            setNotice(message);
        } finally {
            setSaving(false);
            submitting.current = false;
        }
    }

    function addCatalog(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const name = String(new FormData(event.currentTarget).get("name") ?? "").trim();
        const failure = catalogNameError(name, "catálogo");
        setFieldErrors({ name: failure });
        if (failure) {
            focusInvalid(event.currentTarget);
            return;
        }
        void save(() => apiPost<{ catalog: Omit<Catalog, "services"> }>("/api/v1/catalog", { name, businessId }),
            ({ catalog }) => {
                setCatalogs(previous => [...(previous ?? []), { ...catalog, services: [] }]);
                setSelectedId(catalog.id);
            }, "Catálogo creado.");
    }

    function addService(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const { data, errors } = serviceFormFields(values, (catalogs ?? []).map(catalog => catalog.id));
        setFieldErrors(errors);
        if (Object.values(errors).some(Boolean)) {
            focusInvalid(event.currentTarget);
            return;
        }
        const pricing = priceFields(values);
        if (!pricing.ok) { setError(pricing.message); return; }
        void save(() => apiPost<{ service: Service }>("/api/v1/service", { ...data, ...pricing.data }),
            ({ service }) => {
                setCatalogs(previous => previous?.map(catalog => catalog.id === service.catalogId
                    ? { ...catalog, services: [...catalog.services, service] }
                    : catalog) ?? []);
                if (selected) setSelectedId(service.catalogId);
            }, "Servicio creado.");
    }

    function saveDuration(event: FormEvent<HTMLFormElement>, serviceId: number) {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const raw = String(values.get("durationMinutes") ?? "");
        const pricing = priceFields(values, catalogs?.flatMap(catalog => catalog.services).find(service => service.id === serviceId));
        if (!pricing.ok) { setError(pricing.message); return; }
        const failure = catalogDurationError(raw);
        setFieldErrors({ durationMinutes: failure });
        if (failure) { focusInvalid(event.currentTarget); return; }
        const durationMinutes = Number(raw);
        void save(() => apiPut<{ service: Service }>(`/api/v1/service/${serviceId}`, { durationMinutes, ...pricing.data }),
            ({ service }) => setCatalogs(previous => previous?.map(catalog => catalog.id === service.catalogId
                ? { ...catalog, services: catalog.services.map(item => item.id === service.id ? service : item) }
                : catalog) ?? []), "Servicio actualizado.");
    }

    function focusInvalid(form: HTMLFormElement) {
        setError("");
        setNotice("");
        requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    }

    const message = error && <p ref={errorRef} tabIndex={-1} role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-brand-600">{error}</p>;

    return (
        <section lang="es" aria-labelledby="catalog-panel-title" className="rounded-2xl border border-brand-100 bg-[#F5F9F8] shadow-sm">
            <header className="flex flex-wrap items-center justify-between gap-3 rounded-t-2xl border-b border-brand-100 bg-white px-4 py-4 sm:px-6">
                <div className="flex items-center gap-3">
                    <span className="shrink-0 rounded-xl bg-brand-100 p-2.5 text-brand-700">
                        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" /><path d="M8 12h8m-8 3h5" />
                        </svg>
                    </span>
                    <div>
                        <h2 id="catalog-panel-title" ref={titleRef} tabIndex={-1} className="text-lg font-bold text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600">Catálogos y servicios</h2>
                        <p className="text-xs text-neutral-600">Organiza lo que tus clientes pueden reservar.</p>
                    </div>
                </div>
                {!!catalogs?.length && (
                    <button type="button" className={primary} disabled={saving} aria-expanded={editor === "service"}
                        onClick={() => navigate(editor === "service" ? null : "service")}>
                        <span aria-hidden="true">+</span> Nuevo servicio
                    </button>
                )}
            </header>

            <div inert={!!pendingChange} className="p-3 sm:p-4">
                {(loadError || !catalogs) && <RequestFeedback loading="Cargando catálogos…" error={loadError}
                    successFocusId="catalog-panel-title"
                    onRetry={() => { setLoadError(""); setRetry(n => n + 1); }} />}
                {notice && <p role="status" className="mb-3 rounded-lg border border-success-200 bg-success-50 px-3 py-2 text-sm text-success-800">{notice}</p>}

                {catalogs && (
                    <div className="grid items-start gap-4 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)]">
                        <aside aria-label="Catálogos" className="min-w-0 rounded-xl border border-brand-100 bg-white p-3 sm:p-4">
                            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 px-1">
                                <h3 className="font-bold text-neutral-900">Catálogos</h3>
                                <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-semibold text-neutral-600">{catalogs.length}</span>
                            </div>
                            {catalogs.length > 0 && (
                                <ul aria-label="Filtrar servicios por catálogo" className="space-y-1">
                                    {[{ id: null, name: "Todos los servicios", count: serviceCount }, ...catalogs.map(catalog => ({
                                        id: catalog.id, name: catalog.name, count: catalog.services.length
                                    }))].map(item => (
                                        <li key={item.id ?? "all"}>
                                            <button type="button" aria-pressed={selectedId === item.id} disabled={saving}
                                                onClick={() => navigate(null, item.id)}
                                                className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-brand-700 ${selectedId === item.id
                                                    ? "border-brand-100 bg-brand-50 font-semibold text-brand-900"
                                                    : "border-transparent text-neutral-700 hover:bg-neutral-50"}`}>
                                                <span className="min-w-0 break-words">{item.name}</span>
                                                <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-xs font-semibold tabular-nums text-neutral-600">{item.count}</span>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {editor === "catalog" ? (
                                <form noValidate onChange={() => setDirty(true)} onSubmit={addCatalog} className="mt-3 space-y-3 rounded-xl border border-brand-100 bg-brand-50/60 p-3">
                                    <Input id="new-catalog-name" name="name" label="Nombre del catálogo" placeholder="Ej. Cortes" maxLength={100} error={fieldErrors.name} autoFocus required disabled={saving} className="w-full bg-white text-sm" />
                                    {message}
                                    <div className="flex flex-wrap gap-2">
                                        <button type="submit" className={primary} disabled={saving}>{saving ? "Guardando…" : "Crear catálogo"}</button>
                                        <button type="button" className={secondary} disabled={saving} onClick={() => navigate(null)}>Cancelar</button>
                                    </div>
                                </form>
                            ) : (
                                <button type="button" className={`mt-3 w-full ${secondary}`} disabled={saving} onClick={() => navigate("catalog")}>
                                    <span aria-hidden="true">+</span> Nuevo catálogo
                                </button>
                            )}
                        </aside>

                        <section aria-labelledby="catalog-services-title" className="min-w-0 rounded-xl border border-brand-100 bg-white">
                            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 px-4 py-3.5 sm:px-5">
                                <h3 id="catalog-services-title" className="min-w-0 font-bold break-words text-neutral-900">{selected?.name ?? "Todos los servicios"}</h3>
                                <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">{countLabel(visibleCount, "servicio", "servicios")}</span>
                            </header>

                            <div className="space-y-5 p-4 sm:p-5">
                                {editor === "service" && (
                                    <form noValidate onChange={() => setDirty(true)} onSubmit={addService} className="space-y-3 rounded-xl border border-brand-100 bg-brand-50/60 p-4">
                                        <h4 className="text-sm font-bold text-neutral-900">Nuevo servicio</h4>
                                        <Select id="new-service-catalog" name="catalogId" label="Catálogo"
                                            defaultValue={selected?.id ?? (catalogs.length === 1 ? catalogs[0].id : "")}
                                            options={[{ label: "Selecciona un catálogo", value: "" }, ...catalogs.map(catalog => ({ label: catalog.name, value: catalog.id }))]}
                                            error={fieldErrors.catalogId} autoFocus={!selected && catalogs.length > 1} required disabled={saving} className="w-full bg-white text-sm" />
                                        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
                                            <Input id="new-service-name" name="name" label="Nombre del servicio" placeholder="Ej. Corte clásico" maxLength={100} error={fieldErrors.name} autoFocus={!!selected || catalogs.length === 1} required disabled={saving} className="w-full bg-white text-sm" />
                                            <Input id="new-service-duration" name="durationMinutes" type="number" label="Duración (min)" min={1} max={maxDuration}
                                                step={1} error={fieldErrors.durationMinutes} defaultValue={defaultDuration} required disabled={saving} className="w-full bg-white text-sm" />
                                        </div>
                                        <PriceFields disabled={saving} />
                                        {message}
                                        <div className="flex flex-wrap gap-2">
                                            <button type="submit" className={primary} disabled={saving}>{saving ? "Guardando…" : "Crear servicio"}</button>
                                            <button type="button" className={secondary} disabled={saving} onClick={() => navigate(null)}>Cancelar</button>
                                        </div>
                                    </form>
                                )}

                                {visibleCount === 0 && (
                                    <div className="rounded-xl border border-dashed border-brand-200 bg-neutral-50 px-4 py-7 text-center">
                                        <p className="text-sm font-semibold text-neutral-900">{catalogs.length ? "Aún no hay servicios aquí" : "Crea tu primer catálogo"}</p>
                                        <p className="mt-1 text-sm text-neutral-600">{catalogs.length ? "Agrega un servicio para que aparezca en esta lista." : "Un catálogo reúne servicios relacionados, como cortes o tratamientos."}</p>
                                    </div>
                                )}

                                {visible.filter(catalog => catalog.services.length > 0).map(catalog => (
                                    <section key={catalog.id} aria-label={catalog.name} className="min-w-0">
                                        {!selected && <h4 className="mb-2 text-xs font-bold tracking-wide break-words text-neutral-600 uppercase">{catalog.name}</h4>}
                                        <ul className="space-y-2">
                                            {catalog.services.map(service => (
                                                <li key={service.id} className="rounded-xl border border-neutral-200 px-3.5 py-3">
                                                    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                                                        <div className="min-w-0">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <p className="max-w-full font-semibold break-words text-neutral-900">{service.name}</p>
                                                                <span className="text-sm text-neutral-600">{service.priceAmount != null && service.currency ? formatServiceMoney(service.priceAmount, service.currency) : "Sin precio configurado"}</span>
                                                                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-brand-800">{service.durationMinutes} min</span>
                                                            </div>
                                                            <Link href={`/services/${service.id}`} aria-label={`Ver página de reserva de ${service.name}`} className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
                                                                Ver página de reserva <AppIcon name="open" className="size-4 shrink-0" />
                                                            </Link>
                                                        </div>
                                                        <div className="flex flex-wrap gap-2"><button type="button" className={secondary} aria-label={`Editar precio de ${service.name}`} disabled={saving} onClick={() => navigate(editor === service.id ? null : service.id)}>Editar precio</button>
                                                        <button type="button" className={secondary} aria-expanded={editor === service.id} disabled={saving}
                                                            aria-label={`Editar duración de ${service.name}`}
                                                            onClick={() => navigate(editor === service.id ? null : service.id)}>
                                                            Editar duración
                                                        </button></div>
                                                    </div>
                                                    {editor === service.id && (
                                                        <form noValidate onChange={() => setDirty(true)} onSubmit={event => saveDuration(event, service.id)} className="mt-3 space-y-3 border-t border-neutral-100 pt-3">
                                                            <div className="flex flex-wrap items-end gap-2">
                                                                <Input id={`duration-${service.id}`} name="durationMinutes" type="number" label="Duración (min)"
                                                                    min={1} max={maxDuration} step={1} error={fieldErrors.durationMinutes} defaultValue={service.durationMinutes} autoFocus required disabled={saving}
                                                                    className="w-28 text-sm" />
                                                                <button type="submit" className={primary} disabled={saving}>{saving ? "Guardando…" : "Guardar"}</button>
                                                                <button type="button" className={secondary} disabled={saving} onClick={() => navigate(null)}>Cancelar</button>
                                                            </div>
                                                            <PriceFields service={service} disabled={saving} />
                                                            {message}
                                                        </form>
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    </section>
                                ))}
                            </div>
                        </section>
                    </div>
                )}
            </div>
            {pendingChange && <DiscardDraftDialog label="Descartar cambios de catálogos y servicios"
                question="¿Descartar los cambios sin guardar?"
                description={editor === "catalog" ? "El nuevo catálogo aún no se ha guardado. Si continúas, perderás su nombre."
                    : editor === "service" ? "El nuevo servicio aún no se ha guardado. Si continúas, perderás su nombre, catálogo, duración y precio."
                    : "Los cambios de duración y precio aún no se han guardado. Si continúas, se conservarán los valores anteriores."}
                onKeep={keepDraft} onDiscard={() => {
                    const next = pendingChange;
                    setPendingChange(null);
                    if (next.catalogId !== undefined) setSelectedId(next.catalogId);
                    open(next.editor);
                }} />}
        </section>
    );
}
