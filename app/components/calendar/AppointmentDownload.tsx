"use client";

import { useState, type MouseEvent } from "react";
import { calendarCopyError, createAppointmentIcs, googleCalendarUrl, type PersonalCalendarCopy } from "@/app/lib/appointment-ics";
import { panelSecondary } from "@/app/components/dashboard/panel-styles";

export default function AppointmentDownload({ event }: { event: PersonalCalendarCopy }) {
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
            setNotice("Archivo preparado. Ábrelo para agregar la cita a tu calendario.");
        } catch {
            setError("No se pudo preparar el archivo. Intenta descargarlo de nuevo.");
        } finally {
            anchor.remove();
            if (url) { const resource = url; setTimeout(() => URL.revokeObjectURL(resource), 1000); }
        }
    }

    return <section aria-label="Guardar en tu calendario" className="mt-3 rounded-xl border border-brand-100 bg-white p-3">
        <p className="mb-2 text-sm font-semibold text-brand-950">Guardar en mi calendario</p>
        <div className="flex flex-wrap gap-2">
            {google && <a href={google} target="_blank" rel="noopener noreferrer" className={`${panelSecondary} max-w-full text-center`}>Google<span className="sr-only"> Calendar (abre otra pestaña)</span></a>}
            <button type="button" disabled={!!unavailable} onClick={download} className={`${panelSecondary} max-w-full text-center disabled:opacity-50`}>Apple u Outlook (.ics)</button>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-neutral-600">Es una copia sin notas ni contactos. No se sincroniza: si la cita cambia, actualízala también en tu calendario.</p>
        {closed && <p className="mt-2 text-xs text-neutral-600">El archivo conserva el estado cancelado o rechazado de esta cita.</p>}
        {unavailable && <p className="mt-2 text-xs text-neutral-600">{unavailable}</p>}
        {notice && <p role="status" className="mt-2 text-xs text-brand-900">{notice}</p>}
        {error && <p role="alert" className="mt-2 text-xs text-danger-800">{error}</p>}
    </section>;
}
