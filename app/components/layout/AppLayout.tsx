"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { apiGet, apiPost } from "@/app/lib/api/client";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import { User } from "@/app/types/types";

const navItems: { href: string; label: string; icon: AppIconName }[] = [
    { href: "/dashboard", label: "Panel", icon: "panel" },
    { href: "/explore", label: "Explorar", icon: "explore" },
    { href: "/my-appointments", label: "Mis citas", icon: "calendar" },
    { href: "/notifications", label: "Notificaciones", icon: "notifications" },
    { href: "/profile", label: "Mi perfil", icon: "profile" }
];

export default function AppLayout({
    children,
    account
}: {
    children: React.ReactNode;
    account?: Pick<User, "name" | "email">;
}) {
    const router = useRouter();
    const pathname = usePathname();

    const [user, setUser] = useState<User | null>(null);
    const [sessionError, setSessionError] = useState("");
    const [retry, setRetry] = useState(0);
    const [logoutError, setLogoutError] = useState("");
    const [loggingOut, setLoggingOut] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        apiGet<User>("/api/v1/auth/me")
            .then(result => {
                setUser(result.ok ? result.data : null);
                setSessionError(!result.ok && result.status !== 401 ? result.message : "");
            })
            .finally(() => setLoading(false));
    }, [retry]);

    async function handleLogout() {
        if (loggingOut) return;
        setLoggingOut(true);
        setLogoutError("");
        const result = await apiPost("/api/v1/auth/logout");
        if (!result.ok) { setLogoutError(result.message); setLoggingOut(false); return; }
        router.push("/login");
        router.refresh();
    }

    if (loading) {
        return (
            <div role="status" className="flex min-h-screen items-center justify-center text-gray-500">
                Cargando tu cuenta…
            </div>
        );
    }

    const displayedUser = account ?? user;

    return (
        <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900 md:flex-row">
            <a href="#main-content" className="fixed top-2 left-2 z-50 -translate-y-24 rounded-lg bg-indigo-700 px-4 py-3 font-semibold text-white focus:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700">Saltar al contenido</a>
            <aside className="flex flex-col border-b border-gray-200 bg-white md:w-56 md:shrink-0 md:border-r md:border-b-0 lg:w-64">
                <div className="border-b border-gray-200 p-6">
                    <Link
                        href="/dashboard"
                        className="text-xl font-bold text-blue-600"
                    >
                        Virtual Buddy
                    </Link>
                </div>

                <nav aria-label="Menú principal" className="flex flex-1 flex-wrap gap-1 p-3 md:block md:space-y-1 md:p-4">
                    {navItems.map(item => (
                        <Link
                            key={item.href}
                            href={item.href}
                            aria-current={pathname === item.href ? "page" : undefined}
                            className={`
                                flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-indigo-700
                                ${pathname === item.href || (item.href === "/explore" && pathname.startsWith("/businesses/"))
                                    ? "bg-indigo-50 text-indigo-800"
                                    : "text-slate-700 hover:bg-slate-50"}
                            `}
                        >
                            <AppIcon name={item.icon} className="size-4 shrink-0" />
                            {item.label}
                        </Link>
                    ))}
                </nav>

                <div className="border-t border-gray-200 p-4">
                    {displayedUser ? (
                        <>
                            <p className="truncate text-sm font-medium text-gray-900">{displayedUser.name}</p>
                            <p className="truncate text-xs text-gray-500">{displayedUser.email}</p>
                            <button type="button" onClick={handleLogout} disabled={loggingOut} className="mt-3 inline-flex items-center gap-2 rounded text-sm font-medium text-rose-700 hover:underline focus-visible:outline-2">
                                <AppIcon name="logout" className="size-4" /> {loggingOut ? "Cerrando sesión…" : "Cerrar sesión"}
                            </button>
                            {logoutError && <p role="alert" className="mt-2 text-sm text-rose-800">{logoutError}</p>}
                        </>
                    ) : (
                        <Link href="/login" className="inline-flex items-center gap-2 rounded text-sm font-semibold text-indigo-700 hover:underline focus-visible:outline-2">
                            <AppIcon name="login" className="size-4" /> Iniciar sesión
                        </Link>
                    )}
                </div>
            </aside>

            <main id="main-content" tabIndex={-1} className="outline-none min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
                {sessionError && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-white p-4 text-sm text-rose-800"><p>No se pudo comprobar tu sesión. {sessionError}</p><button type="button" className="mt-2 min-h-11 font-semibold underline" onClick={() => { setSessionError(""); setLoading(true); setRetry(n => n + 1); }}>Reintentar conexión</button></div>}
                {children}
            </main>
        </div>
    );
}
