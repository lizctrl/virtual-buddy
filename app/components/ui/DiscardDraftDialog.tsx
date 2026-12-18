"use client";

import { useEffect, useId, useRef } from "react";
import { trapDialogFocus } from "./dialog-keyboard";
import { panelPrimary, panelSecondary } from "@/app/components/dashboard/panel-styles";

/** Render only while a discard decision is pending. The caller restores focus. */
export default function DiscardDraftDialog({ label, question, description, onKeep, onDiscard }: {
    label: string; question: string; description: string;
    onKeep: () => void; onDiscard: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const keep = useRef<HTMLButtonElement>(null);
    const descriptionId = useId();
    useEffect(() => {
        const panel = dialog.current;
        panel?.showModal();
        keep.current?.focus();
        return () => panel?.close();
    }, []);

    return <dialog ref={dialog} role="alertdialog" aria-label={label} aria-describedby={descriptionId}
        className="fixed inset-3 m-auto h-fit max-h-[calc(100dvh-24px)] w-auto min-w-0 max-w-lg space-y-3 overflow-y-auto rounded-xl border border-warning-200 bg-warning-50 p-4 text-neutral-900 shadow-xl [overflow-wrap:anywhere] backdrop:bg-neutral-950/25"
        onKeyDown={trapDialogFocus} onCancel={event => { event.preventDefault(); onKeep(); }}>
        <p className="font-semibold text-neutral-900">{question}</p>
        <p id={descriptionId} className="text-sm text-neutral-700">{description}</p>
        <div className="flex flex-wrap gap-2">
            <button ref={keep} type="button" className={panelSecondary} onClick={onKeep}>Seguir editando</button>
            <button type="button" className={panelPrimary} onClick={onDiscard}>Descartar y salir</button>
        </div>
    </dialog>;
}
