"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { createBookingQr } from "@/app/lib/booking-qr";
import { publicShareData, type PublicShareTarget } from "@/app/lib/public-share";
import { t } from "@/app/lib/i18n";
import { panelSecondary } from "@/app/components/dashboard/panel-styles";

export default function BookingQr({ target, origin }: { target: PublicShareTarget; origin: string }) {
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<Awaited<ReturnType<typeof createBookingQr>> | null>(null);
    const [error, setError] = useState("");
    const version = useRef(0);
    const generating = useRef(false);
    const toggle = useRef<HTMLButtonElement>(null);
    const heading = useRef<HTMLHeadingElement>(null);
    const panelId = useId();
    const headingId = useId();
    const data = publicShareData(target, origin);
    const ready = data && result?.url === data.url ? result : null;

    useEffect(() => { if (open) heading.current?.focus(); }, [open]);
    useEffect(() => () => { version.current++; }, []);

    function close() {
        version.current++;
        generating.current = false;
        setBusy(false);
        setOpen(false);
        requestAnimationFrame(() => toggle.current?.focus());
    }

    async function generate() {
        if (!data || generating.current) return;
        generating.current = true;
        const request = ++version.current;
        setOpen(true);
        setBusy(true);
        setError("");
        try {
            const qr = await createBookingQr(target, origin);
            if (request === version.current) setResult(qr);
        } catch {
            if (request === version.current) setError(t("No se pudo generar el código QR. Puedes reintentarlo o compartir el enlace."));
        } finally {
            if (request === version.current) { generating.current = false; setBusy(false); }
        }
    }

    return <div className="min-w-0">
        <button ref={toggle} type="button" className={`${panelSecondary} min-h-11`} disabled={!data}
            aria-expanded={open} aria-controls={panelId} onClick={() => open ? close() : void generate()}>{t("Código QR")}</button>
        {open && <section id={panelId} aria-labelledby={headingId} aria-busy={busy}
            onKeyDown={event => { if (event.key === "Escape") { event.stopPropagation(); close(); } }}
            className="mt-3 max-w-md rounded-2xl border border-brand-200 bg-surface p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
                <h3 ref={heading} id={headingId} tabIndex={-1} className="min-w-0 break-words font-bold text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600">{t("QR de")} {target.name}</h3>
                <button type="button" onClick={close} className={`${panelSecondary} min-h-11 shrink-0`} aria-label={t("Cerrar código QR")}>{t("Cerrar")}</button>
            </div>
            <p className="mt-2 text-sm text-neutral-600">{t("Escanea el código para abrir la página pública. El QR no reserva un cupo.")}</p>
            {busy && <p role="status" className="mt-3 text-sm text-neutral-600">{t("Generando código QR…")}</p>}
            {error && <div role="alert" className="mt-3 text-sm text-danger-800"><p>{error}</p>
                <button type="button" className={`${panelSecondary} mt-2 min-h-11`} onClick={() => void generate()}>{t("Reintentar QR")}</button>
            </div>}
            {ready && !busy && !error && <>
                <Image src={ready.png} width={256} height={256} unoptimized alt={t("Código QR del enlace público de {name}", { name: target.name })}
                    className="mx-auto mt-3 h-auto max-w-full rounded-lg" />
                <div className="mt-3 flex flex-wrap gap-2">
                    <a href={ready.png} download={ready.filename} className={`${panelSecondary} min-h-11`}>{t("Descargar QR en PNG")}</a>
                    <a href={ready.svg} download={ready.svgFilename} className={`${panelSecondary} min-h-11`}>{t("Descargar QR en SVG")}</a>
                </div>
                <p className="mt-2 text-xs text-neutral-600">{t("PNG para compartir como imagen. SVG para imprimir o ampliar sin perder nitidez.")}</p>
            </>}
            {data && <>
                <a href={data.url} className="mt-3 block min-h-11 break-all py-2 text-sm text-brand-800 underline">{data.url}</a>
                {["localhost", "127.0.0.1", "[::1]"].includes(new URL(data.url).hostname) && <p className="text-xs text-neutral-600">{t("Este enlace es local. Para compartirlo con otros dispositivos, usa la dirección pública del negocio.")}</p>}
            </>}
        </section>}
    </div>;
}
