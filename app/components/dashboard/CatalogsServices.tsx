"use client";

import { cardIcon, cardTones } from "./PanelSection";
import { PageActions, PageFooter, PageToolbar } from "@/app/components/layout/PageLayout";
import AppIcon from "@/app/components/ui/AppIcon";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { parseServicePrice, serviceCurrencies, displayMoney } from "@/app/lib/service-pricing";
import Input from "@/app/components/ui/Input";
import Select from "@/app/components/ui/Select";
import { apiDelete, apiPost, apiPut, type ApiResult } from "@/app/lib/api/client";
import { defaultDuration, maxDuration } from "@/app/lib/calendar";

import { loadCatalogs, type Catalog, type Service } from "./business-catalogs";
import { panelCount, panelFilter, panelPrimary as primary, panelSecondary as secondary } from "./panel-styles";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import { confirmAction, runRequest, showSuccess, type Message } from "@/app/components/ui/alerts";
import DiscardDraftDialog from "@/app/components/ui/DiscardDraftDialog";
import { t } from "@/app/lib/i18n";
import { catalogDurationError, catalogNameError, serviceFormFields } from "./catalog-form";

/** Un tono pastel por catálogo, siempre el mismo aunque se filtre. */
const tones = Object.values(cardTones);
const formPanel = "space-y-4 rounded-card border border-line bg-surface p-4 shadow-card sm:p-5";

// Colones y dólares primero; el resto de monedas sigue disponible.
const usual = [{ get label() { return t("Colones (₡)"); }, value: "CRC" }, { get label() { return t("Dólares ($)"); }, value: "USD" }];
const currencyOptions = [...usual, ...serviceCurrencies.filter(value => value !== "CRC" && value !== "USD").map(value => ({ label: value, value }))];

function PriceFields({ service, disabled }: { service?: Service; disabled: boolean }) {
    const help = useId();
    return <>
        <Input name="priceAmount" label={t("Precio del servicio")} inputMode="decimal" defaultValue={service?.priceAmount ?? ""} placeholder={t("Ej. 15000")} aria-describedby={help} disabled={disabled} className="w-full bg-surface text-sm" />
        <Select name="currency" label={t("Moneda del precio")} defaultValue={service?.currency ?? "CRC"} disabled={disabled} options={currencyOptions} className="w-full text-sm" />
        <p id={help} className="text-xs text-neutral-600 sm:col-span-full">{t("Si no quieres mostrar precio, déjalo vacío. Los cambios se aplican solo a las reservas nuevas.")}</p>
    </>;
}
function priceFields(form: FormData, previous?: Service) {
    const amount = String(form.get("priceAmount") ?? "").trim(), currency = String(form.get("currency") ?? "");
    return parseServicePrice(!amount ? previous?.priceAmount != null ? { priceAmount: null, currency: null } : {} : { priceAmount: amount, currency });
}

export default function CatalogsServices({ businessId }: { businessId: number }) {
    const [catalogs, setCatalogs] = useState<Catalog[] | null>(null);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [editor, setEditor] = useState<"catalog" | "service" | number | null>(null);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState<{ name?: string; catalogId?: string; durationMinutes?: string }>({});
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
        if (closing) requestAnimationFrame(focusTrigger);
    }
    function focusTrigger() {
        if (triggerRef.current?.isConnected) triggerRef.current.focus();
        else titleRef.current?.focus();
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

    async function save<T>({ busy, failed, request, update, success }: {
        busy: string; failed: string; request: () => Promise<ApiResult<T>>; update: (data: T) => void; success: (data: T) => Message;
    }) {
        if (submitting.current || pendingChange) return;
        submitting.current = true;
        setSaving(true);
        setError("");
        try {
            const result = await runRequest({ busy, failed, request });
            if (!result.ok) return;
            update(result.data);
            setEditor(null);
            setDirty(false);
            setFieldErrors({});
            setSaving(false);
            await showSuccess(success(result.data));
            focusTrigger();
        } finally {
            setSaving(false);
            submitting.current = false;
        }
    }
    const serviceDetails = (service: Service): Message["details"] => [[t("Servicio"), service.name], [t("Duración"), `${service.durationMinutes} min`],
        [t("Precio"), service.priceAmount != null && service.currency ? displayMoney(service.priceAmount, service.currency) : undefined]];

    function addCatalog(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const name = String(new FormData(event.currentTarget).get("name") ?? "").trim();
        const failure = catalogNameError(name, "catálogo");
        setFieldErrors({ name: failure });
        if (failure) {
            focusInvalid(event.currentTarget);
            return;
        }
        void save({
            busy: t("Creando catálogo…"), failed: t("No pudimos crear el catálogo"),
            request: () => apiPost<{ catalog: Omit<Catalog, "services"> }>("/api/v1/catalog", { name, businessId }),
            update: ({ catalog }) => {
                setCatalogs(previous => [...(previous ?? []), { ...catalog, services: [] }]);
                setSelectedId(catalog.id);
            },
            success: ({ catalog }) => ({ title: t("¡Catálogo creado correctamente!"), text: t("Ya puedes agregarle servicios."), details: [[t("Catálogo"), catalog.name]] })
        });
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
        void save({
            busy: t("Creando servicio…"), failed: t("No pudimos crear el servicio"),
            request: () => apiPost<{ service: Service }>("/api/v1/service", { ...data, ...pricing.data }),
            update: ({ service }) => {
                setCatalogs(previous => previous?.map(catalog => catalog.id === service.catalogId
                    ? { ...catalog, services: [...catalog.services, service] }
                    : catalog) ?? []);
                if (selected) setSelectedId(service.catalogId);
            },
            success: ({ service }) => ({ title: t("¡Servicio creado correctamente!"), text: t("Tus clientes podrán reservarlo en las horas que tengas disponibles."), details: serviceDetails(service) })
        });
    }

    function saveService(event: FormEvent<HTMLFormElement>, serviceId: number) {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const raw = String(values.get("durationMinutes") ?? "");
        const pricing = priceFields(values, catalogs?.flatMap(catalog => catalog.services).find(service => service.id === serviceId));
        if (!pricing.ok) { setError(pricing.message); return; }
        const name = String(values.get("name") ?? "").trim();
        const errors = { name: catalogNameError(name, "servicio"), durationMinutes: catalogDurationError(raw) };
        setFieldErrors(errors);
        if (errors.name || errors.durationMinutes) { focusInvalid(event.currentTarget); return; }
        const durationMinutes = Number(raw);
        void save({
            busy: t("Guardando cambios…"), failed: t("No pudimos guardar los cambios"),
            request: () => apiPut<{ service: Service }>(`/api/v1/service/${serviceId}`, { name, durationMinutes, ...pricing.data }),
            update: ({ service }) => setCatalogs(previous => previous?.map(catalog => catalog.id === service.catalogId
                ? { ...catalog, services: catalog.services.map(item => item.id === service.id ? service : item) }
                : catalog) ?? []),
            success: ({ service }) => ({ title: t("¡Servicio actualizado correctamente!"), text: t("Los cambios se aplican a las reservas nuevas."), details: serviceDetails(service) })
        });
    }

    async function removeService(service: Service) {
        if (submitting.current || pendingChange) return;
        submitting.current = true;
        try {
            const result = await confirmAction({
                title: t("¿Eliminar este servicio?"), text: t("Tus clientes ya no podrán reservarlo. Las citas pasadas se conservan."), details: [[t("Servicio"), service.name]],
                action: t("Sí, eliminar"), busy: t("Eliminando servicio…"), failed: t("No pudimos eliminar el servicio"), danger: true, request: () => apiDelete(`/api/v1/service/${service.id}`)
            });
            if (!result?.ok) return;
            setCatalogs(previous => previous?.map(catalog => ({ ...catalog, services: catalog.services.filter(item => item.id !== service.id) })) ?? []);
            await showSuccess({ title: t("¡Servicio eliminado correctamente!"), text: t("{name} ya no aparece en tu catálogo.", { name: service.name }) });
            titleRef.current?.focus();
        } finally { submitting.current = false; }
    }

    function focusInvalid(form: HTMLFormElement) {
        setError("");
        requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    }

    const message = error && <p ref={errorRef} tabIndex={-1} role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-brand-600">{error}</p>;

    return (
        <section aria-labelledby="catalog-panel-title" className="relative">
            <h2 id="catalog-panel-title" ref={titleRef} tabIndex={-1} className="sr-only">{t("Catálogos y servicios")}</h2>
            <div inert={!!pendingChange}>
                {(loadError || !catalogs) && <RequestFeedback loading={t("Cargando catálogos…")} error={loadError}
                    successFocusId="catalog-panel-title"
                    onRetry={() => { setLoadError(""); setRetry(n => n + 1); }} />}

                {catalogs && (
                    <div className="space-y-4">
                        <PageActions>
                            <button type="button" className={catalogs.length ? secondary : primary} disabled={saving} aria-expanded={editor === "catalog"} onClick={() => navigate(editor === "catalog" ? null : "catalog")}>
                                <span aria-hidden="true">+</span> {t("Nuevo catálogo")}</button>
                            {catalogs.length > 0 && <button type="button" className={primary} disabled={saving} aria-expanded={editor === "service"}
                                onClick={() => navigate(editor === "service" ? null : "service")}>
                                <span aria-hidden="true">+</span> {t("Nuevo servicio")}</button>}
                        </PageActions>
                        <PageToolbar label={t("Filtrar servicios")} start={catalogs.length > 0 && <ul aria-label={t("Filtrar servicios por catálogo")} className="flex min-w-0 flex-wrap gap-1">
                                {[{ id: null, name: t("Todos"), count: serviceCount }, ...catalogs.map(catalog => ({
                                    id: catalog.id, name: catalog.name, count: catalog.services.length
                                }))].map(item => (
                                    <li key={item.id ?? "all"} className="min-w-0">
                                        <button type="button" aria-pressed={selectedId === item.id} disabled={saving}
                                            onClick={() => navigate(null, item.id)}
                                            className={panelFilter}>
                                            <span className="min-w-0 break-words">{item.name}</span>
                                            <span className={panelCount}>{item.count}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>} />

                        {editor === "catalog" && (
                            <form noValidate onChange={() => setDirty(true)} onSubmit={addCatalog} className={formPanel}>
                                <div><h3 className="text-lg font-bold">{t("Crear un catálogo")}</h3>
                                    <p className="mt-0.5 text-sm text-neutral-600">{t("Reúne servicios parecidos, como cortes o tratamientos.")}</p></div>
                                <div className="max-w-md"><Input id="new-catalog-name" name="name" label={t("Nombre del catálogo")} placeholder={t("Ej. Cortes")} maxLength={100} error={fieldErrors.name} autoFocus required disabled={saving} className="w-full bg-surface text-sm" /></div>
                                {message}
                                <PageFooter>
                                    <button type="button" className={secondary} disabled={saving} onClick={() => navigate(null)}>{t("Cancelar")}</button>
                                    <button type="submit" className={primary} disabled={saving}>{saving ? t("Guardando…") : t("Crear catálogo")}</button>
                                </PageFooter>
                            </form>
                        )}

                        {editor === "service" && (
                            <form noValidate onChange={() => setDirty(true)} onSubmit={addService} className={formPanel}>
                                <h3 className="text-lg font-bold">{t("Crear un servicio")}</h3>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Input id="new-service-name" name="name" label={t("Nombre del servicio")} placeholder={t("Ej. Corte clásico")} maxLength={100} error={fieldErrors.name} autoFocus required disabled={saving} className="w-full bg-surface text-sm" />
                                    <Select id="new-service-catalog" name="catalogId" label={t("Catálogo")}
                                        defaultValue={selected?.id ?? (catalogs.length === 1 ? catalogs[0].id : "")}
                                        options={[{ label: t("Selecciona un catálogo"), value: "" }, ...catalogs.map(catalog => ({ label: catalog.name, value: catalog.id }))]}
                                        error={fieldErrors.catalogId} required disabled={saving} className="w-full bg-surface text-sm" />
                                </div>
                                <div className="grid gap-4 sm:grid-cols-3">
                                    <Input id="new-service-duration" name="durationMinutes" type="number" label={t("Duración (min)")} min={1} max={maxDuration}
                                        step={1} error={fieldErrors.durationMinutes} defaultValue={defaultDuration} required disabled={saving} className="w-full bg-surface text-sm" />
                                    <PriceFields disabled={saving} />
                                </div>
                                {message}
                                <PageFooter>
                                    <button type="button" className={secondary} disabled={saving} onClick={() => navigate(null)}>{t("Cancelar")}</button>
                                    <button type="submit" className={primary} disabled={saving}>{saving ? t("Guardando…") : t("Crear servicio")}</button>
                                </PageFooter>
                            </form>
                        )}

                        {!catalogs.length && editor !== "catalog" && (
                            <div className="rounded-card border border-dashed border-brand-200 bg-surface px-4 py-10 text-center">
                                <p className="font-semibold text-neutral-900">{t("Crea tu primer catálogo")}</p>
                                <p className="mt-1 text-sm text-neutral-600">{t("Un catálogo reúne servicios relacionados, como cortes o tratamientos.")}</p>
                            </div>
                        )}

                        {visible.map(catalog => (
                            <section key={catalog.id} aria-label={catalog.name} className="min-w-0 rounded-card border border-line bg-surface p-4 shadow-card sm:p-5">
                                <div className="mb-4 flex items-center gap-3">
                                    <span className={`${cardIcon} ${tones[catalogs.indexOf(catalog) % tones.length]}`}><AppIcon name="services" className="size-[1.125rem]" /></span>
                                    <div className="min-w-0"><h3 className="text-lg leading-tight font-bold break-words text-ink">{catalog.name}</h3>
                                        <p className="text-sm text-neutral-600">{catalog.services.length} {catalog.services.length === 1 ? t("servicio") : t("servicios")}</p></div>
                                </div>
                                {!catalog.services.length && <p className="rounded-xl border border-dashed border-line bg-surface px-4 py-6 text-center text-sm text-neutral-600">{t("Aún no hay servicios aquí. Usa «Nuevo servicio» para agregar el primero.")}</p>}
                                <ul className="grid grid-flow-row-dense gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                    {catalog.services.map(service => {
                                        const editing = editor === service.id;
                                        return <li key={service.id} className={`flex min-w-0 flex-col rounded-xl border bg-surface p-4 ${editing ? "col-span-full border-brand-300" : "border-line"}`}>
                                            <div className="flex items-start justify-between gap-3">
                                                <p className="min-w-0 font-semibold break-words text-ink">{service.name}</p>
                                                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-semibold text-neutral-700 tabular-nums"><AppIcon name="hours" className="size-3.5" />{service.durationMinutes} {t("min")}</span>
                                            </div>
                                            <p className="mt-2 mb-3 text-xl font-bold tracking-tight text-ink tabular-nums">{service.priceAmount != null && service.currency ? displayMoney(service.priceAmount, service.currency) : <span className="text-base font-normal tracking-normal text-muted">{t("Sin precio")}</span>}</p>
                                            {editing ? (
                                                <form noValidate onChange={() => setDirty(true)} onSubmit={event => saveService(event, service.id)} className="space-y-4 border-t border-line pt-4">
                                                    <Input id={`name-${service.id}`} name="name" label={t("Nombre del servicio")} maxLength={100} error={fieldErrors.name} defaultValue={service.name} autoFocus required disabled={saving} className="w-full bg-surface text-sm" />
                                                    <div className="grid gap-4 sm:grid-cols-3">
                                                        <Input id={`duration-${service.id}`} name="durationMinutes" type="number" label={t("Duración (min)")}
                                                            min={1} max={maxDuration} step={1} error={fieldErrors.durationMinutes} defaultValue={service.durationMinutes} required disabled={saving}
                                                            className="w-full bg-surface text-sm" />
                                                        <PriceFields service={service} disabled={saving} />
                                                    </div>
                                                    {message}
                                                    <PageFooter>
                                                        <button type="button" className={secondary} disabled={saving} onClick={() => navigate(null)}>{t("Cancelar")}</button>
                                                        <button type="submit" className={primary} disabled={saving}>{saving ? t("Guardando…") : t("Guardar")}</button>
                                                    </PageFooter>
                                                </form>
                                            ) : (
                                                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                                                    <Link href={`/services/${service.id}`} aria-label={t("Ver página de reserva de {name}", { name: service.name })} className="inline-flex min-h-11 items-center gap-1 rounded-lg text-sm font-medium text-brand-700 hover:underline focus-visible:outline-2 lg:pointer-fine:min-h-10">{t("Ver página")} <AppIcon name="open" className="size-4 shrink-0" />
                                                    </Link>
                                                    <div className="flex gap-2">
                                                        <button type="button" className={secondary} aria-label={t("Editar {name}", { name: service.name })} disabled={saving} onClick={() => navigate(service.id)}><AppIcon name="edit" className="size-4 shrink-0" />{t("Editar")}</button>
                                                        <button type="button" title={t("Eliminar")} className="grid min-h-11 w-11 place-items-center rounded-control border border-line bg-surface text-danger-700 hover:border-danger-200 hover:bg-danger-50 focus-visible:outline-2 focus-visible:outline-danger-700 disabled:opacity-50 lg:pointer-fine:min-h-10 lg:pointer-fine:w-10" aria-label={t("Eliminar {name}", { name: service.name })} disabled={saving}
                                                            onClick={() => void removeService(service)}><AppIcon name="remove" className="size-4" /></button>
                                                    </div>
                                                </div>
                                            )}
                                        </li>;
                                    })}
                                </ul>
                            </section>
                        ))}
                    </div>
                )}
            </div>
            {pendingChange && <DiscardDraftDialog
                question={t("¿Descartar los cambios sin guardar?")}
                description={editor === "catalog" ? t("El nuevo catálogo aún no se ha guardado. Si continúas, perderás su nombre.")
                    : editor === "service" ? t("El nuevo servicio aún no se ha guardado. Si continúas, perderás su nombre, catálogo, duración y precio.")
                    : t("Los cambios de este servicio aún no se han guardado. Si continúas, se conservarán los valores anteriores.")}
                onKeep={keepDraft} onDiscard={() => {
                    const next = pendingChange;
                    setPendingChange(null);
                    if (next.catalogId !== undefined) setSelectedId(next.catalogId);
                    open(next.editor);
                }} />}
        </section>
    );
}
