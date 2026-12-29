"use client";

import { apiDelete } from "@/app/lib/api/client";
import { blockText } from "./schedule-block-form";
import ConfirmDialog from "./ConfirmDialog";

export type BlockRequest = { id: number; startsAt: string; endsAt: string };

/** Confirma antes de quitar un bloqueo. Para crear uno, el panel de `BlockEditor` ya es el resumen. */
export default function BlockDialog({ businessId, request, onClose, onDone }: {
    businessId: number; request: BlockRequest; onClose: () => void; onDone: (message: string) => void;
}) {
    const range = blockText(request.startsAt, request.endsAt);
    return <ConfirmDialog look="warning" title="¿Quitar este bloqueo?" icon="remove" action="Quitar bloqueo" busyAction="Quitando…"
        request={() => apiDelete(`/api/v1/schedule-block?businessId=${businessId}&id=${request.id}`)}
        onClose={onClose} onDone={() => onDone(`Bloqueo quitado: ${range}.`)}>
        <p className="rounded-lg bg-neutral-50 p-3 font-semibold first-letter:uppercase">{range}</p>
        <p className="text-neutral-600">Tus clientes podrán volver a reservar en ese tiempo, según tu horario.</p>
    </ConfirmDialog>;
}
