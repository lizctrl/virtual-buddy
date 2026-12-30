"use client";

import { PageFooter } from "@/app/components/layout/PageLayout";
import Link from "next/link";
import { type FormEvent, useRef, useState } from "react";
import { runRequest, showToast } from "@/app/components/ui/alerts";
import BusinessCover, { CoverArtIcon } from "@/app/components/directory/BusinessCover";
import AppIcon from "@/app/components/ui/AppIcon";
import Input from "@/app/components/ui/Input";
import { apiPatch } from "@/app/lib/api/client";
import { coverArts, coverColors, isCoverArt, isCoverColor, taglineLimit, type BusinessCoverFields, type CoverArt, type CoverColor } from "@/app/lib/business-cover";
import PanelSection from "./PanelSection";
import { t } from "@/app/lib/i18n";
import { panelPrimary, panelSecondary } from "./panel-styles";

const focusRing = "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-700";

/** Montar con key={businessId}: un borrador nunca pasa a otro negocio. */
export default function BusinessAppearance({ businessId, name, cover, logo, onSave }: {
    businessId: number; name: string; cover: BusinessCoverFields; logo?: string | null; onSave: (cover: BusinessCoverFields) => void;
}) {
    const [color, setColor] = useState<CoverColor>(isCoverColor(cover.coverColor) ? cover.coverColor : "petroleo");
    const [art, setArt] = useState<CoverArt | null>(isCoverArt(cover.coverArt) ? cover.coverArt : null);
    const [tagline, setTagline] = useState(cover.tagline ?? "");
    const [saving, setSaving] = useState(false);
    const submitting = useRef(false);
    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) return;
        submitting.current = true;
        setSaving(true);
        try {
            const result = await runRequest({ busy: t("Guardando cambios…"), failed: t("No pudimos guardar la portada"), request: () => apiPatch<BusinessCoverFields>(`/api/v1/business/${businessId}`, { coverColor: color, coverArt: art, tagline }) });
            if (!result.ok) return;
            setTagline(result.data.tagline ?? "");
            onSave({ coverColor: result.data.coverColor, coverArt: result.data.coverArt, tagline: result.data.tagline });
            void showToast(t("¡Portada actualizada correctamente!"));
        } finally {
            submitting.current = false;
            setSaving(false);
        }
    }

    // La vista previa ya muestra el borrador; esto avisa que los clientes todavía no.
    const pending = color !== (isCoverColor(cover.coverColor) ? cover.coverColor : "petroleo")
        || art !== (isCoverArt(cover.coverArt) ? cover.coverArt : null) || tagline.trim() !== (cover.tagline ?? "");

    return <PanelSection id="business-cover-title" icon="business" tone="petrol" title={t("Portada de tu negocio")} text={t("Lo primero que ven tus clientes al reservar.")}
        aside={<Link href={`/businesses/${businessId}`} className={`${panelSecondary} max-sm:w-full`}>{t("Ver mi página")} <AppIcon name="open" className="size-4 shrink-0" /></Link>}>
        <div className="grid min-w-0 items-start gap-6 xl:grid-cols-2 xl:gap-8">
            <div role="group" aria-label={t("Vista previa")} className="min-w-0 xl:sticky xl:top-0 xl:order-2">
                <p aria-hidden="true" className="mb-2 text-sm font-medium text-neutral-700">{t("Así se ve")}</p>
                <BusinessCover name={name} logo={logo} cover={{ coverColor: color, coverArt: art, tagline: tagline.trim() }} title={<p className="text-xl font-semibold break-words text-neutral-900">{name}</p>} />
            </div>
            <form onSubmit={save} aria-busy={saving} className="min-w-0 space-y-5">
                <fieldset disabled={saving} className="min-w-0">
                    <legend className="text-sm font-medium text-neutral-700">{t("Color:")} <span className="font-semibold text-neutral-900">{coverColors[color].label}</span></legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                        {(Object.keys(coverColors) as CoverColor[]).map(key => <label key={key} title={coverColors[key].label} className="relative cursor-pointer">
                            <input type="radio" name="cover-color" value={key} checked={color === key} onChange={() => { setColor(key); }} aria-label={coverColors[key].label} className="peer sr-only" />
                            <span aria-hidden="true" style={{ backgroundColor: coverColors[key].hex }} className={`flex size-11 items-center justify-center rounded-full border-2 border-surface text-lg font-bold text-transparent ring-1 ring-line peer-checked:text-white peer-checked:ring-2 peer-checked:ring-neutral-900 ${focusRing}`}>✓</span>
                        </label>)}
                    </div>
                </fieldset>
                <fieldset disabled={saving} className="min-w-0">
                    <legend className="text-sm font-medium text-neutral-700">{t("Dibujo")}</legend>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                        {([null, ...Object.keys(coverArts)] as (CoverArt | null)[]).map(key => <label key={key ?? "none"} className="relative cursor-pointer">
                            <input type="radio" name="cover-art" value={key ?? ""} checked={art === key} onChange={() => { setArt(key); }} className="peer sr-only" />
                            <span className={`flex h-full min-h-11 items-center gap-2 rounded-xl border border-line px-2.5 py-2 text-sm leading-tight text-neutral-700 sm:min-h-20 sm:flex-col sm:justify-center sm:px-1.5 sm:text-center sm:text-xs hover:bg-brand-50 peer-checked:border-brand-700 peer-checked:bg-brand-50 peer-checked:font-semibold peer-checked:text-brand-800 ${focusRing}`}>
                                {key ? <CoverArtIcon art={key} className="size-5 shrink-0" /> : <AppIcon name="close" className="size-5 shrink-0" />}{key ? coverArts[key] : t("Sin dibujo")}
                            </span>
                        </label>)}
                    </div>
                </fieldset>
                <fieldset disabled={saving} className="min-w-0">
                    <Input id="business-tagline" label={t("Frase (opcional)")} autoComplete="off" maxLength={taglineLimit} placeholder={t("Tu estilo, sin esperas")} aria-describedby="business-tagline-help"
                        value={tagline} onChange={event => { setTagline(event.target.value); }} />
                    <p id="business-tagline-help" className="mt-1 text-xs text-neutral-600">{t("Hasta {count} caracteres. Es pública: no escribas datos personales.", { count: taglineLimit })}</p>
                </fieldset>
                <PageFooter status={pending && !saving && <p className="text-sm text-neutral-600">{t("Tienes cambios sin guardar.")}</p>}>
                    <button type="submit" className={panelPrimary} disabled={saving}>{saving ? t("Guardando…") : t("Guardar portada")}</button>
                </PageFooter>
            </form>
        </div>
    </PanelSection>;
}
