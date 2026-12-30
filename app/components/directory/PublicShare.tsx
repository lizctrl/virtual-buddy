"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { showToast } from "@/app/components/ui/alerts";
import AppIcon from "@/app/components/ui/AppIcon";
import { panelSecondary } from "@/app/components/dashboard/panel-styles";
import { deliverPublicLink, publicShareData, whatsappShareUrl, type PublicShareTarget } from "@/app/lib/public-share";
import { t } from "@/app/lib/i18n";
import BookingQr from "./BookingQr";

const subscribeOrigin = () => () => {};
const shareControl = `${panelSecondary} min-h-11`;

export default function PublicShare({ kind, id, name, compact = false, trigger }: PublicShareTarget & { /** Otro aspecto para el botón que abre el panel. */ trigger?: { className: string; content: ReactNode }; /** En celular queda solo el icono, para no quitarle espacio al nombre. */ compact?: boolean }) {
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [manual, setManual] = useState("");
    const origin = useSyncExternalStore(subscribeOrigin, () => window.location.origin, () => "");
    const publicData = publicShareData({ kind, id, name }, origin);
    const submitting = useRef(false);
    const input = useRef<HTMLInputElement>(null);
    const disclosure = useRef<HTMLDetailsElement>(null);
    const labelId = useId();
    useEffect(() => {
        const closeOutside = (event: PointerEvent) => {
            const details = disclosure.current;
            if (details?.open && !details.contains(event.target as Node)) details.open = false;
        };
        document.addEventListener("pointerdown", closeOutside);
        return () => document.removeEventListener("pointerdown", closeOutside);
    }, []);

    async function share(native: boolean, trigger: HTMLButtonElement) {
        if (submitting.current) return;
        const data = publicShareData({ kind, id, name }, window.location.origin);
        if (!data) { setNotice(t("No se pudo preparar el enlace público.")); return; }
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
            if (outcome === "copied") void showToast(t("¡Enlace copiado!"));
            else setNotice(outcome === "shared" ? t("Enlace preparado para compartir.") : t("Puedes copiar el enlace manualmente."));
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

    return <section aria-label={t("Compartir {name}", { name })} className="relative min-w-0 text-sm text-neutral-900" aria-busy={busy}>
        <details ref={disclosure} className="group" onToggle={event => { if (event.currentTarget.open) event.currentTarget.lastElementChild?.scrollIntoView?.({ block: "nearest" }); }} onKeyDown={event => {
            if (event.key === "Escape") {
                event.preventDefault();
                const disclosure = event.currentTarget;
                disclosure.open = false;
                disclosure.querySelector("summary")?.focus();
            }
        }}>
            <summary className={trigger ? `${trigger.className} cursor-pointer list-none [&::-webkit-details-marker]:hidden` : "inline-flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center gap-2 rounded-control border border-line bg-surface px-3 font-medium text-ink transition-colors duration-150 hover:border-neutral-300 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 sm:min-h-10 [&::-webkit-details-marker]:hidden"}>{trigger ? trigger.content : <><AppIcon name="share" className="size-[1.125rem] shrink-0" /><span className={compact ? "max-sm:sr-only" : undefined}>{t("Compartir")}</span></>}</summary>
            {/* Flota: abrirlo no mueve el botón ni el resto de la página. */}
            <div className="absolute top-full right-0 z-20 mt-1 scroll-my-4 w-80 max-w-[calc(100vw-4rem)] space-y-3 rounded-card border border-line bg-raised p-3 shadow-popover">
        <div className="flex flex-wrap gap-2">
            <button type="button" className={shareControl} disabled={busy} onClick={event => void share(true, event.currentTarget)}>
                <AppIcon name="share" className="size-4 shrink-0" /> {busy ? t("Preparando enlace…") : t("Compartir")}
            </button>
            <button type="button" className={shareControl} disabled={busy} onClick={event => void share(false, event.currentTarget)}>
                <AppIcon name="link" className="size-4 shrink-0" /> {t("Copiar enlace")}</button>
            {publicData && <a href={whatsappShareUrl(publicData)} target="_blank" rel="noopener noreferrer" className={shareControl}>
                WhatsApp <span className="sr-only">{t("(abre otra pestaña; tú eliges el destinatario)")}</span>
            </a>}
        </div>
        <BookingQr key={`${kind}:${id}:${origin}`} target={{ kind, id, name }} origin={origin} />
        {manual && <div className="rounded-xl border border-brand-200 bg-brand-50 p-3">
            <label htmlFor={labelId} className="mb-1 block text-xs font-semibold">{t("Enlace público para compartir")}</label>
            <input ref={input} id={labelId} type="url" readOnly value={manual} onFocus={event => event.currentTarget.select()}
                className="min-h-11 w-full min-w-0 rounded-lg border border-neutral-500 bg-surface p-2 text-sm text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600" />
        </div>}
            </div>
        </details>
        <p role="status" className={notice ? "mt-2 text-xs text-brand-900" : "sr-only"}>{notice}</p>
    </section>;
}
