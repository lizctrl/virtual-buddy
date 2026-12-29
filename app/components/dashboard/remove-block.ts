import { confirmAction } from "@/app/components/ui/alerts";
import { apiDelete } from "@/app/lib/api/client";
import { blockText } from "./schedule-block-form";

/** Pregunta y quita un bloqueo guardado. True si se quitó; quien llama actualiza la pantalla y luego avisa con `blockRemoved`. */
export async function removeBlock(businessId: number, block: { id: number; startsAt: string; endsAt: string }) {
    const result = await confirmAction({
        title: "¿Quitar este bloqueo?", text: "Tus clientes podrán volver a reservar en ese tiempo, según tu horario.", details: [["Tiempo bloqueado", blockText(block.startsAt, block.endsAt)]],
        action: "Quitar bloqueo", busy: "Quitando bloqueo…", failed: "No pudimos quitar el bloqueo", request: () => apiDelete(`/api/v1/schedule-block?businessId=${businessId}&id=${block.id}`)
    });
    return !!result?.ok;
}
export const blockRemoved = { title: "¡Bloqueo eliminado correctamente!", text: "Ese tiempo vuelve a seguir tu horario." };
