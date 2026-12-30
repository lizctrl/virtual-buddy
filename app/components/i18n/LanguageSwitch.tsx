"use client";

import { currentLocale, t } from "@/app/lib/i18n";
import { chooseLanguage, languages } from "./language";

/** «ES | EN» para quien todavía no entra. Con sesión se cambia en Mi perfil.
 *  `compact`: en celular solo se ve el otro idioma, que es el que se puede elegir. */
export default function LanguageSwitch({ className = "", compact = false }: { className?: string; compact?: boolean }) {
    return <div role="group" aria-label={t("Idioma")} className={`inline-flex shrink-0 text-sm text-muted ${className}`}>
        {languages.map(({ locale, name }) => <button key={locale} type="button" lang={locale} aria-label={name} title={name} aria-pressed={currentLocale() === locale} onClick={() => void chooseLanguage(locale, false)}
            className={`${compact ? "max-sm:aria-pressed:hidden " : ""}min-h-11 min-w-10 cursor-pointer rounded-control px-2 font-medium uppercase hover:text-ink aria-pressed:font-bold aria-pressed:text-brand-strong aria-pressed:underline aria-pressed:underline-offset-4 focus-visible:outline-2 focus-visible:outline-brand-700`}>{locale}</button>)}
    </div>;
}
