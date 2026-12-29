"use client";

import { apiDelete, apiPost } from "@/app/lib/api/client";
import { blockText } from "./schedule-block-form";
import ConfirmDialog from "./ConfirmDialog";

/** `startsAt` y `endsAt` en hora de Costa Rica al crear; en instantes al quitar. */
export type BlockRequest = { kind: "add"; startsAt: string; endsAt: string } | { kind: "remove"; id: number; startsAt: string; endsAt: string };

/** La única confirmación para bloquear tiempo o quitar un bloqueo. */
export default function BlockDialog({ businessId, request, onClose, onDone }: {
    businessId: number; request: BlockRequest; onClose: () => void; onDone: (message: string) => void;
}) {
    const adding = request.kind === "add";
    const zone = adding ? ":00-06:00" : "";
    const range = blockText(`${request.startsAt}${zone}`, `${request.endsAt}${zone}`);
    const endpoint = `/api/v1/schedule-block?businessId=${businessId}`;

    return <ConfirmDialog look={adding ? "info" : "warning"} title={adding ? "¿Bloquear este tiempo?" : "¿Quitar este bloqueo?"}
        icon={adding ? "block" : "remove"} action={adding ? "Bloquear" : "Quitar bloqueo"} busyAction={adding ? "Bloqueando…" : "Quitando…"}
        request={() => request.kind === "add" ? apiPost(endpoint, { startsAt: request.startsAt, endsAt: request.endsAt })
            : apiDelete(`${endpoint}&id=${request.id}`)}
        onClose={onClose} onDone={() => onDone(`${adding ? "Tiempo bloqueado" : "Bloqueo quitado"}: ${range}${range.endsWith(".") ? "" : "."}`)}>
        <p className="rounded-lg bg-neutral-50 p-3 font-semibold first-letter:uppercase">{range}</p>
        <p className="text-neutral-600">{adding ? "Nadie podrá reservar en ese tiempo. Las citas que ya tienes se conservan." : "Tus clientes podrán volver a reservar en ese tiempo, según tu horario."}</p>
    </ConfirmDialog>;
}
