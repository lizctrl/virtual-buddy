"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { t } from "@/app/lib/i18n";
import AppIcon from "@/app/components/ui/AppIcon";

const item = "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium text-ink hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50";

/** Foto, nombre y accesos de la cuenta. Usa las mismas páginas y el mismo cierre de sesión del menú lateral. */
export default function AccountMenu({ name, email, loggingOut, onLogout }: { name: string; email: string; loggingOut: boolean; onLogout: () => void }) {
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        if (!open) return;
        const outside = (event: Event) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
        document.addEventListener("pointerdown", outside);
        document.addEventListener("focusin", outside);
        return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("focusin", outside); };
    }, [open]);
    return <div ref={root} className="relative" onKeyDown={event => {
        if (event.key === "Escape" && open) { event.preventDefault(); setOpen(false); trigger.current?.focus(); }
    }}>
        <button ref={trigger} type="button" aria-expanded={open} aria-controls="account-menu" aria-label={t("Menú de tu cuenta")} title={name} onClick={() => setOpen(!open)}
            className="inline-flex min-h-(--app-control) min-w-0 items-center gap-2 rounded-control px-1.5 text-sm font-medium text-ink hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-brand-700">
            <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand-strong">{name.trim().charAt(0).toUpperCase()}</span>
            <span className="hidden max-w-32 truncate lg:inline">{name}</span>
            <ChevronDown aria-hidden="true" className={`size-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        {open && <div id="account-menu" className="absolute top-full right-0 z-50 mt-2 w-60 rounded-card border border-line bg-raised p-2 shadow-popover">
            <p className="truncate border-b border-line px-3 pt-1 pb-2 text-xs text-muted">{email}</p>
            <ul className="mt-1">
                <li><Link href="/profile" className={item} onClick={() => setOpen(false)}><AppIcon name="profile" className="size-4 shrink-0" />{t("Mi perfil")}</Link></li>
                <li><Link href="/help" className={item} onClick={() => setOpen(false)}><AppIcon name="help" className="size-4 shrink-0" />{t("Ayuda")}</Link></li>
                <li><button type="button" className={`${item} text-danger-700`} disabled={loggingOut} onClick={onLogout}><AppIcon name="logout" className="size-4 shrink-0" />{loggingOut ? t("Cerrando sesión…") : t("Cerrar sesión")}</button></li>
            </ul>
        </div>}
    </div>;
}
