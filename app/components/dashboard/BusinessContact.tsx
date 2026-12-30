"use client";

import { t } from "@/app/lib/i18n";
import { PageFooter } from "@/app/components/layout/PageLayout";
import { type FormEvent, useRef, useState } from "react";
import { runRequest, showToast } from "@/app/components/ui/alerts";
import Input from "@/app/components/ui/Input";
import { apiPatch } from "@/app/lib/api/client";
import { formatWhatsapp, whatsappDigits, whatsappError } from "@/app/lib/whatsapp";
import PanelSection, { PublishedChip } from "./PanelSection";
import { panelPrimary } from "./panel-styles";

/** Optional public number. Mount with key={businessId}: a draft never moves to another business. */
export default function BusinessContact({ businessId, whatsapp, onSave }: {
    businessId: number; whatsapp: string | null; onSave: (whatsapp: string | null) => void;
}) {
    const [value, setValue] = useState(whatsapp ? formatWhatsapp(whatsapp) : "");
    const [saving, setSaving] = useState(false);
    const [fieldError, setFieldError] = useState("");
    const submitting = useRef(false);
    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) return;
        const digits = whatsappDigits(value);
        if (digits === undefined) {
            setFieldError(t(whatsappError));
            document.getElementById("business-whatsapp")?.focus();
            return;
        }
        submitting.current = true;
        setSaving(true);
        try {
            const result = await runRequest({ busy: t("Guardando cambios…"), failed: t("No pudimos guardar el WhatsApp"), request: () => apiPatch<{ whatsapp: string | null }>(`/api/v1/business/${businessId}`, { whatsapp: digits }) });
            if (!result.ok) return;
            setValue(result.data.whatsapp ? formatWhatsapp(result.data.whatsapp) : "");
            onSave(result.data.whatsapp);
            void showToast(result.data.whatsapp ? t("¡WhatsApp actualizado correctamente!") : t("Tu negocio ya no muestra WhatsApp"));
        } finally {
            submitting.current = false;
            setSaving(false);
        }
    }

    return (
        <PanelSection id="business-contact-title" icon="message" tone="green" title="WhatsApp" text={t("Para que tus clientes te escriban.")}
            aside={<PublishedChip on={!!whatsapp} yes={t("Visible")} no={t("Opcional")} />}>
            <form onSubmit={save} aria-busy={saving} className="min-w-0 space-y-4">
                <fieldset disabled={saving} className="min-w-0">
                    <Input id="business-whatsapp" type="tel" autoComplete="off" maxLength={30} label={t("Número de WhatsApp")} placeholder="8888 7777"
                        aria-describedby="business-whatsapp-help" error={fieldError || undefined} value={value}
                        onChange={event => { setValue(event.target.value); setFieldError(""); }} />
                    <p id="business-whatsapp-help" className="mt-1 text-xs text-neutral-600">{t("Es público: usa el número del negocio. Déjalo vacío para no mostrarlo.")}</p>
                </fieldset>
                <PageFooter><button type="submit" className={panelPrimary} disabled={saving}>{saving ? t("Guardando…") : t("Guardar WhatsApp")}</button></PageFooter>
            </form>
        </PanelSection>
    );
}
