"use client";

import { useState, type MouseEvent } from "react";
import { calendarCopyError, createAppointmentIcs, googleCalendarUrl, type PersonalCalendarCopy } from "@/app/lib/appointment-ics";
import RowCircle from "@/app/components/ui/RowCircle";
import { t } from "@/app/lib/i18n";
import { panelSecondary } from "@/app/components/dashboard/panel-styles";

export default function AppointmentDownload({ event, compact = false }: { event: PersonalCalendarCopy; /** One line for the appointment detail; its advice appears after use. */ compact?: boolean }) {
    const unavailable = calendarCopyError(event);
    const closed = ["cancelled", "rejected"].includes(event.status);
    const google = closed ? null : googleCalendarUrl(event);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    function download(eventClick: MouseEvent<HTMLButtonElement>) {
        setError(""); setNotice("");
        let url: string | undefined;
        const anchor = document.createElement("a");
        try {
            const file = createAppointmentIcs(event, window.location.origin);
            url = URL.createObjectURL(new Blob([file.text], { type: "text/calendar;charset=utf-8" }));
            anchor.href = url; anchor.download = file.filename;
            // Keep the temporary link inside the modal; the rest of the page is inert.
            anchor.hidden = true;
            eventClick.currentTarget.parentElement!.appendChild(anchor); anchor.click();
            setNotice(t("Archivo preparado. Ábrelo para agregar la cita a tu calendario."));
        } catch {
            setError(t("No se pudo preparar el archivo. Intenta descargarlo de nuevo."));
        } finally {
            anchor.remove();
            if (url) { const resource = url; setTimeout(() => URL.revokeObjectURL(resource), 1000); }
        }
    }

    if (compact) {
        const link = "relative after:absolute after:inset-x-0 after:-inset-y-2.5 inline-flex min-h-6 items-center text-brand-800 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-800 focus-visible:outline-2 focus-visible:outline-brand-700";
        return unavailable ? null : <section aria-label={t("Guardar en tu calendario")} className="mt-5 space-y-3 text-left">
            <div className="flex items-center gap-3">
                <RowCircle icon="add" />
                <div className="min-w-0 flex-1 text-sm">
                    <p className="text-lg leading-snug font-bold text-ink max-[360px]:text-base">{t("Mi calendario")}</p>
                    <div className="flex gap-5">
                        {google && <a href={google} target="_blank" rel="noopener noreferrer" className={link} onClick={() => { setError(""); setNotice(t("Guárdala en Google Calendar.")); }}><span className="sr-only">{t("Agregar a")} </span>Google<span className="sr-only"> {t("Calendar (abre otra pestaña)")}</span></a>}
                        <button type="button" onClick={download} className={link}><span className="sr-only">{t("Agregar a")} </span>Apple<span className="sr-only"> {t("u Outlook (archivo .ics)")}</span></button>
                    </div>
                </div>
            </div>
            {notice && <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-950">{notice} {t("Si la cita cambia, actualízala también ahí.")}</p>}
            {error && <p role="alert" className="text-sm text-danger-800">{error}</p>}
        </section>;
    }
    return <section aria-label={t("Guardar en tu calendario")} className="mt-3 rounded-xl border border-brand-100 bg-surface p-3">
        <p className="mb-2 text-sm font-semibold text-brand-950">{t("Guardar en mi calendario")}</p>
        <div className="flex flex-wrap gap-2">
            {google && <a href={google} target="_blank" rel="noopener noreferrer" className={`${panelSecondary} max-w-full text-center`}>Google<span className="sr-only"> {t("Calendar (abre otra pestaña)")}</span></a>}
            <button type="button" disabled={!!unavailable} onClick={download} className={`${panelSecondary} max-w-full text-center disabled:opacity-50`}>{t("Apple u Outlook (.ics)")}</button>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-neutral-600">{t("Es una copia sin notas ni contactos. No se sincroniza: si la cita cambia, actualízala también en tu calendario.")}</p>
        {closed && <p className="mt-2 text-xs text-neutral-600">{t("El archivo conserva el estado cancelado o rechazado de esta cita.")}</p>}
        {unavailable && <p className="mt-2 text-xs text-neutral-600">{unavailable}</p>}
        {notice && <p role="status" className="mt-2 text-xs text-brand-900">{notice}</p>}
        {error && <p role="alert" className="mt-2 text-xs text-danger-800">{error}</p>}
    </section>;
}
