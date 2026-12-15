"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

import BusinessLocation from "@/app/components/dashboard/BusinessLocation";
import BusinessModeration from "@/app/components/dashboard/BusinessModeration";
import AvailabilityPlanner from "@/app/components/dashboard/AvailabilityPlanner";
import AppointmentCalendar from "@/app/components/dashboard/AppointmentCalendar";
import CatalogsServices from "@/app/components/dashboard/CatalogsServices";
import BusinessOnboarding from "@/app/components/dashboard/BusinessOnboarding";
import BusinessSelector from "@/app/components/dashboard/BusinessSelector";
import Button from "@/app/components/ui/Button";
import { apiGet } from "@/app/lib/api/client";
import { User } from "@/app/types/types";
import { rememberBusinessSelection, restoreBusinessSelection } from "@/app/lib/business-selection";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import DiscardDraftDialog from "@/app/components/ui/DiscardDraftDialog";
import { loadOwnedBusinesses, type OwnedBusiness as Business } from "@/app/lib/owned-businesses";

interface Service {
    id: number;
    name: string;
    catalogId: number;
    durationMinutes: number;
    state: boolean;
}
interface Catalog {
    id: number;
    name: string;
    businessId: number;
    state: boolean;
    services: Service[];
}
interface Appointment {
    id: number;
    userId: number;
    user?: { name: string; last_name: string };
    serviceId: number;
    status: string;
    dueDate: string;
    state: boolean;
    service: Service & { catalog: { businessId: number } };
}
type Tab =
    | "overview"
    | "catalogs"
    | "availability"
    | "appointments"
    | "moderation"
    | "location";

type AvailabilityExit = { kind: "business"; id: number } | { kind: "tab"; id: Tab } | { kind: "create" };

const tabs: { id: Tab; label: string }[] = [
    { id: "appointments", label: "Agenda" },
    { id: "overview", label: "Resumen" },
    { id: "catalogs", label: "Catálogos y servicios" },
    { id: "availability", label: "Disponibilidad" },
    { id: "location", label: "Ubicación" },
    { id: "moderation", label: "Moderación" }
];

export default function DashboardPage() {
    const [user, setUser] = useState<User | null>(null);
    const [businesses, setBusinesses] = useState<Business[]>([]);
    const [selectedBusiness, setSelectedBusiness] = useState<number | null>(
        null
    );
    const [tab, setTab] = useState<Tab>("appointments");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadCount, setReloadCount] = useState(0);
    const [creating, setCreating] = useState(false);
    const availabilityDraft = useRef({ dirty: false, busy: false });
    const [availabilityVersion, setAvailabilityVersion] = useState(0);
    const [pendingExit, setPendingExit] = useState<{ target: AvailabilityExit; trigger: HTMLElement | null } | null>(null);
    const [navigationError, setNavigationError] = useState("");
    const switchErrorRef = useRef<HTMLParagraphElement>(null);
    const onAvailabilityDraftChange = useCallback((state: { dirty: boolean; busy: boolean }) => {
        const wasBusy = availabilityDraft.current.busy;
        availabilityDraft.current = state;
        if (wasBusy && !state.busy) setNavigationError("");
    }, []);
    useEffect(() => { if (navigationError) switchErrorRef.current?.focus(); }, [navigationError]);
    // Element id to focus after the next render; the button or form being left unmounts with the focus.
    const pendingFocus = useRef<string | null>(null);

    useEffect(() => {
        if (!pendingFocus.current) return;
        const target = document.getElementById(pendingFocus.current);
        if (!target) return;
        target.focus();
        pendingFocus.current = null;
    });

    function openCreate() {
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
        setSelectedBusiness(id);
        rememberBusinessSelection(user.id, id);
        pendingFocus.current = "business-title";
    }

    function completeAvailabilityExit(target: AvailabilityExit) {
        if (target.kind === "business") selectBusiness(target.id);
        else if (target.kind === "tab") {
            setNavigationError("");
            setTab(target.id);
            pendingFocus.current = `dashboard-tab-${target.id}`;
        } else {
            setNavigationError("");
            openCreate();
        }
    }

    function requestAvailabilityExit(target: AvailabilityExit) {
        if (availabilityDraft.current.busy) {
            setNavigationError(target.kind === "create"
                ? "Espera a que termine la publicación de disponibilidad antes de crear otro negocio."
                : `Espera a que termine la publicación de disponibilidad antes de cambiar de ${target.kind === "business" ? "negocio" : "sección"}.`);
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

    function keepAvailabilityDraft() {
        const trigger = pendingExit?.trigger;
        setPendingExit(null);
        requestAnimationFrame(() => { if (trigger?.isConnected) trigger.focus(); });
    }

    function businessCreated(created: Business) {
        // Show the new business now; the reload then replaces the list with the server's.
        setBusinesses(list => list.some(b => b.id === created.id) ? list : [...list, created]);
        setSelectedBusiness(created.id);
        if (user) rememberBusinessSelection(user.id, created.id);
        setCreating(false);
        setReloadCount(c => c + 1);
        pendingFocus.current = "business-title";
    }

    useEffect(() => {
        let active = true;
        apiGet<User>("/api/v1/auth/me")
            .then(me => {
                if (!active) return;
                if (!me.ok) {
                    setError(me.status === 401 ? "Inicia sesión para gestionar tus negocios." : me.message);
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
                <p role="status" className="text-gray-500">Cargando tu panel…</p>
            </>
        );
    }

    if (error || !user) return <section className="space-y-4">
        <h1 className="text-xl font-bold">No se pudo cargar el panel</h1>
        <RequestFeedback loading="Cargando tu panel…" error={error || "No se pudo cargar tu cuenta."}
            successFocusId="business-title"
            onRetry={() => { pendingFocus.current = "business-title"; setError(null); setLoading(true); setReloadCount(n => n + 1); }} />
        {!user && <Link className="inline-flex min-h-11 items-center text-indigo-700 underline" href="/login?intent=business">Iniciar sesión</Link>}
    </section>;

    if (!businesses.length && !creating) return <>
        <section className="mx-auto max-w-2xl rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-8">
            <h1 id="business-title" tabIndex={-1} className="text-2xl font-bold">Tu cuenta, a tu manera</h1>
            <p className="mt-2 text-slate-600">Puedes reservar servicios y gestionar tus negocios con esta misma cuenta.</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-indigo-50 p-4"><h2 className="font-bold">Quiero reservar una cita</h2><p className="mt-2 text-sm text-slate-600">Explora negocios y elige el horario que te convenga.</p><Link href="/explore" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-indigo-700 px-4 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700">Explorar servicios</Link></div>
                <div className="rounded-xl border border-indigo-100 p-4"><h2 className="font-bold">Quiero gestionar mi negocio</h2><p className="mt-2 text-sm text-slate-600">Publica tus servicios y configura tu disponibilidad.</p><Button id="new-business-button" type="button" className="mt-4" onClick={openCreate}>Crear mi negocio</Button></div>
            </div>
        </section>
    </>;

    if (businesses.length === 0) {
        return (
            <>
                {error && (
                    <p className="mb-4 text-sm text-red-600">
                        {error}
                    </p>
                )}

                <BusinessOnboarding
                    onCreated={businessCreated}
                    onCancel={cancelCreate}
                />
            </>
        );
    }

    const business =
        businesses.find(b => b.id === selectedBusiness) ?? businesses[0];
    const exitTarget = pendingExit?.target;

    return (
        <>
            {pendingExit && exitTarget && <DiscardDraftDialog
                label={exitTarget.kind === "business" ? "Cambiar de negocio con disponibilidad sin guardar" : exitTarget.kind === "create" ? "Crear negocio con disponibilidad sin guardar" : "Salir de disponibilidad sin guardar"}
                question={exitTarget.kind === "business" ? "¿Descartar la disponibilidad y cambiar de negocio?" : exitTarget.kind === "create" ? "¿Descartar la disponibilidad y crear otro negocio?" : "¿Descartar la disponibilidad y cambiar de sección?"}
                description={exitTarget.kind === "business"
                    ? `Cambiar de ${business.name} a ${businesses.find(item => item.id === exitTarget.id)?.name ?? "otro negocio"} descartará las fechas, exclusiones y horas sin guardar. Los horarios publicados y las reservas se conservan.`
                    : exitTarget.kind === "tab"
                        ? `Ir a ${tabs.find(item => item.id === exitTarget.id)?.label} descartará las fechas, exclusiones y horas sin guardar de ${business.name}. Los horarios publicados y las reservas se conservan.`
                        : `Abrir Nuevo negocio descartará las fechas, exclusiones y horas sin guardar de ${business.name}. Los horarios publicados y las reservas se conservan.`}
                onKeep={keepAvailabilityDraft} onDiscard={() => {
                    const target = exitTarget;
                    availabilityDraft.current = { dirty: false, busy: false };
                    setPendingExit(null);
                    // Onboarding hides the panel rather than unmounting it. Only an explicit
                    // discard resets its planner, so cancelled onboarding cannot revive the draft.
                    if (target.kind === "create") setAvailabilityVersion(version => version + 1);
                    completeAvailabilityExit(target);
                }} />}

            {creating && <BusinessOnboarding onCreated={businessCreated} onCancel={cancelCreate} />}
            <div hidden={creating}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 max-w-full">
                    <h1 id="business-title" tabIndex={-1} className="text-2xl font-bold break-words text-gray-900 outline-none">
                        {business.name}
                    </h1>
                    <p className="text-sm break-words text-gray-500">
                        {business.description}
                    </p>
                </div>

                <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
                    {businesses.length > 1 && (
                        <BusinessSelector
                            businesses={businesses}
                            selected={business.id}
                            onSelect={requestBusinessChange}
                        />
                    )}
                    <Button id="new-business-button" type="button" variant="secondary" onClick={() => requestAvailabilityExit({ kind: "create" })}>
                        Nuevo negocio
                    </Button>
                </div>
            </div>

            {navigationError && <p ref={switchErrorRef} tabIndex={-1} role="alert"
                className="mb-4 rounded-xl border border-rose-200 bg-white p-3 text-sm text-rose-800 focus-visible:outline-2 focus-visible:outline-indigo-700">{navigationError}</p>}

            {error && (
                <p className="mb-4 text-sm text-red-600">{error}</p>
            )}

            <div className="mb-6 flex flex-wrap gap-2 border-b border-gray-200">
                {tabs.map(t => (
                    <button
                        key={t.id}
                        id={`dashboard-tab-${t.id}`}
                        aria-pressed={tab === t.id}
                        type="button"
                        onClick={() => requestTabChange(t.id)}
                        className={`
                            min-h-11 rounded-t-lg px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-indigo-700
                            ${tab === t.id
                                ? "border-b-2 border-blue-600 text-blue-600"
                                : "text-gray-500 hover:text-gray-700"}
                        `}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {tab === "overview" && (
                <Overview
                    key={business.id}
                    businessId={business.id}
                    ownerId={business.ownerId}
                />
            )}
            {tab === "catalogs" && (
                <CatalogsServices key={business.id} businessId={business.id} />
            )}
            {tab === "availability" && (
                <AvailabilityPlanner key={`${business.id}:${availabilityVersion}`} businessId={business.id} onDraftStateChange={onAvailabilityDraftChange} />
            )}
            {tab === "appointments" && (
                <AppointmentCalendar
                    mode="business"
                    key={business.id}
                    ownerId={user.id}
                    businessId={business.id}
                    onManageAvailability={() => requestTabChange("availability")}
                />
            )}
            {tab === "location" && (
                <BusinessLocation key={business.id} businessId={business.id} cantonCode={business.cantonCode}
                    onSave={cantonCode => setBusinesses(previous => previous.map(item => item.id === business.id ? { ...item, cantonCode } : item))} />
            )}
            {tab === "moderation" && (
                <BusinessModeration key={business.id} businessId={business.id} businessName={business.name} />
            )}
            </div>
        </>
    );
}


function Overview({
    businessId,
    ownerId
}: {
    businessId: number;
    ownerId: number | null;
}) {
    const [retry, setRetry] = useState(0);
    const requestKey = `${businessId}:${ownerId}:${retry}`;
    const [result, setResult] = useState<{ key: string; catalogs?: Catalog[]; appointments?: Appointment[]; error?: string } | null>(null);
    const current = result?.key === requestKey ? result : null;

    useEffect(() => {
        let active = true;
        if (ownerId === null) return;
        Promise.all([
            apiGet<{ catalogs: Catalog[] }>(`/api/v1/catalog?businessId=${businessId}&state=true&service=true&limit=100`),
            apiGet<{ appointments: Appointment[] }>(`/api/v1/appointment?ownerId=${ownerId}&businessId=${businessId}&state=true&limit=100`)
        ]).then(([catalogs, appointments]) => {
            if (!active) return;
            if (!catalogs.ok) setResult({ key: requestKey, error: catalogs.message });
            else if (!appointments.ok) setResult({ key: requestKey, error: appointments.message });
            else setResult({ key: requestKey, catalogs: catalogs.data.catalogs, appointments: appointments.data.appointments });
        });
        return () => { active = false; };
    }, [ownerId, businessId, requestKey]);

    const error =
        ownerId === null
            ? "Este negocio no tiene un dueño asociado para consultar la agenda. Selecciona otro negocio o contacta con soporte para revisar su configuración."
            : current?.error;

    if (error || !current?.catalogs || !current.appointments) return <RequestFeedback
        loading="Cargando resumen del negocio…" error={error} successFocusId="business-overview-title" onRetry={ownerId === null ? undefined : () => setRetry(n => n + 1)} />;
    const catalogs = current.catalogs;
    const appointments = current.appointments;

    const totalServices = catalogs.reduce(
        (sum, c) => sum + c.services.length,
        0
    );
    const pending = appointments.filter(a => a.status === "pending").length;

    const stats = [
        { label: "Catálogos", value: catalogs.length },
        { label: "Servicios", value: totalServices },
        { label: "Citas pendientes", value: pending },
        { label: "Reservas consultadas", value: appointments.length }
    ];

    return (
        <div className="space-y-4">
            <h2 id="business-overview-title" tabIndex={-1} className="text-lg font-bold focus-visible:outline-2 focus-visible:outline-indigo-600">Resumen del negocio</h2>
            {error && (
                <p className="text-sm text-red-600">{error}</p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {stats.map(s => (
                    <div
                        key={s.label}
                        className="rounded-xl border border-gray-200 bg-white p-6"
                    >
                        <p className="text-sm text-gray-500">{s.label}</p>
                        <p className="mt-1 text-3xl font-bold text-gray-900">
                            {s.value}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
}
