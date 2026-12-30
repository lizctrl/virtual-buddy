"use client";
import { useContext, useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { t } from "@/app/lib/i18n";
import { SidebarSlotsContext } from "@/app/components/layout/SidebarSlots";

/** Coloca las mismas acciones en el lateral; fuera del shell conserva la barra original. */
export default function SectionNavigation({ label, activeKey, children, className = "", sidebar = true }: {
    label: string; activeKey: string; children: ReactNode; className?: string; sidebar?: boolean;
}) {
    const navigation = useRef<HTMLElement>(null);
    const slots = useContext(SidebarSlotsContext);
    const destination = sidebar ? slots.navigation : null;
    useEffect(() => {
        const nav = navigation.current;
        if (destination || !nav || typeof ResizeObserver === "undefined") return;
        function revealSelection() {
            if (!nav || !nav.getClientRects().length) return;
            const active = nav.querySelector<HTMLElement>('[aria-pressed="true"]');
            if (!active) return;
            const bounds = nav.getBoundingClientRect();
            const item = active.getBoundingClientRect();
            // Movemos solo la barra horizontal. No llevamos la página al inicio.
            if (item.left < bounds.left) nav.scrollLeft += item.left - bounds.left - 6;
            else if (item.right > bounds.right) nav.scrollLeft += item.right - bounds.right + 6;
        }
        revealSelection();
        const observer = new ResizeObserver(revealSelection);
        observer.observe(nav);
        return () => observer.disconnect();
    }, [activeKey, destination]);
    if (destination) return createPortal(<div className="sidebar-management">
        <p className="sidebar-group-label px-3 pb-2 text-xs font-medium">{t("Gestión")}</p>
        <nav aria-label={label} onClick={slots.collapseMenu} className="sidebar-section-navigation">{children}</nav>
    </div>, destination);
    return <nav ref={navigation} aria-label={label} className={`dashboard-tabs flex flex-wrap ${className}`}>{children}</nav>;
}
