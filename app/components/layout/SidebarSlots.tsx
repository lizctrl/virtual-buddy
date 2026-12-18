"use client";

import { createContext, useContext } from "react";
import { createPortal } from "react-dom";

// El dashboard conserva los datos y las acciones; el layout solo les presta espacio.
export const SidebarSlotsContext = createContext<{
    navigation: HTMLDivElement | null;
    identity: HTMLDivElement | null;
    collapseMenu: () => void;
}>({ navigation: null, identity: null, collapseMenu: () => {} });

export function SidebarBusinessIdentity({ name }: { name: string }) {
    const { identity } = useContext(SidebarSlotsContext);
    if (!identity) return null;
    return createPortal(<div className="sidebar-business-card">
        <span aria-hidden="true" className="sidebar-business-avatar">{name.trim().slice(0, 2).toUpperCase()}</span>
        <div className="min-w-0"><p className="font-semibold break-words">{name}</p><p className="mt-1 text-xs">Mi negocio</p></div>
    </div>, identity);
}
