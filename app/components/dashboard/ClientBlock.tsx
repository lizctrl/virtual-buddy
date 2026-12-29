"use client";

import AppIcon from "@/app/components/ui/AppIcon";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { apiGet, apiPost } from "@/app/lib/api/client";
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
    return <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-blocked-100 px-2 py-0.5 text-xs font-semibold text-blocked-900"><AppIcon name="block" className="size-3 shrink-0" />Bloqueado</span>;
}

/** Blocks a client from the appointment itself, with the same rules as the Clientes section.
 * With `actions`, the button shares one line with them and the reason form takes their place. */
export default function ClientBlock({ businessId, userId, name, disabled, initiallyBlocked, actions, onChange }: {
    businessId: number; userId: number; name: string; disabled: boolean; /** Undefined while loading, or when the person cannot be blocked: no button. */ initiallyBlocked: boolean | undefined; actions?: ReactNode; onChange?: (blocked: boolean) => void;
}) {
    const fieldId = useId();
    const [changed, setChanged] = useState<boolean | null>(null);
    const blocked = changed ?? initiallyBlocked;
    const [open, setOpen] = useState(false);
    const [reason, setReason] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [saving, setSaving] = useState(false);
    const submitting = useRef(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const field = useRef<HTMLTextAreaElement>(null);
    const alert = useRef<HTMLParagraphElement>(null);

    useEffect(() => { if (open) field.current?.focus(); }, [open]);
    useEffect(() => { if (error) alert.current?.focus(); }, [error]);

    async function save(status: "banned" | "active") {
        if (submitting.current) return;
        const text = reason.trim();
        setError("");
        setNotice("");
        if (status === "banned" && !text) {
            setError("Escribe un motivo para bloquear al cliente.");
            return;
        }
        submitting.current = true;
        setSaving(true);
        const result = await apiPost("/api/v1/moderation", { businessId, userId, status, ...(status === "banned" && { reason: text }) });
        submitting.current = false;
        setSaving(false);
        if (!result.ok) { setError(result.message); return; }
        setChanged(status === "banned");
        onChange?.(status === "banned");
        setNotice(status === "banned" ? `${name} ya no podrá reservar en tu negocio. Sus citas actuales siguen en pie.` : `${name} puede volver a reservar.`);
        setOpen(false);
        setReason("");
        requestAnimationFrame(() => trigger.current?.focus());
    }

    const toolbar = actions !== undefined;
    return <div className={toolbar ? "mt-5 space-y-2 border-t border-line pt-2" : "mt-1 space-y-2"}>
        {!(toolbar && open) && <div className={toolbar ? "flex" : "flex flex-wrap items-center gap-2"}>
            {!toolbar && blocked && <BlockedChip />}
            {!open && initiallyBlocked !== undefined && <button ref={trigger} type="button" disabled={disabled || saving} aria-label={`${blocked ? "Desbloquear" : "Bloquear"} cliente: ${name}`}
                onClick={() => { setNotice(""); if (blocked) void save("active"); else setOpen(true); }}
                className={toolbar ? `${quietButton} inline-flex items-center justify-center gap-1.5 text-neutral-700 hover:bg-neutral-50` : `${panelSecondary} ${blocked ? "" : "text-blocked-900 hover:bg-blocked-100"}`}>{!saving && !blocked && <AppIcon name="block" className="size-4 shrink-0" />}{saving ? "Guardando…" : `${blocked ? "Desbloquear" : "Bloquear"}${toolbar ? "" : " cliente"}`}</button>}
            {actions}
        </div>}
        {open && <section aria-label={`Bloquear a ${name}`} aria-busy={saving} className="space-y-2 rounded-lg border border-blocked-200 bg-blocked-100 p-3 text-left">
            <label htmlFor={fieldId} className="block text-sm font-semibold text-neutral-900">Motivo del bloqueo</label>
            <textarea ref={field} id={fieldId} rows={2} maxLength={500} value={reason} disabled={saving} aria-describedby={`${fieldId}-help`}
                onChange={event => { setReason(event.target.value); setError(""); }} placeholder="Ej. Inasistencias repetidas"
                className="w-full rounded-control border border-field bg-white p-3 text-sm font-normal" />
            <p id={`${fieldId}-help`} className="text-xs font-normal text-neutral-700">Solo tú ves este motivo. No podrá hacer reservas nuevas; esta cita no se cancela sola.</p>
            <div className="flex flex-wrap gap-2">
                <button type="button" disabled={saving} onClick={() => save("banned")} className="inline-flex min-h-11 items-center gap-2 rounded-control bg-danger-700 px-3 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger-700 disabled:opacity-50">{!saving && <AppIcon name="block" className="size-4 shrink-0" />}{saving ? "Guardando…" : "Confirmar bloqueo"}</button>
                <button type="button" className={panelSecondary} disabled={saving} onClick={() => { setOpen(false); setError(""); requestAnimationFrame(() => trigger.current?.focus()); }}>Volver</button>
            </div>
        </section>}
        {error && <p ref={alert} tabIndex={-1} role="alert" className="rounded-lg bg-danger-50 p-3 text-sm font-normal text-danger-800">{error}</p>}
        {notice && <p role="status" className="rounded-lg bg-success-50 p-3 text-sm font-normal text-success-900">{notice}</p>}
    </div>;
}
