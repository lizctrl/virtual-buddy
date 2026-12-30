"use client";

import { useState } from "react";
import PanelSection from "@/app/components/dashboard/PanelSection";
import AppIcon from "@/app/components/ui/AppIcon";
import { currentLocale, t, type Locale } from "@/app/lib/i18n";
import { chooseLanguage, languages } from "./language";

/** Es de la persona, no del negocio. Cambiarlo vuelve a abrir la página en el idioma elegido. */
export default function LanguageSettings({ className }: { className?: string }) {
    const [chosen, setChosen] = useState<Locale>(currentLocale);
    const [saving, setSaving] = useState(false);
    async function choose(locale: Locale) {
        setChosen(locale);
        setSaving(true);
        await chooseLanguage(locale, true);
        // Solo sigue aquí si no se pudo guardar.
        setChosen(currentLocale());
        setSaving(false);
    }
    return <PanelSection id="language-title" icon="language" tone="petrol" title={t("Idioma")} textId="language-text" text={t("Elige el idioma de Virtual Buddy. Lo que escribe cada negocio no se traduce.")} className={className}>
        <div role="radiogroup" aria-labelledby="language-title" aria-describedby="language-text" className="grid gap-3 sm:grid-cols-2">
            {languages.map(({ locale, name }) => <label key={locale} lang={locale}
                className="group/language flex min-h-12 min-w-0 cursor-pointer items-center gap-2 rounded-card border border-line bg-surface px-3.5 text-sm font-semibold text-ink transition-colors hover:border-neutral-300 has-checked:border-brand has-checked:ring-1 has-checked:ring-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand">
                <input type="radio" name="language" value={locale} checked={chosen === locale} disabled={saving} onChange={() => void choose(locale)} className="sr-only" />{name}
                <span aria-hidden="true" className="ml-auto grid size-5 shrink-0 place-items-center rounded-full border border-field text-transparent group-has-checked/language:border-brand group-has-checked/language:bg-brand group-has-checked/language:text-on-brand"><AppIcon name="success" className="size-3.5 stroke-[2.5]" /></span>
            </label>)}
        </div>
    </PanelSection>;
}
