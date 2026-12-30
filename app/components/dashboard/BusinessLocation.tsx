"use client";

import { PageFooter } from "@/app/components/layout/PageLayout";
import { useRef, useState, type FormEvent } from "react";
import { runRequest, showToast } from "@/app/components/ui/alerts";
import Select from "@/app/components/ui/Select";
import { apiPatch } from "@/app/lib/api/client";
import { businessLocation, provinces } from "@/app/lib/costa-rica-locations";
import PanelSection, { PublishedChip } from "./PanelSection";
import { t } from "@/app/lib/i18n";
import { panelPrimary } from "./panel-styles";

export function LocationFields({ initialCode = null }: { initialCode?: number | null }) {
    const location = businessLocation(initialCode);
    const [provinceCode, setProvinceCode] = useState<number>(location?.provinceCode ?? 0);
    const [cantonCode, setCantonCode] = useState<number>(location?.cantonCode ?? 0);
    const province = provinces.find(item => item.code === provinceCode);

    return (
        <div className="grid gap-3 sm:grid-cols-2">
            <Select id="business-province" label={t("Provincia")} value={provinceCode}
                onChange={event => { setProvinceCode(Number(event.target.value)); setCantonCode(0); }}
                options={[{ label: t("Sin ubicación"), value: 0 }, ...provinces.map(item => ({ label: item.name, value: item.code }))]}
                className="min-w-0 w-full bg-surface text-sm" />
            <Select id="business-canton" name="cantonCode" label={t("Cantón")} value={cantonCode || ""}
                disabled={!province} required={!!province} onChange={event => setCantonCode(Number(event.target.value))}
                options={[{ label: t("Selecciona un cantón"), value: "" }, ...(province?.cantons ?? []).map(([value, label]) => ({ value, label }))]}
                className="min-w-0 w-full bg-surface text-sm disabled:bg-neutral-100" />
        </div>
    );
}

export default function BusinessLocation({ businessId, cantonCode, onSave }: {
    businessId: number;
    cantonCode: number | null;
    onSave: (code: number | null) => void;
}) {
    return <LocationForm key={businessId} businessId={businessId} cantonCode={cantonCode} onSave={onSave} />;
}

function LocationForm({ businessId, cantonCode, onSave }: {
    businessId: number; cantonCode: number | null; onSave: (code: number | null) => void;
}) {
    const [saving, setSaving] = useState(false);
    const submitting = useRef(false);
    const saveButton = useRef<HTMLButtonElement>(null);

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) return;
        const code = Number(new FormData(event.currentTarget).get("cantonCode")) || null;
        submitting.current = true;
        setSaving(true);
        try {
            const result = await runRequest({ busy: t("Guardando cambios…"), failed: t("No pudimos guardar la ubicación"), request: () => apiPatch<{ cantonCode: number | null }>(`/api/v1/business/${businessId}`, { cantonCode: code }) });
            if (!result.ok) return;
            onSave(result.data.cantonCode);
            requestAnimationFrame(() => saveButton.current?.focus());
            void showToast(t("¡Ubicación actualizada correctamente!"));
        } finally { submitting.current = false; setSaving(false); }
    }

    return (
        <PanelSection id="business-location-title" icon="location" tone="sand" title={t("Ubicación")} text={t("Para que te encuentren en Explorar.")}
            aside={<PublishedChip on={cantonCode !== null} yes={t("Visible")} no={t("Sin ubicación")} />}>
            <form onSubmit={save} aria-busy={saving} className="min-w-0 space-y-4">
                <fieldset disabled={saving} className="min-w-0"><LocationFields initialCode={cantonCode} /></fieldset>
                <PageFooter><button ref={saveButton} type="submit" className={panelPrimary} disabled={saving}>{saving ? t("Guardando…") : t("Guardar ubicación")}</button></PageFooter>
            </form>
        </PanelSection>
    );
}
