"use client";

import { SidebarSlotsContext } from "@/app/components/layout/SidebarSlots";
import AccountMenu from "@/app/components/layout/AccountMenu";
import LanguageSwitch from "@/app/components/i18n/LanguageSwitch";
import { syncAccountLanguage } from "@/app/components/i18n/language";
import ThemeSwitcher from "@/app/components/theme/ThemeSwitcher";
import { syncAccountTheme } from "@/app/components/theme/use-theme";
import NotificationBell from "@/app/components/notifications/NotificationBell";
import NotificationCenter from "@/app/components/notifications/NotificationCenter";
import { CrumbItem } from "@/app/components/layout/PageLayout";
import Brand from "@/app/components/ui/Brand";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { apiGet, apiPost } from "@/app/lib/api/client";
import { isPrivatePath, loginHrefForPath, sessionLoginHref } from "@/app/lib/auth-navigation";
import { onUnauthenticated } from "@/app/lib/session-ended";
import LegalGate from "@/app/components/legal/LegalGate";
import { preloadAlerts, runRequest } from "@/app/components/ui/alerts";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import { t } from "@/app/lib/i18n";
import { User } from "@/app/types/types";

const navItems: { href: string; label: string; icon: AppIconName }[] = [
    { href: "/dashboard", get label() { return t("Panel"); }, icon: "panel" },
    { href: "/explore", get label() { return t("Explorar"); }, icon: "explore" },
    { href: "/my-appointments", get label() { return t("Mis citas"); }, icon: "calendar" },
    { href: "/notifications", get label() { return t("Notificaciones"); }, icon: "notifications" },
    { href: "/profile", get label() { return t("Mi perfil"); }, icon: "profile" },
    { href: "/help", get label() { return t("Ayuda"); }, icon: "help" }
];

/** Always readable, so a person can decide before accepting. */
const openWithoutAcceptance = ["/legal", "/privacy", "/terms", "/help"];

/** Los tramos fijos de la ruta. El último lo pone la página cuando depende de su contenido. */
function trailFor(pathname: string): { label: string; href?: string }[] {
    if (pathname === "/dashboard") return [{ label: t("Gestión") }];
    if (pathname.startsWith("/admin")) return [{ label: t("Administración") }];
    if (pathname.startsWith("/businesses/") || pathname.startsWith("/services/")) return [{ label: t("Explorar"), href: "/explore" }];
    const page = navItems.find(item => item.href === pathname)?.label ?? { "/legal": t("Privacidad y condiciones"), "/privacy": t("Privacidad"), "/terms": t("Condiciones de uso") }[pathname];
    return page ? [{ label: t("Tu cuenta") }, { label: page }] : [{ label: "Virtual Buddy" }];
}

const AccountContext = createContext<{ user: User | null; updateAccount: (user: User) => void }>({ user: null, updateAccount: () => {} });
export const useAppAccount = () => useContext(AccountContext);

/** Un segundo de margen, para preguntar cuando la sesión ya venció. */
const deadlineFrom = (account: User) => typeof account.sessionSeconds === "number" ? Date.now() + account.sessionSeconds * 1000 + 1000 : null;

export default function AppLayout({ children }: { children: React.ReactNode }) {
    const [sidebarNavigation, setSidebarNavigation] = useState<HTMLDivElement | null>(null);
    const [sidebarIdentity, setSidebarIdentity] = useState<HTMLDivElement | null>(null);
    const [crumb, setCrumb] = useState<HTMLElement | null>(null);
    const router = useRouter();
    const pathname = usePathname();

    const [menuOpen, setMenuOpen] = useState(false);
    useEffect(preloadAlerts, []);
    const main = useRef<HTMLElement>(null);
    const menuButton = useRef<HTMLButtonElement>(null);
    function closeNavigation() {
        setMenuOpen(false);
        if (menuOpen) requestAnimationFrame(() => {
            // Si hay un aviso de borrador, su botón conserva el foco.
            if (!document.querySelector('dialog[open], .vb-swal, [role="alertdialog"], [role="dialog"]')) main.current?.focus({ preventScroll: true });
        });
    }
    /** El enlace de la página actual no navega: borraría de la dirección la sección en la que está la persona. */
    function stayOrGo(event: MouseEvent, href: string) {
        if (href === pathname && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) event.preventDefault();
        closeNavigation();
    }
    const previousPath = useRef(pathname);
    useEffect(() => {
        if (previousPath.current !== pathname) {
            main.current?.scrollTo({ top: 0 });
            main.current?.focus({ preventScroll: true });
            previousPath.current = pathname;
        }
    }, [pathname]);
    const [user, setUser] = useState<User | null>(null);
    const [sessionError, setSessionError] = useState("");
    const [retry, setRetry] = useState(0);
    const [loggingOut, setLoggingOut] = useState(false);
    const [loading, setLoading] = useState(true);
    /** Momento en que vence la sesión, según el servidor. */
    const [deadline, setDeadline] = useState<number | null>(null);
    const [ended, setEnded] = useState(false);
    const checking = useRef(false);

    useEffect(() => {
        let active = true;
        apiGet<User>("/api/v1/auth/me")
            .then(result => {
                if (!active) return;
                if (result.ok) { syncAccountTheme(result.data.theme); syncAccountLanguage(result.data.locale); }
                setUser(result.ok ? result.data : null);
                setDeadline(result.ok ? deadlineFrom(result.data) : null);
                setSessionError(!result.ok && result.status !== 401 ? result.message : "");
            })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [retry]);

    // Antes de salir se confirma con el servidor: en otra pestaña se pudo haber iniciado sesión de nuevo.
    const signedIn = Boolean(user);
    const confirmSession = useCallback(async () => {
        if (checking.current) return;
        checking.current = true;
        try {
            const result = await apiGet<User>("/api/v1/auth/me");
            if (result.ok) { syncAccountTheme(result.data.theme); setUser(result.data); setDeadline(deadlineFrom(result.data)); }
            else if (result.status === 401) setEnded(true);
        } finally { checking.current = false; }
    }, []);
    useEffect(() => {
        if (!signedIn || ended) return;
        const stopListening = onUnauthenticated(confirmSession);
        const timer = deadline === null ? undefined : window.setTimeout(confirmSession, Math.max(1000, deadline - Date.now()));
        // Con la computadora dormida el reloj se detiene: se revisa al volver a la pestaña.
        const returned = () => { if (document.visibilityState === "visible" && deadline !== null && Date.now() >= deadline) confirmSession(); };
        document.addEventListener("visibilitychange", returned);
        window.addEventListener("focus", returned);
        return () => {
            stopListening();
            window.clearTimeout(timer);
            document.removeEventListener("visibilitychange", returned);
            window.removeEventListener("focus", returned);
        };
    }, [signedIn, ended, deadline, confirmSession]);
    const leaving = ended || (!loading && !signedIn && !sessionError && isPrivatePath(pathname));
    useEffect(() => {
        if (!leaving) return;
        router.replace(sessionLoginHref(pathname, ended));
        router.refresh();
    }, [leaving, ended, pathname, router]);

    function goBack() {
        setMenuOpen(false);
        if (window.history.length > 1) router.back();
        else router.replace("/explore");
    }

    async function handleLogout() {
        if (loggingOut) return;
        setLoggingOut(true);
        const result = await runRequest({ busy: t("Cerrando sesión…"), failed: t("No pudimos cerrar tu sesión"), request: () => apiPost("/api/v1/auth/logout") });
        if (!result.ok) { setLoggingOut(false); return; }
        router.push("/login");
        router.refresh();
    }

    const displayedUser = leaving ? null : user;
    const mustAccept = Boolean(user?.legalPending?.length) && !openWithoutAcceptance.includes(pathname);
    const items = displayedUser ? [...(displayedUser.capabilities?.superAdmin ? [{ href: "/admin", label: t("Administración"), icon: "panel" as const }] : []), ...navItems] : navItems.filter(item => item.href === "/explore" || item.href === "/help");
    const isActive = (href: string) => pathname === href || (href === "/explore" && (pathname.startsWith("/businesses/") || pathname.startsWith("/services/")));

    const trail = trailFor(pathname);

    return (
        <AccountContext.Provider value={{ user: displayedUser, updateAccount: setUser }}>
        <SidebarSlotsContext.Provider value={{ navigation: sidebarNavigation, identity: sidebarIdentity, crumb, collapseMenu: closeNavigation }}>
        <NotificationCenter userId={displayedUser?.id ?? null} path={pathname}>
        <div className="app-shell flex min-h-screen flex-col bg-canvas text-ink md:h-dvh md:flex-row md:overflow-hidden">
            <a href="#main-content" className="fixed top-2 left-2 z-50 -translate-y-24 rounded-lg bg-brand-700 px-4 py-3 font-semibold text-on-brand focus:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">{t("Saltar al contenido")}</a>
            <aside onKeyDown={event => {
                if (event.key === "Escape" && menuOpen) {
                    event.preventDefault();
                    setMenuOpen(false);
                    menuButton.current?.focus();
                }
            }} className="app-sidebar flex min-w-0 flex-col border-b md:h-dvh md:w-52 md:shrink-0 md:overflow-y-auto md:border-r md:border-b-0 lg:w-60">
                <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3 md:px-5 md:py-5">
                    <Link
                        href="/dashboard"
                        onClick={event => stayOrGo(event, "/dashboard")}
                        className="inline-flex min-h-11 items-center gap-2.5 text-xl font-bold tracking-tight whitespace-nowrap md:max-lg:text-base text-brand-deep"
                    >
                        <Brand />
                    </Link>
                    {/* En Panel el celular no muestra la barra superior. */}
                    {displayedUser && pathname === "/dashboard" && <div className="ml-auto md:hidden"><ThemeSwitcher onDark /></div>}
                    <button ref={menuButton} type="button" aria-expanded={menuOpen} aria-controls="application-navigation" onClick={() => setMenuOpen(!menuOpen)}
                        className="min-h-11 rounded-lg border border-brand-200 px-3 text-sm font-semibold text-brand-800 focus-visible:outline-2 focus-visible:outline-brand-600 md:hidden">
                        {menuOpen ? t("Cerrar menú") : t("Menú")}
                    </button>
                </div>
                <div id="application-navigation" className={`${menuOpen ? "flex" : "hidden"} min-h-0 flex-1 flex-col md:flex`}>

                <div ref={setSidebarIdentity} />
                <div ref={setSidebarNavigation} />
                <p className="sidebar-group-label px-7 pt-5 text-xs font-medium">{t("Tu cuenta")}</p>
                <nav aria-label={t("Menú principal")} className="app-navigation flex flex-col gap-0.5 px-4 py-2">
                    {items.map(item => (
                        <Link
                            key={item.href}
                            href={item.href}
                            aria-current={isActive(item.href) ? "page" : undefined}
                            onClick={event => stayOrGo(event, item.href)}
                            className={`
                                flex min-h-(--app-control) items-center gap-3 rounded-control px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-brand-700
                                ${isActive(item.href)
                                    ? "bg-brand-soft font-semibold text-brand-strong"
                                    : "text-muted hover:bg-neutral-50 hover:text-ink"}
                            `}
                        >
                            <AppIcon name={item.icon} className="size-4 shrink-0" />
                            {item.label}
                        </Link>
                    ))}
                </nav>

                <div className="sidebar-account mt-auto border-t p-4">
                    {loading ? <p role="status" className="text-sm text-neutral-600">{t("Cargando tu cuenta…")}</p> : displayedUser ? (
                        <>
                            <Link href="/profile" onClick={closeNavigation} className="flex min-h-11 min-w-0 items-center rounded text-sm font-medium text-ink underline decoration-brand-200 focus-visible:outline-2 focus-visible:outline-brand-600"><span className="truncate">{displayedUser.name}</span></Link>
                            <p className="truncate text-xs text-muted">{displayedUser.email}</p>
                            <button type="button" onClick={handleLogout} disabled={loggingOut} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded text-sm font-medium text-danger-700 hover:underline focus-visible:outline-2">
                                <AppIcon name="logout" className="size-4" /> {loggingOut ? t("Cerrando sesión…") : t("Cerrar sesión")}
                            </button>
                        </>
                    ) : (
                        <Link href={loginHrefForPath(pathname)} onClick={closeNavigation} className="inline-flex min-h-11 items-center gap-2 rounded text-sm font-semibold text-brand-700 hover:underline focus-visible:outline-2">
                            <AppIcon name="login" className="size-4" /> {t("Iniciar sesión")}</Link>
                    )}
                </div>
                </div>
            </aside>

            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                <header aria-label={t("Barra superior")} className={`sticky top-0 z-40 ${pathname === "/dashboard" ? "hidden md:flex" : "flex"} h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-4 sm:px-6 md:relative lg:px-8`}>
                    <div className="flex min-w-0 items-center gap-2">
                        {pathname !== "/dashboard" && <button type="button" onClick={goBack} aria-label={t("Volver a la página anterior")} title={t("Volver a la página anterior")}
                            className="-ml-2 inline-flex min-h-(--app-control) shrink-0 items-center gap-2 rounded-control px-2 text-sm font-medium text-brand-strong hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
                            <AppIcon name="back" className="size-[1.125rem]" /> {t("Volver")}</button>}
                        <nav aria-label={t("Ruta")} className={`hidden min-w-0 items-center gap-1.5 text-sm sm:flex ${pathname === "/dashboard" ? "" : "md:hidden lg:flex"}`}>
                            {trail.map((step, index) => <CrumbItem key={step.label} first={!index} current={index > 0}>{step.href ? <Link href={step.href} className="rounded hover:text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-brand-700">{step.label}</Link> : step.label}</CrumbItem>)}
                            <span ref={setCrumb} className="contents" />
                        </nav>
                    </div>
                    <nav aria-label={t("Accesos rápidos")} className="flex shrink-0 items-center gap-2">
                        {displayedUser && <Link href={pathname === "/dashboard" || pathname.startsWith("/admin") ? "/my-appointments" : "/dashboard"} className="hidden min-h-(--app-control) items-center gap-2 rounded-control border border-line px-3 text-sm font-medium text-ink hover:border-neutral-300 hover:bg-neutral-50 sm:inline-flex"><AppIcon name={pathname === "/dashboard" ? "profile" : "panel"} className="size-[1.125rem]" />{pathname === "/dashboard" || pathname.startsWith("/admin") ? t("Mi espacio personal") : t("Gestionar negocio")}</Link>}
                        {displayedUser ? <>
                            <ThemeSwitcher />
                            <NotificationBell />
                            <AccountMenu name={displayedUser.name} email={displayedUser.email} loggingOut={loggingOut} onLogout={() => void handleLogout()} />
                        </> : !loading && <><LanguageSwitch /><Link href={loginHrefForPath(pathname)} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-700">
                            <AppIcon name="login" className="size-4" /> {t("Iniciar sesión")}</Link></>}
                    </nav>
                </header>
            <main ref={main} id="main-content" tabIndex={-1} className="app-main outline-none min-h-0 min-w-0 flex-1 p-4 sm:p-6 md:overflow-y-auto lg:px-8">
                {sessionError && <div role="alert" className="mb-4 rounded-xl border border-danger-200 bg-surface p-4 text-sm text-danger-800"><p>{t("No se pudo comprobar tu sesión.")} {sessionError}</p><button type="button" className="mt-2 min-h-11 font-semibold underline" onClick={() => { setSessionError(""); setLoading(true); setRetry(n => n + 1); }}>{t("Reintentar conexión")}</button></div>}
                {leaving ? <p role="status" className="text-sm text-neutral-600">{t("Te llevamos a iniciar sesión…")}</p> : mustAccept ? <LegalGate onAccepted={() => {
                    setUser(current => current && { ...current, legalPending: [] });
                    main.current?.focus({ preventScroll: true });
                }} /> : children}
            </main>
            </div>
        </div>
        </NotificationCenter>
        </SidebarSlotsContext.Provider>
        </AccountContext.Provider>
    );
}
