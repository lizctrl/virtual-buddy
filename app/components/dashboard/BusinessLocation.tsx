"use client";

import { useRef, useState, type FormEvent } from "react";
import Select from "@/app/components/ui/Select";
import { apiPatch } from "@/app/lib/api/client";
import { businessLocation, provinces } from "@/app/lib/costa-rica-locations";
import { panelPrimary } from "./panel-styles";

export function LocationFields({ initialCode = null }: { initialCode?: number | null }) {
    const location = businessLocation(initialCode);
    const [provinceCode, setProvinceCode] = useState<number>(location?.provinceCode ?? 0);
    const [cantonCode, setCantonCode] = useState<number>(location?.cantonCode ?? 0);
    const province = provinces.find(item => item.code === provinceCode);

    return (
        <div className="grid gap-3 sm:grid-cols-2">
            <Select id="business-province" label="Provincia" value={provinceCode}
                onChange={event => { setProvinceCode(Number(event.target.value)); setCantonCode(0); }}
                options={[{ label: "Sin ubicación", value: 0 }, ...provinces.map(item => ({ label: item.name, value: item.code }))]}
                className="min-w-0 w-full bg-white text-sm" />
            <Select id="business-canton" name="cantonCode" label="Cantón" value={cantonCode || ""}
                disabled={!province} required={!!province} onChange={event => setCantonCode(Number(event.target.value))}
                options={[{ label: "Selecciona un cantón", value: "" }, ...(province?.cantons ?? []).map(([value, label]) => ({ value, label }))]}
                className="min-w-0 w-full bg-white text-sm disabled:bg-neutral-100" />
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
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const submitting = useRef(false);
    const errorRef = useRef<HTMLParagraphElement>(null);
    const saveButton = useRef<HTMLButtonElement>(null);

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) return;
        const code = Number(new FormData(event.currentTarget).get("cantonCode")) || null;
        submitting.current = true;
        setSaving(true);
        setError("");
        setNotice("");
        try {
            const result = await apiPatch<{ cantonCode: number | null }>(`/api/v1/business/${businessId}`, { cantonCode: code });
            if (result.ok) {
                onSave(result.data.cantonCode);
                setNotice("Ubicación guardada.");
                requestAnimationFrame(() => saveButton.current?.focus());
            } else {
                setError(result.message);
                requestAnimationFrame(() => errorRef.current?.focus());
            }
        } finally { submitting.current = false; setSaving(false); }
    }

    return (
        <section className="rounded-2xl border border-brand-100 bg-[#F5F9F8] p-4 sm:p-5">
            <form onSubmit={save} aria-busy={saving} className="min-w-0 max-w-2xl space-y-4 rounded-xl border border-brand-100 bg-white p-4 sm:p-5">
                <div>
                    <h2 className="font-bold text-neutral-900">Ubicación del negocio</h2>
                    <p className="mt-1 text-sm text-neutral-600">Publica la provincia y el cantón donde atiendes para que te encuentren en Explorar.</p>
                </div>
                <fieldset disabled={saving} className="min-w-0"><LocationFields initialCode={cantonCode} /></fieldset>
                <button ref={saveButton} type="submit" className={panelPrimary} disabled={saving}>{saving ? "Guardando…" : "Guardar ubicación"}</button>
                {notice && <p role="status" className="text-sm text-success-800">{notice}</p>}
                {error && <p ref={errorRef} tabIndex={-1} role="alert" className="text-sm break-words text-danger-800 focus-visible:outline-2 focus-visible:outline-brand-600">{error}</p>}
            </form>
        </section>
    );
}
