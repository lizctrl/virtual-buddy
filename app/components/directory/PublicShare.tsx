"use client";

import { useId, useRef, useState, useSyncExternalStore } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import { panelSecondary } from "@/app/components/dashboard/panel-styles";
import { deliverPublicLink, publicShareData, whatsappShareUrl, type PublicShareTarget } from "@/app/lib/public-share";
import BookingQr from "./BookingQr";

const subscribeOrigin = () => () => {};
const shareControl = `${panelSecondary} min-h-11`;

export default function PublicShare({ kind, id, name }: PublicShareTarget) {
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [manual, setManual] = useState("");
    const origin = useSyncExternalStore(subscribeOrigin, () => window.location.origin, () => "");
    const publicData = publicShareData({ kind, id, name }, origin);
    const submitting = useRef(false);
    const input = useRef<HTMLInputElement>(null);
    const disclosure = useRef<HTMLDetailsElement>(null);
    const labelId = useId();

    async function share(native: boolean, trigger: HTMLButtonElement) {
        if (submitting.current) return;
        const data = publicShareData({ kind, id, name }, window.location.origin);
        if (!data) { setNotice("No se pudo preparar el enlace público."); return; }
        submitting.current = true;
        setBusy(true);
        setNotice("");
        setManual("");
        let manualCopy = false;
        try {
            const outcome = await deliverPublicLink(data, {
                share: native && typeof navigator.share === "function" ? value => navigator.share(value) : undefined,
                copy: navigator.clipboard?.writeText ? value => navigator.clipboard.writeText(value) : undefined
            });
            if (outcome === "cancelled") return;
            setNotice(outcome === "copied" ? "Enlace copiado." : outcome === "shared" ? "Enlace preparado para compartir." : "Puedes copiar el enlace manualmente.");
            if (outcome === "manual") {
                manualCopy = true;
                setManual(data.url);
                if (disclosure.current) disclosure.current.open = true;
                requestAnimationFrame(() => { input.current?.focus(); input.current?.select(); });
            }
        } finally {
            submitting.current = false;
            setBusy(false);
            if (!manualCopy) requestAnimationFrame(() => { if (trigger.isConnected) trigger.focus({ preventScroll: true }); });
        }
    }

    return <section aria-label={`Compartir ${name}`} className="relative min-w-0 text-sm text-neutral-900" aria-busy={busy}>
        <details ref={disclosure} className="group" onKeyDown={event => {
            if (event.key === "Escape") {
                event.preventDefault();
                const disclosure = event.currentTarget;
                disclosure.open = false;
                disclosure.querySelector("summary")?.focus();
            }
        }}>
            <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2 font-medium text-neutral-600 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-brand-600 [&::-webkit-details-marker]:hidden"><AppIcon name="share" className="size-4" /> Compartir</summary>
            <div className="mt-2 w-full min-w-0 space-y-3 rounded-xl border border-neutral-200 bg-white p-3 sm:max-w-sm">
        <div className="flex flex-wrap gap-2">
            <button type="button" className={shareControl} disabled={busy} onClick={event => void share(true, event.currentTarget)}>
                <AppIcon name="share" className="size-4 shrink-0" /> {busy ? "Preparando enlace…" : "Compartir"}
            </button>
            <button type="button" className={shareControl} disabled={busy} onClick={event => void share(false, event.currentTarget)}>
                <AppIcon name="link" className="size-4 shrink-0" /> Copiar enlace
            </button>
            {publicData && <a href={whatsappShareUrl(publicData)} target="_blank" rel="noopener noreferrer" className={shareControl}>
                WhatsApp <span className="sr-only">(abre otra pestaña; tú eliges el destinatario)</span>
            </a>}
        </div>
        <BookingQr key={`${kind}:${id}:${origin}`} target={{ kind, id, name }} origin={origin} />
        {manual && <div className="rounded-xl border border-brand-200 bg-brand-50 p-3">
            <label htmlFor={labelId} className="mb-1 block text-xs font-semibold">Enlace público para compartir</label>
            <input ref={input} id={labelId} type="url" readOnly value={manual} onFocus={event => event.currentTarget.select()}
                className="min-h-11 w-full min-w-0 rounded-lg border border-neutral-500 bg-white p-2 text-sm text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600" />
        </div>}
            </div>
        </details>
        <p role="status" className={notice ? "mt-2 text-xs text-brand-900" : "sr-only"}>{notice}</p>
    </section>;
}
