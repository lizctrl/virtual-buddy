"use client";

import { useEffect, useId, useRef, useState } from "react";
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

/** Blocks a client from the appointment itself, with the same rules as the Clientes section. */
export default function ClientBlock({ businessId, userId, name, disabled, initiallyBlocked }: {
    businessId: number; userId: number; name: string; disabled: boolean; initiallyBlocked: boolean;
}) {
    const fieldId = useId();
    const [blocked, setBlocked] = useState(initiallyBlocked);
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
        setBlocked(status === "banned");
        setNotice(status === "banned" ? `${name} ya no podrá reservar en tu negocio. Sus citas actuales siguen en pie.` : `${name} puede volver a reservar.`);
        setOpen(false);
        setReason("");
        requestAnimationFrame(() => trigger.current?.focus());
    }

    return <div className="mt-2 space-y-2">
        <div className="flex flex-wrap items-center gap-2 in-[dl]:justify-center">
        {blocked && <span className="inline-flex rounded-full bg-danger-100 px-2 py-0.5 text-xs font-semibold text-danger-900">Cliente bloqueado</span>}
        {!open && <button ref={trigger} type="button" disabled={disabled || saving} aria-label={`${blocked ? "Desbloquear" : "Bloquear"} cliente: ${name}`}
            onClick={() => { setNotice(""); if (blocked) void save("active"); else setOpen(true); }}
            className={`${panelSecondary} ${blocked ? "" : "border-danger-200 text-danger-800 hover:bg-danger-50"}`}>{blocked ? saving ? "Guardando…" : "Desbloquear cliente" : "Bloquear cliente"}</button>}
        </div>
        {open && <section aria-label={`Bloquear a ${name}`} aria-busy={saving} className="space-y-2 rounded-lg border border-danger-200 bg-danger-50 p-3 text-left">
            <label htmlFor={fieldId} className="block text-sm font-semibold text-neutral-900">Motivo del bloqueo</label>
            <textarea ref={field} id={fieldId} rows={2} maxLength={500} value={reason} disabled={saving} aria-describedby={`${fieldId}-help`}
                onChange={event => { setReason(event.target.value); setError(""); }} placeholder="Ej. Inasistencias repetidas"
                className="w-full rounded-control border border-field bg-white p-3 text-sm font-normal" />
            <p id={`${fieldId}-help`} className="text-xs font-normal text-neutral-700">Solo tú ves este motivo. No podrá hacer reservas nuevas; esta cita no se cancela sola.</p>
            <div className="flex flex-wrap gap-2">
                <button type="button" disabled={saving} onClick={() => save("banned")} className="min-h-11 rounded-control bg-danger-700 px-3 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger-700 disabled:opacity-50">{saving ? "Guardando…" : "Confirmar bloqueo"}</button>
                <button type="button" className={panelSecondary} disabled={saving} onClick={() => { setOpen(false); setError(""); requestAnimationFrame(() => trigger.current?.focus()); }}>Volver</button>
            </div>
        </section>}
        {error && <p ref={alert} tabIndex={-1} role="alert" className="rounded-lg bg-danger-50 p-3 text-sm font-normal text-danger-800">{error}</p>}
        {notice && <p role="status" className="rounded-lg bg-success-50 p-3 text-sm font-normal text-success-900">{notice}</p>}
    </div>;
}
