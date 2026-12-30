"use client";

import { SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PageActions } from "@/app/components/layout/PageLayout";
import { confirmAction, runRequest, showToast } from "@/app/components/ui/alerts";
import DiscardDraftDialog from "@/app/components/ui/DiscardDraftDialog";
import { apiGet } from "@/app/lib/api/client";
import { dayKey, parseDay } from "@/app/lib/calendar";
import { imageUrl, logoUrl } from "@/app/lib/business-image";
import { defaultDashboard, moveItem, type DashboardSettings, type WidgetId } from "@/app/lib/dashboard-layout";
import type { OwnedBusiness } from "@/app/lib/owned-businesses";
import { panelSecondary } from "../panel-styles";
import { statisticsPeriods } from "../OwnerStatistics";
import DashboardCustomizer, { type CustomizerTab } from "./DashboardCustomizer";
import DashboardGrid from "./DashboardGrid";
import DashboardWelcomeBanner from "./DashboardWelcomeBanner";
import { identityChanged, identityOf, saveDashboard, settingsChanged, type IdentityDraft } from "./dashboard-draft";
import { HomeProvider, useOverview, type OwnerDestination } from "./home-context";
import { t } from "@/app/lib/i18n";
import { WidgetSkeleton, widgetRegistry } from "./widgets";

/** Evita el parpadeo al volver a Inicio. Lo que manda es el servidor, que se consulta siempre. */
const cache = new Map<string, DashboardSettings>();
const compactSizes = { "--home-space": "0.875rem", "--home-gap": "0.75rem", "--home-value": "1.375rem", "--home-icon": "2.25rem" } as CSSProperties;

/** Inicio de un negocio. Montar con key={business.id}: nada de un negocio se ve en otro. */
export default function BusinessDashboard({ business, businesses, user, onSelect, onAction, onBusinessChange, onDraftStateChange, onAccentChange, refresh }: {
    business: OwnedBusiness; businesses: OwnedBusiness[]; user: { id: number; name?: string | null };
    onSelect: (id: number) => void; onAction: (destination: OwnerDestination) => void; onBusinessChange: (fields: Partial<OwnedBusiness>) => void;
    onDraftStateChange?: (state: { dirty: boolean; busy: boolean }) => void; onAccentChange?: (accent: string) => void; /** Cambia cuando se agendó una cita. */ refresh?: number;
}) {
    const cacheKey = `${user.id}:${business.id}`;
    const [period] = useState(() => {
        const { from, until } = statisticsPeriods()[1];
        return { from, to: dayKey(new Date(+parseDay(until)! + 86_400_000)) };
    });
    const overview = useOverview(business.id, period, refresh);
    const [saved, setSaved] = useState<DashboardSettings | null>(() => cache.get(cacheKey) ?? null);
    const [loadError, setLoadError] = useState("");
    const [attempt, setAttempt] = useState(0);
    const [draft, setDraft] = useState<{ settings: DashboardSettings; identity: IdentityDraft } | null>(null);
    const [tab, setTab] = useState<CustomizerTab>("content");
    const [busy, setBusy] = useState(false);
    const [said, setSaid] = useState("");
    const [discarding, setDiscarding] = useState(false);
    const saving = useRef(false);
    const customize = useRef<HTMLButtonElement>(null);
    const opener = useRef<HTMLElement | null>(null);

    useEffect(() => {
        let active = true;
        apiGet<{ settings: DashboardSettings }>(`/api/v1/owner/dashboard?businessId=${business.id}`).then(result => {
            if (!active) return;
            if (result.ok) { cache.set(cacheKey, result.data.settings); setSaved(result.data.settings); setLoadError(""); }
            else setLoadError(result.message);
        });
        return () => { active = false; };
    }, [business.id, cacheKey, attempt]);

    // Sin las preferencias guardadas se ve el diseño original, pero no se deja editar: guardar pisaría las de verdad.
    const base = saved ?? (loadError ? defaultDashboard() : null);
    const settings = draft?.settings ?? base;
    const identity = draft?.identity;
    const dirty = !!draft && !!saved && (settingsChanged(draft.settings, saved) || identityChanged(draft.identity, business));
    useEffect(() => { onDraftStateChange?.({ dirty, busy }); }, [dirty, busy, onDraftStateChange]);
    useEffect(() => () => onDraftStateChange?.({ dirty: false, busy: false }), [onDraftStateChange]);
    useEffect(() => {
        if (!dirty) return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);
    const accent = settings?.accent ?? "petroleo";
    useEffect(() => { onAccentChange?.(accent); }, [accent, onAccentChange]);

    // Cada imagen elegida ocupa memoria hasta que deja de usarse.
    const pickedLogo = identity?.logo?.url, pickedBanner = identity?.banner?.url;
    useEffect(() => () => { if (pickedLogo) URL.revokeObjectURL(pickedLogo); }, [pickedLogo]);
    useEffect(() => () => { if (pickedBanner) URL.revokeObjectURL(pickedBanner); }, [pickedBanner]);

    function open(next: CustomizerTab) {
        setTab(next);
        if (draft || !saved) return;
        opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setSaid("");
        setDraft({ settings: saved, identity: identityOf(business) });
    }
    function close() {
        setDraft(null);
        setDiscarding(false);
        requestAnimationFrame(() => (opener.current?.isConnected ? opener.current : customize.current)?.focus({ preventScroll: true }));
    }
    function change(next: DashboardSettings, message = "") {
        setDraft(current => current && { ...current, settings: next });
        setSaid(message);
    }
    async function save() {
        if (!draft || !saved || saving.current) return;
        saving.current = true;
        setBusy(true);
        try {
            const { identity, settings } = draft;
            const reset = settingsChanged(settings, saved) && !settingsChanged(settings, defaultDashboard());
            const request = () => saveDashboard({
                business, identity, settings, saved,
                onIdentity: onBusinessChange,
                onPicture: (kind, version) => {
                    onBusinessChange(kind === "logo" ? { logoVersion: version } : { bannerVersion: version });
                    setDraft(current => current && { ...current, identity: { ...current.identity, [kind]: undefined } });
                },
                onSettings: next => { cache.set(cacheKey, next); setSaved(next); }
            });
            const uploading = !!identity.logo || !!identity.banner;
            const labels = { busy: uploading ? t("Subiendo imagen…") : t("Guardando cambios…"), failed: t("No pudimos guardar los cambios") };
            // Lo que se pierde al guardar se pregunta; lo demás se puede volver a cambiar.
            const lost = [identity.logo === null && t("tu logotipo"), identity.banner === null && t("tu banner")].filter(Boolean).join(t(" y "));
            const result = lost || reset ? await confirmAction({
                ...labels, request, danger: !!lost, action: lost ? t("Sí, eliminar") : t("Sí, restablecer"),
                title: lost ? t("¿Eliminar la imagen de tu negocio?") : t("¿Restablecer el diseño original?"),
                text: [lost && t("Se eliminará {lost} y tus clientes dejarán de verlo.", { lost }), reset && t("Tus tarjetas, atajos y colores volverán a estar como al principio.")].filter(Boolean).join(" ")
            }) : await runRequest({ ...labels, request });
            if (!result?.ok) return;
            close();
            const changes = [identity.logo !== undefined && "logo", identity.banner !== undefined && "banner", settingsChanged(settings, saved) && "settings"].filter(Boolean);
            void showToast(changes.length === 1 && changes[0] === "logo" ? identity.logo ? t("¡Logotipo actualizado correctamente!") : t("¡Logotipo eliminado correctamente!")
                : changes.length === 1 && changes[0] === "banner" ? identity.banner ? t("¡Banner actualizado correctamente!") : t("¡Banner eliminado correctamente!")
                : reset ? t("¡Diseño restablecido correctamente!") : t("¡Dashboard personalizado correctamente!"));
        } finally {
            saving.current = false;
            setBusy(false);
        }
    }
    const setWidgets = (widgets: DashboardSettings["widgets"], message?: string) => settings && change({ ...settings, widgets }, message);

    const compact = settings?.layout === "compact";
    const shownLogo = identity?.logo === undefined ? logoUrl(business) : identity.logo?.url ?? null;
    const shownBanner = identity?.banner === undefined ? imageUrl(business.id, "banner", business.bannerVersion) : identity.banner?.url ?? null;
    return <HomeProvider value={{
        business, ownerId: user.id, data: overview.data ?? null, error: overview.error, version: overview.version,
        settings: settings ?? defaultDashboard(), actions: settings?.actions ?? [], onAction, reload: overview.retry, onChanged: overview.refresh
    }}>
        <PageActions><button ref={customize} type="button" disabled={!saved} aria-expanded={!!draft} aria-haspopup="dialog" className={panelSecondary} onClick={() => open("content")}><SlidersHorizontal aria-hidden="true" className="size-4 shrink-0" />{t("Personalizar dashboard")}</button></PageActions>
        <p role="status" className="sr-only">{said}</p>
        <div className="@container min-w-0 space-y-[var(--home-gap,1.25rem)]" style={compact ? compactSizes : undefined}>
            {loadError && !saved && <div role="alert" className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface p-4 text-sm text-ink"><p>{t("No se pudo cargar tu diseño, así que ves el original.")} {loadError}</p>
                <button type="button" className={panelSecondary} onClick={() => { setLoadError(""); setAttempt(value => value + 1); }}>{t("Reintentar")}</button></div>}
            <DashboardWelcomeBanner userName={user.name} name={business.name} logo={shownLogo} image={shownBanner} compact={compact}
                fields={{ ...business, ...identity }} open={overview.data?.canAcceptBookings}
                businesses={businesses} selected={business.id} onSelect={onSelect} onEdit={saved && !draft ? () => open("identity") : undefined} />
            {settings ? <DashboardGrid widgets={settings.widgets} editing={draft && !busy ? {
                onMove: (id, target) => setWidgets(moveItem(settings.widgets, id, target), `${widgetRegistry[id as WidgetId].name}: movida.`),
                onSize: (id, size) => setWidgets(settings.widgets.map(widget => widget.id === id ? { ...widget, size } : widget), t("Tamaño cambiado.")),
                onHide: id => setWidgets(settings.widgets.map(widget => widget.id === id ? { ...widget, visible: false } : widget), t("Tarjeta oculta."))
            } : undefined} /> : <div className="rounded-card border border-line bg-surface p-5"><WidgetSkeleton lines={6} /></div>}
        </div>
        {draft && <DashboardCustomizer business={business} settings={draft.settings} identity={draft.identity} tab={tab} busy={busy} dirty={dirty} onTab={setTab}
            onSettings={change} onIdentity={next => { setDraft(current => current && { ...current, identity: { ...current.identity, ...next } }); }} onCancel={() => dirty ? setDiscarding(true) : close()} onSave={save} />}
        {discarding && <DiscardDraftDialog question={t("¿Descartar los cambios de tu dashboard?")} description={t("Volverás a ver tu diseño anterior. Tus citas y tus datos no cambian.")}
            onKeep={() => setDiscarding(false)} onDiscard={close} />}
    </HomeProvider>;
}
