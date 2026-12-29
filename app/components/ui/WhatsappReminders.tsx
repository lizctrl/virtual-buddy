"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import PanelSection, { failedNotice, PublishedChip } from "@/app/components/dashboard/PanelSection";
import { panelPrimary, panelSecondary } from "@/app/components/dashboard/panel-styles";
import { apiGet, apiPut } from "@/app/lib/api/client";
import { reminderConsentText, reminderHours, type ReminderPreference } from "@/app/lib/reminder-rules";

/**
 * Shows nothing while the feature is off or the preference is unknown: the page around it never depends on it.
 * `startsAt` is the appointment just booked; with less than a day left it gets no reminder, so nothing is promised.
 */
export default function WhatsappReminders({ startsAt }: { startsAt?: string }) {
    const [preference, setPreference] = useState<ReminderPreference | null>(null);
    const [soon] = useState(() => !!startsAt && Date.parse(startsAt) - Date.now() < reminderHours * 3_600_000);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const submitting = useRef(false);
    const title = useRef<HTMLDivElement>(null);
    const alert = useRef<HTMLParagraphElement>(null);

    useEffect(() => {
        if (soon) return;
        let active = true;
        apiGet<ReminderPreference>("/api/v1/reminders").then(result => { if (active && result?.ok) setPreference(result.data); });
        return () => { active = false; };
    }, [soon]);

    async function change(active: boolean) {
        if (submitting.current) return;
        submitting.current = true;
        setSaving(true);
        setError("");
        const result = await apiPut<ReminderPreference>("/api/v1/reminders", { active });
        submitting.current = false;
        setSaving(false);
        if (result.ok) {
            setPreference(result.data);
            // The button that was pressed is replaced by the other one.
            requestAnimationFrame(() => title.current?.querySelector<HTMLElement>("h2")?.focus());
        } else {
            setError(result.message);
            requestAnimationFrame(() => alert.current?.focus());
        }
    }

    if (soon || !preference?.available) return null;
    const { active, phone } = preference;
    return <div ref={title} className={startsAt && "mt-4"}>
        <PanelSection id="whatsapp-reminders-title" icon="notifications" tone="green" title="Recordatorios por WhatsApp" text="Un aviso, un día antes de cada cita."
            aside={active && <PublishedChip on yes="Activados" no="" />}>
            {!phone ? <p className="text-sm text-neutral-700">{startsAt ? <>Para recibirlos, agrega un teléfono válido en <Link href="/profile" className="font-semibold text-brand-700 underline">Mi perfil</Link>.</> : "Para recibirlos, agrega un teléfono válido en Tus datos."}</p>
                : active ? <Fragment key="on">
                    <p className="text-sm text-neutral-700">Te escribiremos al <strong className="font-semibold whitespace-nowrap text-ink">{phone}</strong>.</p>
                    <button type="button" className={`${panelSecondary} mt-3`} disabled={saving} onClick={() => change(false)}>{saving ? "Guardando…" : "Desactivar recordatorios"}</button>
                </Fragment> : <Fragment key="off">{/* Separate buttons: a double click must not accept and leave. */}
                    <p className="text-sm text-neutral-700">{reminderConsentText} Te escribiremos al <strong className="font-semibold whitespace-nowrap text-ink">{phone}</strong>.</p>
                    <button type="button" className={`${panelPrimary} mt-3`} disabled={saving} onClick={() => change(true)}>{saving ? "Guardando…" : "Acepto, activar recordatorios"}</button>
                    <p className="mt-2 text-xs text-neutral-600">Puedes desactivarlos cuando quieras en Mi perfil.</p>
                </Fragment>}
            {error && <p ref={alert} tabIndex={-1} role="alert" className={`mt-3 ${failedNotice}`}>{error}</p>}
        </PanelSection>
    </div>;
}
