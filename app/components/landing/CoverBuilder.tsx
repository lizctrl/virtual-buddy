"use client";
import { useState, type ReactNode } from "react";
import BusinessCover, { CoverArtIcon } from "@/app/components/directory/BusinessCover";
import Input from "@/app/components/ui/Input";
import { coverArts, coverColors, type CoverArt, type CoverColor } from "@/app/lib/business-cover";
import BigTitle from "./BigTitle";
import { t } from "@/app/lib/i18n";
import styles from "./landing.module.css";

const ring = "cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand-700";

/** Las mismas portadas de Mi negocio, para probarlas sin cuenta. Lo escrito no sale de esta pantalla. */
export default function CoverBuilder({ children }: { children: ReactNode }) {
    const [name, setName] = useState("");
    const [color, setColor] = useState<CoverColor>("petroleo");
    const [art, setArt] = useState<CoverArt>("spa");
    /** Lo que había antes: el color nuevo se extiende por encima. */
    const [previous, setPrevious] = useState<{ coverColor: CoverColor; coverArt: CoverArt } | null>(null);
    function pick(nextColor: CoverColor, nextArt: CoverArt) {
        if (nextColor === color && nextArt === art) return;
        setPrevious({ coverColor: color, coverArt: art });
        setColor(nextColor);
        setArt(nextArt);
    }
    const shown = name.trim() || t("Tu negocio");
    // El fondo de la sección también toma el color elegido, muy claro para que el texto se lea.
    return <div className={`${styles.edge} py-14 transition-colors duration-500 sm:py-20`} style={{ backgroundColor: `color-mix(in srgb, ${coverColors[color].hex} 14%, var(--app-surface))` }}>
        <div className="mb-10"><BigTitle id="style-title">{t("Tu marca, desde el primer clic")}</BigTitle><p className="mt-4 text-lg text-neutral-800">{t("Escribe el nombre de tu negocio y mira cómo queda.")}</p></div>
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="min-w-0 space-y-6">
            <Input label={t("¿Cómo se llama tu negocio?")} value={name} maxLength={40} autoComplete="off" placeholder={t("Escribe el nombre")} onChange={event => setName(event.target.value)} />
            <fieldset>
                <legend className="text-sm font-semibold">{t("Elige tu color")}</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                    {(Object.keys(coverColors) as CoverColor[]).map(key => <button key={key} type="button" aria-label={coverColors[key].label} aria-pressed={color === key} onClick={() => pick(key, art)} style={{ backgroundColor: coverColors[key].hex }}
                        className={`flex size-11 items-center justify-center rounded-full text-white transition-transform hover:scale-110 aria-pressed:ring-3 aria-pressed:ring-brand-950 aria-pressed:ring-offset-2 aria-pressed:ring-offset-surface ${ring}`}>{color === key && <CheckMark />}</button>)}
                </div>
            </fieldset>
            <fieldset>
                <legend className="text-sm font-semibold">{t("Elige tu dibujo")}</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                    {(Object.keys(coverArts) as CoverArt[]).map(key => <button key={key} type="button" aria-label={coverArts[key]} title={coverArts[key]} aria-pressed={art === key} onClick={() => pick(color, key)}
                        className={`flex size-11 items-center justify-center rounded-xl border border-line bg-surface text-neutral-800 hover:bg-brand-50 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand ${ring}`}><CoverArtIcon art={key} className="size-5" /></button>)}
                </div>
            </fieldset>
        </div>
        <div className="min-w-0">
            <div className="grid *:min-w-0 *:[grid-area:1/1]">
                {previous && <div aria-hidden="true"><Cover name={shown} cover={previous} /></div>}
                <div key={`${color}-${art}`} className={previous ? styles.wash : ""}><Cover name={shown} cover={{ coverColor: color, coverArt: art }} /></div>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
                {children}
                <p className="text-sm text-neutral-800">{t("Es una prueba: aquí no se guarda nada.")}</p>
            </div>
        </div>
        </div>
    </div>;
}

function Cover({ name, cover }: { name: string; cover: { coverColor: CoverColor; coverArt: CoverArt } }) {
    return <BusinessCover name={name} cover={cover} title={<p className="text-xl font-bold break-words text-ink">{name}</p>}><p className="mt-1 text-sm text-muted">{t("Así te verían tus clientes.")}</p></BusinessCover>;
}

function CheckMark() { return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="3"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>; }
