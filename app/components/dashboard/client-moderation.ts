import { confirmAction, runRequest, showSuccess } from "@/app/components/ui/alerts";
import { apiPost } from "@/app/lib/api/client";

const send = (businessId: number, userId: number, status: "banned" | "active", reason?: string) =>
    apiPost<{ moderation: { reason: string | null } }>("/api/v1/moderation", { businessId, userId, status, ...(reason && { reason }) });

/** Bloquear pide motivo y confirmación; desbloquear no quita nada, así que va directo. `onSaved` recibe el bloqueo, o null si ya no hay. */
export async function moderateClient({ businessId, userId, name, blocked, onSaved }: {
    businessId: number; userId: number; name: string; blocked: boolean; onSaved: (block: { reason: string | null } | null) => void;
}) {
    if (blocked) {
        const result = await runRequest({ busy: "Desbloqueando cliente…", failed: "No pudimos desbloquear al cliente", request: () => send(businessId, userId, "active") });
        if (!result.ok) return false;
        onSaved(null);
        await showSuccess({ title: "¡Cliente desbloqueado correctamente!", text: `${name} puede volver a reservar.` });
        return true;
    }
    let written = "";
    const result = await confirmAction({
        title: "¿Bloquear a este cliente?", text: "No podrá hacer reservas nuevas. Las citas que ya tiene se conservan.", details: [["Cliente", name]],
        action: "Bloquear cliente", busy: "Bloqueando cliente…", failed: "No pudimos bloquear al cliente", danger: true,
        reason: { label: "Motivo del bloqueo", placeholder: "Ej. Inasistencias repetidas", help: "Solo tú ves este motivo.", required: "Escribe un motivo para bloquear al cliente." },
        request: reason => { written = reason; return send(businessId, userId, "banned", reason); }
    });
    if (!result?.ok) return false;
    onSaved({ reason: written });
    await showSuccess({ title: "¡Cliente bloqueado correctamente!", text: `${name} ya no podrá reservar en tu negocio. Sus citas actuales siguen en pie.` });
    return true;
}
