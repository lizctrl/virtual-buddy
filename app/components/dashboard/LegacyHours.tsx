"use client";

import AppIcon from "@/app/components/ui/AppIcon";
import { useRef } from "react";
import { confirmAction } from "@/app/components/ui/alerts";
import { apiDelete } from "@/app/lib/api/client";
import { t } from "@/app/lib/i18n";
import { action } from "./schedule-controls";

/** Horas creadas antes del horario único. Ya no se agregan; en el detalle del día se pueden quitar. */
export default function LegacyHours({ kind, id, service, hours, scope, note, disabled, endpoint, onRemoved }: {
    kind: "weekly" | "dated"; id: number; service: string; hours: string; /** "todos los lunes" o la fecha. */ scope: string; note: string;
    disabled?: boolean; /** Para quitar a la vez las filas de varios servicios. */ endpoint?: string; onRemoved: () => void;
}) {
    const submitting = useRef(false);
    async function remove() {
        if (submitting.current) return;
        submitting.current = true;
        try {
            const result = await confirmAction({
                title: t("¿Quitar este horario?"), text: t("Las reservas y los demás horarios se conservan."), details: [[t("Servicio"), service], [t("Horario"), hours], [t("Días"), scope]],
                action: t("Quitar horario"), busy: t("Quitando horario…"), failed: t("No pudimos quitar el horario"), danger: true,
                request: () => apiDelete(endpoint ?? `/api/v1/${kind === "weekly" ? "workingHours" : "availability"}/${id}`)
            });
            if (result?.ok) onRemoved();
        } finally { submitting.current = false; }
    }

    return <li className="min-w-0 rounded-lg bg-neutral-50 p-3 text-sm break-words">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0"><strong>{service}</strong> · {hours}<span className="block text-xs text-neutral-600">{note}</span></p>
            <button type="button" disabled={disabled} className={`${action} min-h-11 text-danger-800`} aria-label={t("Quitar {service}, {hours}, {scope}", { service, hours, scope })} onClick={() => void remove()}><AppIcon name="remove" className="size-4 shrink-0" />{t("Quitar")}</button>
        </div>
    </li>;
}
