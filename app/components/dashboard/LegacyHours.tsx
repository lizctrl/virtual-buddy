"use client";

import AppIcon from "@/app/components/ui/AppIcon";
import { useEffect, useId, useRef, useState } from "react";
import { apiDelete } from "@/app/lib/api/client";
import { action } from "./schedule-controls";
import { panelSecondary } from "./panel-styles";

/** Horas creadas antes del horario único. Ya no se agregan; en el detalle del día se pueden quitar. */
export default function LegacyHours({ kind, id, service, hours, scope, note, disabled, endpoint, onRemoved }: {
    kind: "weekly" | "dated"; id: number; service: string; hours: string; /** "todos los lunes" o la fecha. */ scope: string; note: string;
    disabled?: boolean; /** Para quitar a la vez las filas de varios servicios. */ endpoint?: string; onRemoved: () => void;
}) {
    const [asking, setAsking] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const submitting = useRef(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const heading = useRef<HTMLParagraphElement>(null);
    const alert = useRef<HTMLParagraphElement>(null);
    const headingId = useId();
    useEffect(() => { if (asking) heading.current?.focus(); }, [asking]);
    useEffect(() => { if (error) alert.current?.focus(); }, [error]);

    function cancel() {
        if (submitting.current) return;
        setAsking(false);
        setError("");
        requestAnimationFrame(() => trigger.current?.focus());
    }
    async function remove() {
        if (submitting.current) return;
        submitting.current = true;
        setBusy(true);
        setError("");
        const result = await apiDelete(endpoint ?? `/api/v1/${kind === "weekly" ? "workingHours" : "availability"}/${id}`);
        submitting.current = false;
        setBusy(false);
        if (result.ok) onRemoved();
        else setError(result.message);
    }

    return <li className="min-w-0 rounded-lg bg-neutral-50 p-3 text-sm break-words">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0"><strong>{service}</strong> · {hours}<span className="block text-xs text-neutral-600">{note}</span></p>
            {!asking && <button ref={trigger} type="button" disabled={disabled} className={`${action} min-h-11 text-danger-800`} aria-label={`Quitar ${service}, ${hours}, ${scope}`} onClick={() => setAsking(true)}><AppIcon name="remove" className="size-4 shrink-0" />Quitar</button>}
        </div>
        {asking && <div role="group" aria-labelledby={headingId} aria-busy={busy} className="mt-2 space-y-2"
            onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); cancel(); } }}>
            <p id={headingId} ref={heading} tabIndex={-1} className="font-semibold outline-none">¿Quitar este horario de {scope}?</p>
            <p className="text-neutral-600">Las reservas y los demás horarios se conservan.</p>
            {error && <p ref={alert} tabIndex={-1} role="alert" className="rounded-lg bg-danger-50 p-3 text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{error}</p>}
            <div className="flex flex-wrap gap-2">
                <button type="button" className={panelSecondary} disabled={busy} onClick={cancel}>Conservar</button>
                <button type="button" className={`${panelSecondary} text-danger-800`} disabled={busy} onClick={() => void remove()}>{!busy && <AppIcon name="remove" className="size-4 shrink-0" />}{busy ? "Quitando…" : "Quitar horario"}</button>
            </div>
        </div>}
    </li>;
}
