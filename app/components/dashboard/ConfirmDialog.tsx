"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import AlertIcon from "@/app/components/ui/AlertIcon";
import { trapDialogFocus } from "@/app/components/ui/dialog-keyboard";
import type { ApiResult } from "@/app/lib/api/client";
import { alertButton, alertSecondary } from "./panel-styles";

/** Confirmación de una sola acción. Si falla, muestra el motivo y sigue abierta. El diálogo nativo devuelve el foco al cerrar. */
export default function ConfirmDialog({ look, title, action, icon, busyAction, danger = false, cancel = "Cancelar", role = "alertdialog", children, field, request, onClose, onDone }: {
    look: "info" | "warning"; title: string; action: string; /** El mismo icono del botón que abrió el diálogo. */ icon?: AppIconName; busyAction: string; danger?: boolean; cancel?: string;
    /** `dialog` cuando es un resumen para revisar, no una advertencia. */ role?: "alertdialog" | "dialog"; children: ReactNode;
    /** Un campo que la acción necesita; `request` lo valida. */
    field?: ReactNode;
    request: () => Promise<ApiResult<unknown>>; onClose: () => void; onDone: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const alert = useRef<HTMLParagraphElement>(null);
    const submitting = useRef(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const titleId = useId(), textId = useId();

    // Se cierra antes de retirarse del documento, para que el navegador devuelva el foco.
    useLayoutEffect(() => {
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
        const result = await request();
        submitting.current = false;
        setBusy(false);
        if (result.ok) onDone();
        else setError(result.message);
    }

    return <dialog ref={dialog} role={role} aria-labelledby={titleId} aria-describedby={textId} aria-busy={busy}
        className="detail-in fixed inset-0 m-auto h-fit max-h-[calc(100dvh-24px)] w-[calc(100%-24px)] max-w-md overflow-y-auto rounded-card border-0 bg-white p-6 text-center text-ink shadow-[0_24px_64px_rgb(16_40_45/0.35)] backdrop:bg-brand-900/60"
        onKeyDown={trapDialogFocus} onCancel={event => { event.preventDefault(); close(); }}
        onClick={event => { if (event.target === event.currentTarget) close(); }}>
        <AlertIcon look={look} small />
        <h3 id={titleId} className="mt-4 text-xl font-bold">{title}</h3>
        <div id={textId} className="mt-3 space-y-3 text-base">{children}</div>
        {field}
        {error && <p ref={alert} tabIndex={-1} role="alert" className="mt-3 rounded-lg bg-danger-50 p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{error}</p>}
        <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" className={alertSecondary} disabled={busy} onClick={close}>{cancel}</button>
            <button type="button" className={`inline-flex items-center justify-center gap-2 ${alertButton} ${danger ? "bg-danger-700 hover:bg-danger-800 focus-visible:outline-danger-700" : "bg-brand hover:bg-brand-strong focus-visible:outline-brand-700"}`} disabled={busy} onClick={() => void submit()}>
                {icon && !busy && <AppIcon name={icon} className="size-4 shrink-0" />}{busy ? busyAction : action}</button>
        </div>
    </dialog>;
}
