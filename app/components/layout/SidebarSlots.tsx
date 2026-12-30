"use client";

import { ChevronsUpDown } from "lucide-react";
import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { BusinessMark } from "@/app/components/directory/BusinessIdentity";
import { t } from "@/app/lib/i18n";
import { coverHex } from "@/app/lib/business-cover";

// El dashboard conserva los datos y las acciones; el layout solo les presta espacio.
export const SidebarSlotsContext = createContext<{
    navigation: HTMLDivElement | null;
    identity: HTMLDivElement | null;
    /** Último tramo de la ruta en la barra superior. */ crumb: HTMLElement | null;
    collapseMenu: () => void;
}>({ navigation: null, identity: null, crumb: null, collapseMenu: () => {} });

export function SidebarBusinessIdentity({ name, color, logo, businesses = [], selected, onSelect, children }: {
    name: string; color?: string | null; logo?: string | null; /** With several, the card itself switches business. */ businesses?: { id: number; name: string }[];
    selected?: number; onSelect?: (id: number) => void; children?: ReactNode;
}) {
    const { identity, collapseMenu } = useContext(SidebarSlotsContext);
    const canSwitch = businesses.length > 1 && onSelect;
    const card = <><div className="sidebar-business-card">
        <span aria-hidden="true" className="sidebar-business-avatar" style={{ backgroundColor: coverHex(color), color: "white" }}><BusinessMark name={name} logo={logo} /></span>
        <div className="min-w-0 flex-1"><p className="font-semibold break-words">{name}</p><p className="mt-1 text-xs">{canSwitch ? t("Cambiar negocio") : t("Mi negocio")}</p></div>
        {canSwitch && <>
            <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0" />
            {/* The native list covers the whole card: same behavior with mouse, keyboard and on a phone. */}
            <select aria-label={t("Seleccionar negocio")} value={selected} className="sidebar-business-select" onChange={event => {
                const id = Number(event.target.value);
                collapseMenu();
                onSelect(id);
            }}>{businesses.map(business => <option key={business.id} value={business.id}>{business.name}</option>)}</select>
        </>}
    </div>{children}</>;
    if (identity) return createPortal(card, identity);
    // Outside the shell the switch must remain reachable.
    return canSwitch || children ? card : null;
}
