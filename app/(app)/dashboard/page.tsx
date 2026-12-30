"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { coverHex } from "@/app/lib/business-cover";
import Link from "next/link";

import BusinessAppearance from "@/app/components/dashboard/BusinessAppearance";
import { panelPrimary, panelSecondary } from "@/app/components/dashboard/panel-styles";
import BusinessContact from "@/app/components/dashboard/BusinessContact";
import BusinessLocation from "@/app/components/dashboard/BusinessLocation";
import BusinessModeration from "@/app/components/dashboard/BusinessModeration";
import ModeBadge from "@/app/components/ui/ModeBadge";
import AvailabilityPlanner from "@/app/components/dashboard/AvailabilityPlanner";
import AppointmentCalendar from "@/app/components/dashboard/AppointmentCalendar";
import CatalogsServices from "@/app/components/dashboard/CatalogsServices";
import BusinessActivation from "@/app/components/dashboard/BusinessActivation";
import OwnerHome from "@/app/components/dashboard/OwnerHome";
import BusinessDashboard from "@/app/components/dashboard/home/BusinessDashboard";
import type { OwnerDestination } from "@/app/components/dashboard/home/home-context";
import { useTheme } from "@/app/components/theme/use-theme";
import { accentStyle } from "@/app/lib/dashboard-accent";
import { logoUrl } from "@/app/lib/business-image";
import NewAppointmentDrawer from "@/app/components/dashboard/new-appointment/NewAppointmentDrawer";
import type { AppointmentStart } from "@/app/components/dashboard/new-appointment/new-appointment";
import { calendarDate } from "@/app/lib/calendar";
import BusinessSelector from "@/app/components/dashboard/BusinessSelector";
import { SidebarBusinessIdentity } from "@/app/components/layout/SidebarSlots";
import PageLayout, { PageCrumb, PageHeader } from "@/app/components/layout/PageLayout";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import SectionNavigation from "@/app/components/ui/SectionNavigation";
import Button from "@/app/components/ui/Button";
import { apiGet } from "@/app/lib/api/client";
import { User } from "@/app/types/types";
import { useUrlPlace, writePlace } from "@/app/lib/url-place";
import { rememberBusinessSelection, restoreBusinessSelection } from "@/app/lib/business-selection";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import DiscardDraftDialog from "@/app/components/ui/DiscardDraftDialog";
import { t } from "@/app/lib/i18n";
import { loadOwnedBusinesses, type OwnedBusiness as Business } from "@/app/lib/owned-businesses";

type Tab =
    | "overview"
    | "catalogs"
    | "availability"
    | "appointments"
    | "moderation"
    | "location"
    | "reservations"
    | "statistics"
    | "subscription";

/** El nombre de cada sección en la dirección. Cambiarlo rompe los enlaces guardados. */
const tabPlaces: Record<Tab, string> = {
    overview: "inicio", appointments: "agenda", reservations: "reservas", moderation: "clientes", catalogs: "servicios",
    availability: "disponibilidad", statistics: "estadisticas", location: "negocio", subscription: "suscripcion"
};

type AvailabilityExit = { kind: "business"; id: number } | { kind: "tab"; id: Tab; /** Cita que se abre al llegar a la Agenda. */ open?: { day: string; id: number } };

const tabs: { id: Tab; label: string; icon: AppIconName; hint: string }[] = [
    { id: "overview", get label() { return t("Inicio"); }, icon: "panel", get hint() { return t("Resumen de tu negocio."); } },
    { id: "appointments", get label() { return t("Agenda"); }, icon: "calendar", get hint() { return t("Consulta y organiza tus citas."); } },
    { id: "reservations", get label() { return t("Reservas"); }, icon: "reservations", get hint() { return t("Todas las citas: las que reservan tus clientes y las que agendas tú."); } },
    { id: "moderation", get label() { return t("Clientes"); }, icon: "clients", get hint() { return t("Las personas que tienen o han tenido citas contigo."); } },
    { id: "catalogs", get label() { return t("Servicios"); }, icon: "services", get hint() { return t("Gestiona los servicios que tus clientes pueden reservar."); } },
    { id: "availability", get label() { return t("Disponibilidad"); }, icon: "hours", get hint() { return t("Define cuándo pueden reservar tus clientes."); } },
    { id: "statistics", get label() { return t("Estadísticas"); }, icon: "statistics", get hint() { return t("Descubre cómo va tu negocio."); } },
    { id: "location", get label() { return t("Mi negocio"); }, icon: "business", get hint() { return t("Cómo te ven y te encuentran tus clientes."); } },
    { id: "subscription", get label() { return t("Suscripción"); }, icon: "subscription", get hint() { return t("El estado de tu plan en Virtual Buddy."); } }
];

export default function DashboardPage() {
    const [user, setUser] = useState<User | null>(null);
    const [businesses, setBusinesses] = useState<Business[]>([]);
    const [selectedBusiness, setSelectedBusiness] = useState<number | null>(
        null
    );
    const [tab, rememberTab] = useUrlPlace<Tab>("seccion", tabPlaces, "overview");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadCount, setReloadCount] = useState(0);
    const [creating, setCreating] = useState(false);
    const [editingAvailability, setEditingAvailability] = useState(false);
    const [availabilityAction, setAvailabilityAction] = useState<"block" | "group">();
    const dark = useTheme().resolved === "dark";
    const [homeAccent, setHomeAccent] = useState("petroleo");
    /** Citas agendadas desde aquí: cada una actualiza lo que está en pantalla. */
    const [created, setCreated] = useState(0);
    const [newAppointment, setNewAppointment] = useState<{ key: number; start: AppointmentStart } | null>(null);
    const [openAppointment, setOpenAppointment] = useState<{ visit: number; id?: number }>({ visit: 0 });
    const availabilityDraft = useRef({ dirty: false, busy: false });
    const [pendingExit, setPendingExit] = useState<{ target: AvailabilityExit; trigger: HTMLElement | null } | null>(null);
    const [navigationError, setNavigationError] = useState("");
    const [navigationAttempt, setNavigationAttempt] = useState(0);
    const switchErrorRef = useRef<HTMLParagraphElement>(null);
    const onAvailabilityDraftChange = useCallback((state: { dirty: boolean; busy: boolean }) => {
        const wasBusy = availabilityDraft.current.busy;
        availabilityDraft.current = state;
        if (wasBusy && !state.busy) setNavigationError("");
    }, []);
    useEffect(() => { if (navigationError) switchErrorRef.current?.focus(); }, [navigationError, navigationAttempt]);
    // Element id to focus after the next render; the button or form being left unmounts with the focus.
    const pendingFocus = useRef<string | null>(null);

    useEffect(() => {
        if (!pendingFocus.current) return;
        const target = document.getElementById(pendingFocus.current);
        if (!target) return;
        target.focus();
        pendingFocus.current = null;
    });

    /** La vista y el día pertenecen a la sección que se deja. */
    function setTab(id: Tab) {
        writePlace({ vista: null, dia: null });
        setAvailabilityAction(undefined);
        setOpenAppointment(current => ({ visit: current.visit }));
        rememberTab(id);
    }

    function openCreate() {
        setNavigationError("");
        setCreating(true);
        window.scrollTo(0, 0);
    }

    function cancelCreate() {
        setCreating(false);
        pendingFocus.current = "new-business-button";
        window.scrollTo(0, 0);
    }

    function selectBusiness(id: number) {
        if (!user || !businesses.some(item => item.id === id)) return;
        setNavigationError("");
        writePlace({ vista: null, dia: null });
        setSelectedBusiness(id);
        rememberBusinessSelection(user.id, id);
        pendingFocus.current = "business-title";
    }

    function completeAvailabilityExit(target: AvailabilityExit) {
        if (target.kind === "business") selectBusiness(target.id);
        else if (target.open) {
            setNavigationError("");
            openAgendaDay(target.open.day);
            const { id } = target.open;
            setOpenAppointment(current => ({ visit: current.visit + 1, id }));
        } else {
            setNavigationError("");
            setTab(target.id);
            pendingFocus.current = `dashboard-tab-${target.id}`;
        }
    }

    function requestAvailabilityExit(target: AvailabilityExit) {
        if (availabilityDraft.current.busy) {
            // Otro clic en el mismo destino también debe volver a enfocar el aviso.
            setNavigationAttempt(attempt => attempt + 1);
            setNavigationError(target.kind === "business"
                ? tab === "overview" ? t("Espera a que termine el guardado antes de cambiar de negocio.") : t("Espera a que termine la publicación de disponibilidad antes de cambiar de negocio.")
                : tab === "overview" ? t("Espera a que termine el guardado antes de cambiar de sección.") : t("Espera a que termine la publicación de disponibilidad antes de cambiar de sección."));
        } else if (availabilityDraft.current.dirty) {
            setPendingExit({ target, trigger: document.activeElement instanceof HTMLElement ? document.activeElement : null });
        } else completeAvailabilityExit(target);
    }

    function requestBusinessChange(id: number) {
        if (id !== selectedBusiness && businesses.some(item => item.id === id)) requestAvailabilityExit({ kind: "business", id });
    }

    function requestTabChange(id: Tab) {
        if (id !== tab) requestAvailabilityExit({ kind: "tab", id });
    }

    function openAgendaDay(day: string) {
        setTab("appointments");
        // Agenda se abre en el día que indica la dirección.
        writePlace({ dia: day });
        pendingFocus.current = "business-title";
    }

    function startAppointment(start: AppointmentStart = {}) {
        setNavigationError("");
        setNewAppointment(current => ({ key: (current?.key ?? 0) + 1, start }));
    }
    /** El botón de la Agenda usa el día que se está viendo, si todavía no pasó. */
    function startFromHeader() {
        const day = tab === "appointments" ? new URLSearchParams(window.location.search).get("dia") : null;
        startAppointment(day && day >= calendarDate(new Date()) ? { day } : {});
    }
    function viewAppointment(day: string, id: number) {
        setNewAppointment(null);
        requestAvailabilityExit({ kind: "tab", id: "appointments", open: { day, id } });
    }

    function openFromHome(destination: OwnerDestination) {
        if (destination === "new-appointment") return startAppointment();
        const action = destination === "block" || destination === "group" ? destination : undefined;
        setTab(action ? "availability" : destination as Tab);
        setAvailabilityAction(action);
        pendingFocus.current = "business-title";
    }

    function updateBusiness(id: number, fields: Partial<Business>) {
        setBusinesses(previous => previous.map(item => item.id === id ? { ...item, ...fields } : item));
    }

    function keepAvailabilityDraft() {
        const trigger = pendingExit?.trigger;
        setPendingExit(null);
        requestAnimationFrame(() => { if (trigger?.isConnected) trigger.focus(); });
    }

    useEffect(() => {
        let active = true;
        apiGet<User>("/api/v1/auth/me")
            .then(me => {
                if (!active) return;
                if (!me.ok) {
                    setError(me.status === 401 ? t("Inicia sesión para gestionar tus negocios.") : me.message);
                    setUser(null);
                    return null;
                }
                setUser(me.data);
                return loadOwnedBusinesses(me.data.id, () => active).then(result => {
                    if (!active || !result) return;
                    if (!result.ok) {
                        setError(result.message);
                        return;
                    }
                    const list = result.data;
                    setBusinesses(list);
                    setSelectedBusiness(
                        prev => restoreBusinessSelection(me.data.id, list.map(b => b.id), prev)
                    );
                });
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [reloadCount]);

    if (loading) {
        return (
            <>
                <p role="status" className="text-neutral-500">{t("Cargando tu panel…")}</p>
            </>
        );
    }

    if (error || !user) return <PageLayout>
        <PageHeader title={t("No se pudo cargar el panel")} />
        <RequestFeedback loading={t("Cargando tu panel…")} error={error || t("No se pudo cargar tu cuenta.")}
            successFocusId="business-title"
            onRetry={() => { pendingFocus.current = "business-title"; setError(null); setLoading(true); setReloadCount(n => n + 1); }} />
        {!user && <Link className="inline-flex min-h-11 items-center text-brand-700 underline" href="/login?intent=business">{t("Iniciar sesión")}</Link>}
    </PageLayout>;

    if (!businesses.length) return <BusinessActivation />;

    const business =
        businesses.find(b => b.id === selectedBusiness) ?? businesses[0];
    const current = tabs.find(item => item.id === tab) ?? tabs[0];
    const exitTarget = pendingExit?.target;
    // A long list needs the search; up to eight, the card in the menu is enough.
    const searchable = businesses.length > 8;

    return (
        <>
            {pendingExit && exitTarget && <DiscardDraftDialog
                question={tab === "overview" ? t("¿Descartar los cambios de tu dashboard?") : exitTarget.kind === "business" ? t("¿Descartar la disponibilidad y cambiar de negocio?") : t("¿Descartar la disponibilidad y cambiar de sección?")}
                description={tab === "overview" ? t("El diseño y la identidad de {name} quedarán como estaban.", { name: business.name }) : exitTarget.kind === "business"
                    ? t("Cambiar de {name} a {name2} descartará las fechas, exclusiones y horas sin guardar. Los horarios publicados y las reservas se conservan.", { name: business.name, name2: businesses.find(item => item.id === exitTarget.id)?.name ?? t("otro negocio") })
                    : t("Ir a {label} descartará las fechas, exclusiones y horas sin guardar de {name}. Los horarios publicados y las reservas se conservan.", { label: tabs.find(item => item.id === exitTarget.id)?.label, name: business.name })}
                onKeep={keepAvailabilityDraft} onDiscard={() => {
                    const target = exitTarget;
                    availabilityDraft.current = { dirty: false, busy: false };
                    setPendingExit(null);
                    completeAvailabilityExit(target);
                }} />}

            {creating && <BusinessActivation onCancel={cancelCreate} />}
            {/* The appointment detail paints the client's initials with this color. */}
            <div hidden={creating} style={{ "--business-color": coverHex(business.coverColor), ...(tab === "overview" ? accentStyle(homeAccent, dark) : {}) } as CSSProperties}>
            {!creating && <SidebarBusinessIdentity name={business.name} color={business.coverColor} logo={logoUrl(business)}
                businesses={searchable ? [] : businesses} selected={business.id} onSelect={requestBusinessChange}>
                {searchable && <BusinessSelector businesses={businesses} selected={business.id} onSelect={requestBusinessChange} />}
            </SidebarBusinessIdentity>}
            <PageCrumb>{current.label}</PageCrumb>
            <PageLayout>
            <PageHeader id="business-title" title={<>{current.label}<span className="sr-only"> · {business.name}</span></>} description={tab === "overview" ? undefined : current.hint}
                status={tab === "availability" && !creating && <span role="status"><ModeBadge editing={editingAvailability} /></span>}
                primaryAction={tab === "overview" ? <Button type="button" onClick={() => requestTabChange("appointments")}>{t("Ver agenda")}</Button>
                    : (tab === "appointments" || tab === "reservations") && <button type="button" aria-haspopup="dialog" onClick={startFromHeader} className={panelPrimary}><AppIcon name="plus" className="size-4 shrink-0" />{t("Nueva cita")}</button>}
                secondaryActions={tab === "appointments" ? <button type="button" onClick={() => requestTabChange("availability")} className={panelSecondary}>
                    <AppIcon name="edit" className="size-4 shrink-0" />{t("Modificar horario")}</button> : tab === "location" && <button id="new-business-button" type="button" className={panelSecondary} onClick={openCreate}>
                    <span aria-hidden="true">+</span> {t("Solicitar otro negocio")}</button>}>
                {/* On a phone the menu that names the business is closed. */}
                {businesses.length > 1 && tab !== "overview" && <p aria-hidden="true" className="mt-0.5 text-sm font-semibold break-words text-brand-700 md:hidden">{business.name}</p>}
            </PageHeader>

            {navigationError && <p ref={switchErrorRef} tabIndex={-1} role="alert"
                className="rounded-xl border border-danger-200 bg-surface p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-brand-700">{navigationError}</p>}

            {error && (
                <p className="text-sm text-danger-600">{error}</p>
            )}

            <SectionNavigation label={t("Gestión de tu negocio")} activeKey={tab} sidebar={!creating}>
                {tabs.map(t => (
                    <button
                        key={t.id}
                        id={`dashboard-tab-${t.id}`}
                        aria-pressed={tab === t.id}
                        type="button"
                        onClick={() => requestTabChange(t.id)}
                        className={`
                            inline-flex items-center gap-3 min-h-11 rounded-t-lg px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-brand-700
                            ${tab === t.id
                                ? "border-b-2 border-brand-600 text-brand-600"
                                : "text-neutral-500 hover:text-neutral-700"}
                        `}
                    >
                        <AppIcon name={t.icon} className="size-4 shrink-0" />{t.label}
                    </button>
                ))}
                <Link href="/profile" className="inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium text-muted hover:text-brand"><AppIcon name="settings" className="mr-3 size-4 shrink-0" />{t("Ajustes")}</Link>
            </SectionNavigation>

            {tab === "overview" && <BusinessDashboard key={business.id} business={business} businesses={businesses} user={user}
                onSelect={requestBusinessChange} onAction={openFromHome} onBusinessChange={fields => updateBusiness(business.id, fields)}
                onDraftStateChange={onAvailabilityDraftChange} onAccentChange={setHomeAccent} refresh={created} />}
            {(tab === "statistics" || tab === "subscription") && <OwnerHome key={business.id} businessId={business.id} section={tab} />}
            {tab === "catalogs" && (
                <CatalogsServices key={business.id} businessId={business.id} />
            )}
            {tab === "availability" && (
                <AvailabilityPlanner key={business.id} businessId={business.id} ownerId={user.id} initialAction={availabilityAction} onDraftStateChange={onAvailabilityDraftChange} onEditingChange={setEditingAvailability}
                    refresh={created} onCreate={(day, start, end) => startAppointment({ day, start, end })} />
            )}
            {(tab === "appointments" || tab === "reservations") && (
                <AppointmentCalendar
                    mode="business"
                    key={`${business.id}:${tab}:${openAppointment.visit}`}
                    title={current.label}
                    initialView={tab === "reservations" ? "list" : "day"}
                    remember
                    onOpenDay={openAgendaDay}
                    refresh={created}
                    openId={openAppointment.id}
                    onCreate={(day, start, end) => startAppointment({ day, start, end })}
                    ownerId={user.id}
                    businessId={business.id}
                />
            )}
            {tab === "location" && (
                <div className="grid gap-4 xl:grid-cols-2">
                    <div className="min-w-0 xl:col-span-2"><BusinessAppearance key={`cover:${business.id}`} businessId={business.id} name={business.name} cover={business} logo={logoUrl(business)}
                        onSave={cover => updateBusiness(business.id, cover)} /></div>
                    <BusinessLocation key={business.id} businessId={business.id} cantonCode={business.cantonCode}
                        onSave={cantonCode => updateBusiness(business.id, { cantonCode })} />
                    <BusinessContact key={`contact:${business.id}`} businessId={business.id} whatsapp={business.whatsapp ?? null}
                        onSave={whatsapp => updateBusiness(business.id, { whatsapp })} />
                </div>
            )}
            {tab === "moderation" && (
                <BusinessModeration key={business.id} businessId={business.id} businessName={business.name} ownerId={user.id} refresh={created}
                    onNew={client => startAppointment({ client })} onOpen={viewAppointment} />
            )}
            </PageLayout>
            {newAppointment && !creating && <NewAppointmentDrawer key={`${business.id}:${newAppointment.key}`} business={business} ownerId={user.id} start={newAppointment.start} onClose={() => setNewAppointment(null)}
                onCreated={() => setCreated(value => value + 1)} onView={viewAppointment} />}
            </div>
        </>
    );
}
