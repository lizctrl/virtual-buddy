import { confirmAction, runRequest, showSuccess } from "@/app/components/ui/alerts";
import { t } from "@/app/lib/i18n";
import { apiPost } from "@/app/lib/api/client";

const send = (businessId: number, userId: number, status: "banned" | "active", reason?: string) =>
    apiPost<{ moderation: { reason: string | null } }>("/api/v1/moderation", { businessId, userId, status, ...(reason && { reason }) });

/** Bloquear pide motivo y confirmación; desbloquear no quita nada, así que va directo. `onSaved` recibe el bloqueo, o null si ya no hay. */
export async function moderateClient({ businessId, userId, name, blocked, onSaved }: {
    businessId: number; userId: number; name: string; blocked: boolean; onSaved: (block: { reason: string | null } | null) => void;
}) {
    if (blocked) {
        const result = await runRequest({ busy: t("Desbloqueando cliente…"), failed: t("No pudimos desbloquear al cliente"), request: () => send(businessId, userId, "active") });
        if (!result.ok) return false;
        onSaved(null);
        await showSuccess({ title: t("¡Cliente desbloqueado correctamente!"), text: t("{name} puede volver a reservar.", { name }) });
        return true;
    }
    let written = "";
    const result = await confirmAction({
        title: t("¿Bloquear a este cliente?"), text: t("No podrá hacer reservas nuevas. Las citas que ya tiene se conservan."), details: [[t("Cliente"), name]],
        action: t("Bloquear cliente"), busy: t("Bloqueando cliente…"), failed: t("No pudimos bloquear al cliente"), danger: true,
        reason: { label: t("Motivo del bloqueo"), placeholder: t("Ej. Inasistencias repetidas"), help: t("Solo tú ves este motivo."), required: t("Escribe un motivo para bloquear al cliente.") },
        request: reason => { written = reason; return send(businessId, userId, "banned", reason); }
    });
    if (!result?.ok) return false;
    onSaved({ reason: written });
    await showSuccess({ title: t("¡Cliente bloqueado correctamente!"), text: t("{name} ya no podrá reservar en tu negocio. Sus citas actuales siguen en pie.", { name }) });
    return true;
}
