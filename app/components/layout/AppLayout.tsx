"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { apiGet, apiPost } from "@/app/lib/api/client";
import { loginHrefForPath } from "@/app/lib/auth-navigation";
import LegalGate from "@/app/components/legal/LegalGate";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import { User } from "@/app/types/types";

const navItems: { href: string; label: string; icon: AppIconName }[] = [
    { href: "/dashboard", label: "Panel", icon: "panel" },
    { href: "/explore", label: "Explorar", icon: "explore" },
    { href: "/my-appointments", label: "Mis citas", icon: "calendar" },
    { href: "/notifications", label: "Notificaciones", icon: "notifications" },
    { href: "/profile", label: "Mi perfil", icon: "profile" },
    { href: "/help", label: "Ayuda", icon: "help" }
];

/** Always readable, so a person can decide before accepting. */
const openWithoutAcceptance = ["/privacy", "/terms", "/help"];

const AccountContext = createContext<{ updateAccount: (user: User) => void }>({ updateAccount: () => {} });
export const useAppAccount = () => useContext(AccountContext);

export default function AppLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();

    const [menuOpen, setMenuOpen] = useState(false);
    const main = useRef<HTMLElement>(null);
    const menuButton = useRef<HTMLButtonElement>(null);
    function closeNavigation() {
        setMenuOpen(false);
        if (menuOpen) requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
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
    const [logoutError, setLogoutError] = useState("");
    const [loggingOut, setLoggingOut] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        apiGet<User>("/api/v1/auth/me")
            .then(result => {
                if (!active) return;
                setUser(result.ok ? result.data : null);
                setSessionError(!result.ok && result.status !== 401 ? result.message : "");
            })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [retry]);

    function goBack() {
        setMenuOpen(false);
        if (window.history.length > 1) router.back();
        else router.replace("/explore");
    }

    async function handleLogout() {
        if (loggingOut) return;
        setLoggingOut(true);
        setLogoutError("");
        const result = await apiPost("/api/v1/auth/logout");
        if (!result.ok) { setLogoutError(result.message); setLoggingOut(false); return; }
        router.push("/login");
        router.refresh();
    }

    const displayedUser = user;
    const mustAccept = Boolean(user?.legalPending?.length) && !openWithoutAcceptance.includes(pathname);
    const items = user ? [...(user.capabilities?.superAdmin ? [{ href: "/admin", label: "Administración", icon: "panel" as const }] : []), ...navItems] : navItems.filter(item => item.href === "/explore" || item.href === "/help");
    const isActive = (href: string) => pathname === href || (href === "/explore" && (pathname.startsWith("/businesses/") || pathname.startsWith("/services/")));

    return (
        <AccountContext.Provider value={{ updateAccount: setUser }}>
        <div className="flex min-h-screen flex-col bg-canvas text-ink md:h-dvh md:flex-row md:overflow-hidden">
            <a href="#main-content" className="fixed top-2 left-2 z-50 -translate-y-24 rounded-lg bg-indigo-700 px-4 py-3 font-semibold text-white focus:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700">Saltar al contenido</a>
            <aside onKeyDown={event => {
                if (event.key === "Escape" && menuOpen) {
                    event.preventDefault();
                    setMenuOpen(false);
                    menuButton.current?.focus();
                }
            }} className="flex min-w-0 flex-col border-b border-line bg-surface md:h-dvh md:w-52 md:shrink-0 md:overflow-y-auto md:border-r md:border-b-0 lg:w-64">
                <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3 md:px-5 md:py-5">
                    <Link
                        href="/dashboard"
                        onClick={closeNavigation}
                        className="inline-flex min-h-11 items-center text-xl font-bold tracking-tight text-brand"
                    >
                        Virtual Buddy
                    </Link>
                    <button ref={menuButton} type="button" aria-expanded={menuOpen} aria-controls="application-navigation" onClick={() => setMenuOpen(!menuOpen)}
                        className="min-h-11 rounded-lg border border-indigo-200 px-3 text-sm font-semibold text-indigo-800 focus-visible:outline-2 focus-visible:outline-indigo-600 md:hidden">
                        {menuOpen ? "Cerrar menú" : "Menú"}
                    </button>
                </div>
                <div id="application-navigation" className={`${menuOpen ? "flex" : "hidden"} min-h-0 flex-1 flex-col md:flex`}>

                <nav aria-label="Menú principal" className="flex flex-1 flex-wrap gap-1 p-3 md:block md:space-y-1 md:p-4">
                    {items.map(item => (
                        <Link
                            key={item.href}
                            href={item.href}
                            aria-current={isActive(item.href) ? "page" : undefined}
                            onClick={closeNavigation}
                            className={`
                                flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-indigo-700
                                ${isActive(item.href)
                                    ? "bg-brand-soft font-semibold text-brand-strong"
                                    : "text-muted hover:bg-slate-50 hover:text-ink"}
                            `}
                        >
                            <AppIcon name={item.icon} className="size-4 shrink-0" />
                            {item.label}
                        </Link>
                    ))}
                </nav>

                <div className="border-t border-line p-4">
                    {loading ? <p role="status" className="text-sm text-slate-600">Cargando tu cuenta…</p> : displayedUser ? (
                        <>
                            <Link href="/profile" onClick={closeNavigation} className="flex min-h-11 min-w-0 items-center rounded text-sm font-medium text-ink underline decoration-indigo-200 focus-visible:outline-2 focus-visible:outline-indigo-600"><span className="truncate">{displayedUser.name}</span></Link>
                            <p className="truncate text-xs text-muted">{displayedUser.email}</p>
                            <button type="button" onClick={handleLogout} disabled={loggingOut} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded text-sm font-medium text-rose-700 hover:underline focus-visible:outline-2">
                                <AppIcon name="logout" className="size-4" /> {loggingOut ? "Cerrando sesión…" : "Cerrar sesión"}
                            </button>
                            {logoutError && <p role="alert" className="mt-2 text-sm text-rose-800">{logoutError}</p>}
                        </>
                    ) : (
                        <Link href={loginHrefForPath(pathname)} onClick={closeNavigation} className="inline-flex min-h-11 items-center gap-2 rounded text-sm font-semibold text-indigo-700 hover:underline focus-visible:outline-2">
                            <AppIcon name="login" className="size-4" /> Iniciar sesión
                        </Link>
                    )}
                </div>
                </div>
            </aside>

            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                <header aria-label="Barra superior" className="sticky top-0 z-40 flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2 sm:px-6 md:static md:py-3 lg:px-8">
                    <div className="flex min-w-0 items-center gap-3">
                        <button type="button" onClick={goBack} aria-label="Volver a la página anterior" title="Volver a la página anterior"
                            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700">
                            <AppIcon name="back" className="size-5" /> Volver
                        </button>
                        <p className="hidden min-w-0 truncate text-sm font-semibold text-ink sm:block">{items.find(item => isActive(item.href))?.label ?? "Virtual Buddy"}</p>
                    </div>
                    <nav aria-label="Accesos rápidos" className="flex shrink-0 items-center gap-2">
                        {displayedUser ? <>
                            <Link href="/notifications" aria-label="Abrir notificaciones" title="Notificaciones"
                                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-indigo-700">
                                <AppIcon name="notifications" className="size-5" />
                            </Link>
                            <Link href="/profile" aria-label="Abrir mi perfil" title={displayedUser.name}
                                className="inline-flex min-h-11 min-w-0 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-indigo-800 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-indigo-700">
                                <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">{displayedUser.name.trim().charAt(0).toUpperCase()}</span>
                                <span className="hidden max-w-32 truncate lg:inline">{displayedUser.name}</span>
                            </Link>
                        </> : !loading && <Link href={loginHrefForPath(pathname)} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-indigo-700">
                            <AppIcon name="login" className="size-4" /> Iniciar sesión
                        </Link>}
                    </nav>
                </header>
            <main ref={main} id="main-content" tabIndex={-1} className="outline-none min-h-0 min-w-0 flex-1 p-4 sm:p-6 md:overflow-y-auto lg:p-8">
                {sessionError && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-white p-4 text-sm text-rose-800"><p>No se pudo comprobar tu sesión. {sessionError}</p><button type="button" className="mt-2 min-h-11 font-semibold underline" onClick={() => { setSessionError(""); setLoading(true); setRetry(n => n + 1); }}>Reintentar conexión</button></div>}
                {mustAccept ? <LegalGate onAccepted={() => {
                    setUser(current => current && { ...current, legalPending: [] });
                    main.current?.focus({ preventScroll: true });
                }} /> : children}
            </main>
            </div>
        </div>
        </AccountContext.Provider>
    );
}
