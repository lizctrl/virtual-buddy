"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import BusinessCover, { CoverArtIcon } from "@/app/components/directory/BusinessCover";
import Input from "@/app/components/ui/Input";
import { apiPatch } from "@/app/lib/api/client";
import { coverArts, coverColors, isCoverArt, isCoverColor, taglineLimit, type BusinessCoverFields, type CoverArt, type CoverColor } from "@/app/lib/business-cover";
import { panelPrimary } from "./panel-styles";

const focusRing = "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-700";

/** Montar con key={businessId}: un borrador nunca pasa a otro negocio. */
export default function BusinessAppearance({ businessId, name, cover, onSave }: {
    businessId: number; name: string; cover: BusinessCoverFields; onSave: (cover: BusinessCoverFields) => void;
}) {
    const [color, setColor] = useState<CoverColor>(isCoverColor(cover.coverColor) ? cover.coverColor : "petroleo");
    const [art, setArt] = useState<CoverArt | null>(isCoverArt(cover.coverArt) ? cover.coverArt : null);
    const [tagline, setTagline] = useState(cover.tagline ?? "");
    const [saving, setSaving] = useState(false);
    // Un objeto nuevo por fallo, para volver a enfocar el mismo mensaje.
    const [error, setError] = useState<{ message: string } | null>(null);
    const [notice, setNotice] = useState("");
    const submitting = useRef(false);
    const alert = useRef<HTMLParagraphElement>(null);
    const status = useRef<HTMLParagraphElement>(null);
    useEffect(() => { if (error) alert.current?.focus(); }, [error]);
    useEffect(() => { if (notice) status.current?.focus(); }, [notice]);

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) return;
        submitting.current = true;
        setSaving(true);
        setError(null);
        setNotice("");
        try {
            const result = await apiPatch<BusinessCoverFields>(`/api/v1/business/${businessId}`, { coverColor: color, coverArt: art, tagline });
            if (!result.ok) { setError({ message: result.message }); return; }
            setTagline(result.data.tagline ?? "");
            onSave({ coverColor: result.data.coverColor, coverArt: result.data.coverArt, tagline: result.data.tagline });
            setNotice("Portada guardada. Tus clientes ya la ven en tu página.");
        } finally {
            submitting.current = false;
            setSaving(false);
        }
    }

    return <section aria-labelledby="business-cover-title" className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-card sm:p-6">
        <h2 id="business-cover-title" tabIndex={-1} className="font-bold text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700">Portada de tu negocio</h2>
        <p className="mt-1 text-sm text-neutral-600">La ves en Inicio y tus clientes en la página donde reservan.</p>
        <div className="mt-5 grid min-w-0 items-start gap-6 xl:grid-cols-2">
            <div role="group" aria-label="Vista previa" className="min-w-0 xl:order-2">
                <p aria-hidden="true" className="mb-2 text-sm font-medium text-neutral-700">Vista previa</p>
                <BusinessCover name={name} cover={{ coverColor: color, coverArt: art, tagline: tagline.trim() }} title={<p className="text-xl font-semibold break-words text-neutral-900">{name}</p>} />
            </div>
            <form onSubmit={save} aria-busy={saving} className="min-w-0 space-y-5">
                <fieldset disabled={saving} className="min-w-0">
                    <legend className="text-sm font-medium text-neutral-700">Color: <span className="font-semibold text-neutral-900">{coverColors[color].label}</span></legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                        {(Object.keys(coverColors) as CoverColor[]).map(key => <label key={key} title={coverColors[key].label} className="relative cursor-pointer">
                            <input type="radio" name="cover-color" value={key} checked={color === key} onChange={() => { setColor(key); setNotice(""); }} aria-label={coverColors[key].label} className="peer sr-only" />
                            <span aria-hidden="true" style={{ backgroundColor: coverColors[key].hex }} className={`flex size-11 items-center justify-center rounded-full border-2 border-white text-lg font-bold text-transparent ring-1 ring-line peer-checked:text-white peer-checked:ring-2 peer-checked:ring-neutral-900 ${focusRing}`}>✓</span>
                        </label>)}
                    </div>
                </fieldset>
                <fieldset disabled={saving} className="min-w-0">
                    <legend className="text-sm font-medium text-neutral-700">Dibujo</legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                        {([null, ...Object.keys(coverArts)] as (CoverArt | null)[]).map(key => <label key={key ?? "none"} className="relative cursor-pointer">
                            <input type="radio" name="cover-art" value={key ?? ""} checked={art === key} onChange={() => { setArt(key); setNotice(""); }} className="peer sr-only" />
                            <span className={`flex min-h-11 items-center gap-2 rounded-control border border-line px-3 text-sm text-neutral-700 hover:bg-brand-50 peer-checked:border-brand-700 peer-checked:bg-brand-50 peer-checked:font-semibold peer-checked:text-brand-800 ${focusRing}`}>
                                {key && <CoverArtIcon art={key} className="size-4 shrink-0" />}{key ? coverArts[key] : "Sin dibujo"}
                            </span>
                        </label>)}
                    </div>
                </fieldset>
                <fieldset disabled={saving} className="min-w-0">
                    <Input id="business-tagline" label="Frase (opcional)" autoComplete="off" maxLength={taglineLimit} placeholder="Tu estilo, sin esperas" aria-describedby="business-tagline-help"
                        value={tagline} onChange={event => { setTagline(event.target.value); setNotice(""); }} />
                    <p id="business-tagline-help" className="mt-1 text-xs text-neutral-600">Hasta {taglineLimit} caracteres. Es pública: no escribas datos personales.</p>
                </fieldset>
                <button type="submit" className={panelPrimary} disabled={saving}>{saving ? "Guardando…" : "Guardar portada"}</button>
                {notice && <p ref={status} role="status" tabIndex={-1} className="text-sm text-success-800 focus-visible:outline-2 focus-visible:outline-brand-600">{notice}</p>}
                {error && <p ref={alert} role="alert" tabIndex={-1} className="text-sm break-words text-danger-800 focus-visible:outline-2 focus-visible:outline-brand-600">{error.message}</p>}
            </form>
        </div>
    </section>;
}
