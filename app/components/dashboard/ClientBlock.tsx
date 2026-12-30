"use client";

import AppIcon from "@/app/components/ui/AppIcon";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { apiGet } from "@/app/lib/api/client";
import { moderateClient } from "./client-moderation";
import { t } from "@/app/lib/i18n";
import { panelSecondary } from "./panel-styles";

/** Which clients can be blocked and which already are. One request for the whole detail. */
export function useClientBlocks(businessId: number | undefined) {
    const [blocks, setBlocks] = useState<Map<number, boolean> | "unknown" | null>(null);
    useEffect(() => {
        if (businessId === undefined) return;
        let active = true;
        apiGet<{ clients: { id: number; block: unknown }[] }>(`/api/v1/business/${businessId}/clients`).then(result => {
            if (active) setBlocks(result.ok ? new Map(result.data.clients.map(client => [client.id, !!client.block])) : "unknown");
        });
        return () => { active = false; };
    }, [businessId]);
    // undefined hides the button: still loading, or the owner, who cannot be blocked in their own business.
    return (userId: number) => blocks === "unknown" ? false : blocks?.get(userId);
}

/** Quiet actions under the detail: three fit in one line even on a narrow phone. */
export const quietButton = "min-h-11 flex-1 whitespace-nowrap rounded-control px-1 text-sm font-semibold max-[380px]:text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50";

export function BlockedChip() {
    return <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-blocked-100 px-2 py-0.5 text-xs font-semibold text-blocked-900"><AppIcon name="block" className="size-3 shrink-0" />{t("Bloqueado")}</span>;
}

/** Blocks a client from the appointment itself, with the same rules as the Clientes section.
 * With `actions`, the button shares one line with them. */
export default function ClientBlock({ businessId, userId, name, disabled, initiallyBlocked, actions, onChange }: {
    businessId: number; userId: number; name: string; disabled: boolean; /** Undefined while loading, or when the person cannot be blocked: no button. */ initiallyBlocked: boolean | undefined; actions?: ReactNode; onChange?: (blocked: boolean) => void;
}) {
    const [changed, setChanged] = useState<boolean | null>(null);
    const blocked = changed ?? initiallyBlocked;
    const [saving, setSaving] = useState(false);
    const submitting = useRef(false);

    async function toggle() {
        if (submitting.current) return;
        submitting.current = true;
        if (blocked) setSaving(true);
        try {
            await moderateClient({ businessId, userId, name, blocked: !!blocked, onSaved: block => { setSaving(false); setChanged(!!block); onChange?.(!!block); } });
        } finally { submitting.current = false; setSaving(false); }
    }

    const toolbar = actions !== undefined;
    return <div className={toolbar ? "mt-5 space-y-2 border-t border-line pt-2" : "mt-1 space-y-2"}>
        <div className={toolbar ? "flex" : "flex flex-wrap items-center gap-2"}>
            {!toolbar && blocked && <BlockedChip />}
            {initiallyBlocked !== undefined && <button type="button" disabled={disabled || saving} aria-label={blocked ? t("Desbloquear cliente: {name}", { name }) : t("Bloquear cliente: {name}", { name })}
                onClick={() => void toggle()}
                className={toolbar ? `${quietButton} inline-flex items-center justify-center gap-1.5 text-neutral-700 hover:bg-neutral-50` : `${panelSecondary} ${blocked ? "" : "text-blocked-900 hover:bg-blocked-100"}`}>{!saving && !blocked && <AppIcon name="block" className="size-4 shrink-0" />}{saving ? t("Guardando…") : blocked ? toolbar ? t("Desbloquear") : t("Desbloquear cliente") : toolbar ? t("Bloquear") : t("Bloquear cliente")}</button>}
            {actions}
        </div>
    </div>;
}
