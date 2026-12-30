"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { apiGet } from "@/app/lib/api/client";
import type { ActionSetting, DashboardSettings } from "@/app/lib/dashboard-layout";
import type { OwnedBusiness } from "@/app/lib/owned-businesses";
import type { OwnerOverview } from "@/app/lib/owner-overview-types";

export type OwnerDestination = "appointments" | "reservations" | "statistics" | "availability" | "catalogs" | "moderation" | "location" | "subscription" | "block" | "group" | "new-appointment";

export interface HomeData {
    business: OwnedBusiness; ownerId: number; data: OwnerOverview | null; error?: string;
    settings: DashboardSettings; actions: ActionSetting[];
    /** Cambia cuando una cita cambió: lo que ya se ve sigue a la vista mientras se consulta. */ version: number;
    onAction: (destination: OwnerDestination) => void; reload: () => void; onChanged: () => void;
}
const HomeContext = createContext<HomeData | null>(null);
export const HomeProvider = HomeContext.Provider;
export const useHome = () => useContext(HomeContext)!;

/** Una sola consulta para todas las tarjetas que la comparten. El componente se monta de nuevo con cada negocio. */
export function useOverview(businessId: number, period: { from: string; to: string }, changes = 0) {
    const [version, setVersion] = useState(0);
    const [result, setResult] = useState<{ data?: OwnerOverview; error?: string }>({});
    const { from, to } = period;
    useEffect(() => {
        let active = true;
        apiGet<OwnerOverview>(`/api/v1/owner/overview?${new URLSearchParams({ businessId: String(businessId), from, to })}`).then(response => {
            if (active) setResult(previous => response.ok ? { data: response.data } : previous.data ? previous : { error: response.message });
        });
        return () => { active = false; };
    }, [businessId, from, to, version, changes]);
    return {
        ...result, version: version + changes, refresh: () => setVersion(value => value + 1),
        retry: () => { setResult({}); setVersion(value => value + 1); }
    };
}
