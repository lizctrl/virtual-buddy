"use client";

import { useEffect, useRef, useState } from "react";
import { panelPrimary, panelSecondary } from "@/app/components/dashboard/panel-styles";
import { confirmAction, runRequest, showSuccess, showToast } from "@/app/components/ui/alerts";
import { t } from "@/app/lib/i18n";
import { apiDelete, apiGet, apiPost } from "@/app/lib/api/client";

/** A private link that calendar apps read by themselves, so bookings appear and change there. */
export default function CalendarSubscription() {
    const [active, setActive] = useState<boolean | null>(null);
    const [url, setUrl] = useState("");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const working = useRef(false);
    const input = useRef<HTMLInputElement>(null);
    const heading = useRef<HTMLParagraphElement>(null);

    useEffect(() => { if (url) input.current?.focus(); }, [url]);

    async function run(task: () => Promise<void>) {
        if (working.current) return;
        working.current = true;
        setBusy(true); setNotice(""); setError("");
        try { await task(); } finally { working.current = false; setBusy(false); }
    }
    const load = () => run(async () => {
        const result = await apiGet<{ active: boolean }>("/api/v1/calendar-feed");
        if (result.ok) setActive(result.data.active); else setError(result.message);
    });
    const create = () => run(async () => {
        const request = () => apiPost<{ path: string }>("/api/v1/calendar-feed", {});
        const labels = { busy: t("Creando enlace…"), failed: t("No pudimos crear el enlace") };
        // El servidor cambia la clave: lo que ya estaba conectado con el enlace anterior deja de actualizarse.
        const result = active ? await confirmAction({ ...labels, title: t("¿Crear otro enlace?"), text: t("El enlace anterior dejará de funcionar. Tendrás que conectar tu calendario de nuevo."), action: t("Crear otro enlace"), request })
            : await runRequest({ ...labels, request });
        if (!result?.ok) return;
        setActive(true);
        setUrl(window.location.origin + result.data.path);
        void showToast(t("¡Enlace creado correctamente!"));
    });
    const remove = () => run(async () => {
        const result = await confirmAction({
            title: t("¿Desactivar tu enlace?"), text: t("Tu calendario dejará de recibir tus citas. Tus citas en Virtual Buddy no cambian."), danger: true,
            action: t("Sí, desactivar"), busy: t("Desactivando enlace…"), failed: t("No pudimos desactivar el enlace"), request: () => apiDelete("/api/v1/calendar-feed")
        });
        if (!result?.ok) return;
        setActive(false); setUrl("");
        await showSuccess({ title: t("¡Enlace desactivado correctamente!"), text: t("Quita también la suscripción en tu calendario.") });
        heading.current?.focus();
    });
    async function copy() {
        try { await navigator.clipboard.writeText(url); setNotice(""); void showToast(t("¡Enlace copiado!")); }
        catch { input.current?.focus(); input.current?.select(); setNotice(t("Copia el enlace seleccionado.")); }
    }

    return <details className="mt-4 min-w-0 rounded-2xl border border-neutral-200 bg-surface p-4 text-sm text-neutral-700"
        onToggle={event => { if (event.currentTarget.open && active === null) void load(); }}>
        <summary className="cursor-pointer py-3 font-semibold text-brand-900 focus-visible:outline-2 focus-visible:outline-brand-600">{t("Ver mis citas en mi calendario")}</summary>
        <div className="mt-2 space-y-3" aria-busy={busy}>
            <p ref={heading} tabIndex={-1} className="leading-relaxed focus:outline-none">{t("Conecta el Calendario de tu Mac o iPhone una sola vez. Tus reservas, y las que tus clientes hacen en tu negocio si tienes uno, aparecerán y se actualizarán solas; una cita nueva o cancelada puede tardar en verse.")}</p>
            {active === null && !error && <p role="status">{t("Consultando…")}</p>}
            {active === false && <button type="button" className={panelPrimary} disabled={busy} onClick={() => void create()}>{t("Crear mi enlace")}</button>}
            {url && <div className="space-y-3 rounded-xl border border-brand-200 bg-brand-50 p-3">
                <label className="block text-xs font-semibold">{t("Tu enlace privado")}<input ref={input} type="url" readOnly value={url} onFocus={event => event.currentTarget.select()}
                        className="mt-1 min-h-11 w-full min-w-0 rounded-lg border border-neutral-500 bg-surface p-2 text-sm font-normal text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600" />
                </label>
                <div className="flex flex-wrap gap-2">
                    <button type="button" className={panelPrimary} onClick={() => void copy()}>{t("Copiar enlace")}</button>
                    {/* webcal: makes the first request over plain HTTP, so only offer it where the site already is. */}
                    {url.startsWith("http:") && <a className={panelSecondary} href={url.replace(/^http:/, "webcal:")}>{t("Abrir en Calendario")}</a>}
                </div>
                <ol className="list-decimal space-y-1 pl-5">
                    <li>{t("En tu Mac, abre Calendario.")}</li>
                    <li>{t("Elige Archivo y luego Nueva suscripción a calendario.")}</li>
                    <li>{t("Pega el enlace, pulsa Suscribirse y elige cada cuánto actualizar.")}</li>
                </ol>
                <p className="text-xs leading-relaxed">{t("Cópialo ahora: por seguridad no se vuelve a mostrar. Quien tenga el enlace puede ver el servicio, el negocio y la hora de tus citas y, si tienes un negocio, el nombre de tus clientes. No lo compartas.")}</p>
            </div>}
            {active && !url && <p>{t("Ya creaste un enlace. Si lo perdiste o lo compartiste por error, crea otro: el anterior dejará de funcionar.")}</p>}
            {active && <div className="flex flex-wrap gap-2">
                {!url && <button type="button" className={panelSecondary} disabled={busy} onClick={() => void create()}>{t("Crear otro enlace")}</button>}
                <button type="button" className={panelSecondary} disabled={busy} onClick={() => void remove()}>{t("Desactivar enlace")}</button>
            </div>}
            {error && <div role="alert" className="text-danger-800"><p>{error}</p>
                {active === null && <button type="button" className={`${panelSecondary} mt-2`} disabled={busy} onClick={() => void load()}>{t("Reintentar")}</button>}</div>}
            <p role="status" className={notice ? "text-brand-900" : "sr-only"}>{notice}</p>
        </div>
    </details>;
}
