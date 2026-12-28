"use client";

import { useEffect, useId, useRef, useState } from "react";
import AlertIcon from "@/app/components/ui/AlertIcon";
import { trapDialogFocus } from "@/app/components/ui/dialog-keyboard";
import { apiDelete, apiPost } from "@/app/lib/api/client";
import { blockText } from "./schedule-block-form";
import { alertButton, alertSecondary } from "./panel-styles";

/** `startsAt` y `endsAt` en hora de Costa Rica al crear; en instantes al quitar. */
export type BlockRequest = { kind: "add"; startsAt: string; endsAt: string } | { kind: "remove"; id: number; startsAt: string; endsAt: string };

/** La única confirmación para bloquear tiempo o quitar un bloqueo. El diálogo nativo devuelve el foco al cerrar. */
export default function BlockDialog({ businessId, request, onClose, onDone }: {
    businessId: number; request: BlockRequest; onClose: () => void; onDone: (message: string) => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const alert = useRef<HTMLParagraphElement>(null);
    const submitting = useRef(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const titleId = useId(), textId = useId();
    const adding = request.kind === "add";
    const zone = adding ? ":00-06:00" : "";
    const range = blockText(`${request.startsAt}${zone}`, `${request.endsAt}${zone}`);

    useEffect(() => {
        const panel = dialog.current;
        panel?.showModal();
        return () => panel?.close();
    }, []);
    useEffect(() => { if (error) alert.current?.focus(); }, [error]);

    function close() { if (!submitting.current) onClose(); }
    async function submit() {
        if (submitting.current) return;
        submitting.current = true;
        setBusy(true);
        setError("");
        const endpoint = `/api/v1/schedule-block?businessId=${businessId}`;
        const result = request.kind === "add" ? await apiPost(endpoint, { startsAt: request.startsAt, endsAt: request.endsAt })
            : await apiDelete(`${endpoint}&id=${request.id}`);
        submitting.current = false;
        setBusy(false);
        if (result.ok) onDone(`${adding ? "Tiempo bloqueado" : "Bloqueo quitado"}: ${range}${range.endsWith(".") ? "" : "."}`);
        else setError(result.message);
    }

    return <dialog ref={dialog} role="alertdialog" aria-labelledby={titleId} aria-describedby={textId} aria-busy={busy}
        className="detail-in fixed inset-0 m-auto h-fit max-h-[calc(100dvh-24px)] w-[calc(100%-24px)] max-w-md overflow-y-auto rounded-card border-0 bg-white p-6 text-center text-ink shadow-[0_24px_64px_rgb(16_40_45/0.35)] backdrop:bg-brand-900/60"
        onKeyDown={trapDialogFocus} onCancel={event => { event.preventDefault(); close(); }}
        onClick={event => { if (event.target === event.currentTarget) close(); }}>
        <AlertIcon look={adding ? "info" : "warning"} small />
        <h3 id={titleId} className="mt-4 text-xl font-bold">{adding ? "¿Bloquear este tiempo?" : "¿Quitar este bloqueo?"}</h3>
        <div id={textId} className="mt-3 space-y-3 text-base">
            <p className="rounded-lg bg-neutral-50 p-3 font-semibold first-letter:uppercase">{range}</p>
            <p className="text-neutral-600">{adding ? "Nadie podrá reservar en ese tiempo. Las citas que ya tienes se conservan." : "Tus clientes podrán volver a reservar en ese tiempo, según tu horario."}</p>
        </div>
        {error && <p ref={alert} tabIndex={-1} role="alert" className="mt-3 rounded-lg bg-danger-50 p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{error}</p>}
        <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className={alertSecondary} disabled={busy} onClick={close}>Cancelar</button>
            <button type="button" className={`${alertButton} bg-brand hover:bg-brand-strong focus-visible:outline-brand-700`} disabled={busy} onClick={() => void submit()}>
                {adding ? busy ? "Bloqueando…" : "Bloquear" : busy ? "Quitando…" : "Quitar bloqueo"}</button>
        </div>
    </dialog>;
}
