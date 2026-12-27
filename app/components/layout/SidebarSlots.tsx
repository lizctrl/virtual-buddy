"use client";

import { createContext, useContext } from "react";
import { createPortal } from "react-dom";
import { businessInitials, coverHex } from "@/app/lib/business-cover";

// El dashboard conserva los datos y las acciones; el layout solo les presta espacio.
export const SidebarSlotsContext = createContext<{
    navigation: HTMLDivElement | null;
    identity: HTMLDivElement | null;
    collapseMenu: () => void;
}>({ navigation: null, identity: null, collapseMenu: () => {} });

export function SidebarBusinessIdentity({ name, color }: { name: string; color?: string | null }) {
    const { identity } = useContext(SidebarSlotsContext);
    if (!identity) return null;
    return createPortal(<div className="sidebar-business-card">
        <span aria-hidden="true" className="sidebar-business-avatar" style={{ backgroundColor: coverHex(color), color: "white" }}>{businessInitials(name)}</span>
        <div className="min-w-0"><p className="font-semibold break-words">{name}</p><p className="mt-1 text-xs">Mi negocio</p></div>
    </div>, identity);
}
