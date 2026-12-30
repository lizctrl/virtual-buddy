"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import BusinessIdentity from "@/app/components/directory/BusinessIdentity";
import AppIcon from "@/app/components/ui/AppIcon";
import { bannerStyles, coverColors, isBannerStyle, isCoverColor, type BannerStyle, type CoverColor } from "@/app/lib/business-cover";
import { imageKinds, imageTypes, imageUrl, logoUrl, megabytes, type ImageKind } from "@/app/lib/business-image";
import { centered, checkImageFile } from "@/app/lib/image-file";
import type { OwnedBusiness } from "@/app/lib/owned-businesses";
import { BannerBackground, bannerPosition } from "./DashboardWelcomeBanner";
import type { IdentityDraft } from "./dashboard-draft";
import ImagePositioner from "./ImagePositioner";
import { t } from "@/app/lib/i18n";
import { Group, swatch, textButton } from "./customizer-parts";

const imageButton = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control border border-line bg-surface px-2.5 text-[0.8125rem] font-medium text-ink hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50 lg:pointer-fine:min-h-8";
const removeButton = `${imageButton} px-0 min-w-11 text-danger-700 lg:pointer-fine:min-w-8`;

/** Zona donde también se puede soltar un archivo. Las acciones van donde cada imagen las necesita. */
function ImageDrop({ kind, action, disabled, onFile, children }: { kind: ImageKind; action: string; disabled: boolean; onFile: (file: File) => void; children: (pick: ReactNode) => ReactNode }) {
    const [over, setOver] = useState(false);
    const [error, setError] = useState("");
    const input = useRef<HTMLInputElement>(null);
    const help = useId();
    const { original, width, height } = imageKinds[kind];
    async function pick(file?: File) {
        if (!file) return;
        const problem = await checkImageFile(file, kind);
        setError(problem ?? "");
        if (!problem) onFile(file);
    }
    return <div onDragOver={event => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={event => { event.preventDefault(); setOver(false); if (!disabled) void pick(event.dataTransfer.files[0]); }}
        className={`rounded-control ${over ? "outline-2 outline-offset-4 outline-brand" : ""}`}>
        {children(<button type="button" disabled={disabled} aria-describedby={help} className={imageButton} onClick={() => input.current?.click()}><AppIcon name="photo" className="size-4 shrink-0" />{action}</button>)}
        <input ref={input} type="file" accept={imageTypes.join(",")} className="hidden" aria-label={action} tabIndex={-1} onChange={event => { void pick(event.target.files?.[0]); event.target.value = ""; }} />
        <p id={help} className="mt-2 text-xs text-muted">{t("Elige o arrastra una imagen JPG, PNG o WebP de hasta {size}. Ideal: {width} × {height} px.", { size: megabytes(original), width, height })}</p>
        {error && <p role="alert" className="mt-1.5 text-sm text-danger-800">{error}</p>}
    </div>;
}

/** Identidad compartida del negocio. Cada bloque dice quién la ve. */
export default function IdentityTab({ business, draft, disabled, onChange }: { business: OwnedBusiness; draft: IdentityDraft; disabled: boolean; /** Solo lo que cambia: dos imágenes elegidas seguidas se suman. */ onChange: (change: Partial<IdentityDraft>) => void }) {
    const color = isCoverColor(draft.coverColor) ? draft.coverColor : "petroleo";
    const savedLogo = draft.logo === null ? null : logoUrl(business);
    const savedBanner = draft.banner === null ? null : imageUrl(business.id, "banner", business.bannerVersion);
    const bannerImage = draft.banner?.url ?? savedBanner;
    const style: BannerStyle = isBannerStyle(draft.bannerStyle) && (draft.bannerStyle !== "image" || bannerImage) ? draft.bannerStyle : "gradient";
    const logo = draft.logo?.url ?? savedLogo;
    const removeLogo = logo && <button type="button" disabled={disabled} aria-label={t("Eliminar logo")} title={t("Eliminar logo")} className={removeButton} onClick={() => onChange({ logo: business.logoVersion ? null : undefined })}><AppIcon name="remove" className="size-4" /></button>;
    const removeBanner = bannerImage && <button type="button" disabled={disabled} aria-label={t("Eliminar banner")} title={t("Eliminar banner")} className={removeButton} onClick={() => onChange({ banner: business.bannerVersion ? null : undefined, bannerStyle: null, bannerX: null, bannerY: null, bannerZoom: null })}><AppIcon name="remove" className="size-4" /></button>;
    return <div className="space-y-6">
        <Group title={t("Logo")} note={t("Lo ven tus clientes")}>
            <ImageDrop kind="logo" action={logo ? t("Cambiar logo") : t("Subir logo")} disabled={disabled} onFile={file => onChange({ logo: { file, url: URL.createObjectURL(file), position: centered } })}>
                {pick => draft.logo ? <>
                    <ImagePositioner src={draft.logo.url} ratio="1" width="w-32" label={t("tu logo")} position={draft.logo.position} onChange={position => onChange({ logo: { ...draft.logo!, position } })} />
                    <div className="flex gap-1.5">{pick}{removeLogo}</div></>
                    : <div className="flex items-center gap-4"><BusinessIdentity name={business.name} color={color} logo={logo} large />
                        <div className="flex flex-wrap gap-1.5">{pick}{removeLogo}</div></div>}
            </ImageDrop>
        </Group>
        <Group title={t("Color de marca")} value={coverColors[color].label} note={t("Lo ven tus clientes")}>
            <div role="radiogroup" aria-label={t("Color de marca")} className="flex flex-wrap gap-2 lg:gap-1">{(Object.keys(coverColors) as CoverColor[]).map(key => <label key={key} title={coverColors[key].label} className="relative cursor-pointer">
                <input type="radio" name="brand-color" checked={color === key} disabled={disabled} aria-label={coverColors[key].label} onChange={() => onChange({ coverColor: key })} className="peer sr-only" />
                <span aria-hidden="true" style={{ backgroundColor: coverColors[key].hex }} className={swatch}>✓</span></label>)}</div>
        </Group>
        <Group title={t("Banner")} note={t("Solo en tu Inicio")}>
            <ImageDrop kind="banner" action={bannerImage ? t("Cambiar banner") : t("Subir banner")} disabled={disabled} onFile={file => onChange({
                banner: { file, url: URL.createObjectURL(file), position: centered }, bannerStyle: "image", bannerX: centered.x, bannerY: centered.y, bannerZoom: centered.zoom })}>
                {pick => <>
                    {style === "image" && bannerImage ? <ImagePositioner src={bannerImage} ratio="4" label={t("tu banner")} position={bannerPosition(draft)} onChange={({ x, y, zoom }) => onChange({ bannerX: x, bannerY: y, bannerZoom: zoom })} />
                        : <div aria-hidden="true" className="relative aspect-4/1 rounded-control border border-line bg-surface"><BannerBackground fields={{ ...draft, coverColor: color, bannerStyle: style }} image={null} /></div>}
                    <div className="mt-2 flex gap-1.5">{pick}{removeBanner}</div></>}
            </ImageDrop>
            <div role="radiogroup" aria-label={t("Fondo del banner")} className="grid grid-cols-3 gap-x-2 gap-y-3 pt-1">{(Object.keys(bannerStyles) as BannerStyle[]).filter(key => key !== "image" || bannerImage).map(key => <label key={key} className="relative cursor-pointer">
                <input type="radio" name="banner-style" checked={style === key} disabled={disabled} onChange={() => onChange({ bannerStyle: key })} className="peer sr-only" />
                <span aria-hidden="true" className="relative block h-10 overflow-hidden rounded-control border border-line bg-surface peer-checked:outline-2 peer-checked:outline-offset-2 peer-checked:outline-brand peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">
                    <BannerBackground fields={{ ...draft, coverColor: color, bannerStyle: key }} image={bannerImage} /></span>
                <span className="mt-1.5 block text-center text-xs text-neutral-700 peer-checked:font-semibold peer-checked:text-ink">{bannerStyles[key]}</span></label>)}</div>
        </Group>
        <button type="button" disabled={disabled} className={`${textButton} -ml-2 text-xs`} onClick={() => onChange({
            coverColor: null, bannerStyle: null, bannerX: null, bannerY: null, bannerZoom: null,
            logo: business.logoVersion ? null : undefined, banner: business.bannerVersion ? null : undefined })}><AppIcon name="undo" className="size-3.5 shrink-0" />{t("Restaurar identidad original")}</button>
    </div>;
}
