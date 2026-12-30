import { confirmAction } from "@/app/components/ui/alerts";
import { apiDelete } from "@/app/lib/api/client";
import { t } from "@/app/lib/i18n";
import { blockText } from "./schedule-block-form";

/** Pregunta y quita un bloqueo guardado. True si se quitó; quien llama actualiza la pantalla y luego avisa con `blockRemoved`. */
export async function removeBlock(businessId: number, block: { id: number; startsAt: string; endsAt: string }) {
    const result = await confirmAction({
        title: t("¿Quitar este bloqueo?"), text: t("Tus clientes podrán volver a reservar en ese tiempo, según tu horario."), details: [[t("Tiempo bloqueado"), blockText(block.startsAt, block.endsAt)]],
        action: t("Quitar bloqueo"), busy: t("Quitando bloqueo…"), failed: t("No pudimos quitar el bloqueo"), request: () => apiDelete(`/api/v1/schedule-block?businessId=${businessId}&id=${block.id}`)
    });
    return !!result?.ok;
}
export const blockRemoved = { get title() { return t("¡Bloqueo eliminado correctamente!"); }, get text() { return t("Ese tiempo vuelve a seguir tu horario."); } };
