import { cookies, headers } from "next/headers";
import { isLocale, localeCookie, requestLanguage, withLanguage, type Locale } from ".";
import { en } from "./en";

/** El idioma elegido o, la primera vez, el del navegador: inglés si es el que prefiere, español en otro caso. */
export async function preferredLocale(): Promise<Locale> {
    const chosen = (await cookies()).get(localeCookie)?.value;
    if (isLocale(chosen)) return chosen;
    const accepted = ((await headers()).get("accept-language") ?? "").split(",").map(item => {
        const [tag, quality] = item.trim().split(";q=");
        return { locale: tag.slice(0, 2).toLowerCase(), quality: quality === undefined ? 1 : Number(quality) || 0 };
    }).sort((a, b) => b.quality - a.quality);
    return accepted.find(item => isLocale(item.locale))?.locale === "en" ? "en" : "es";
}

/** Al empezar cada página, layout o `generateMetadata` de servidor que muestre textos. */
export async function loadLocale() {
    return requestLanguage().current = languageOf(await preferredLocale());
}

const languageOf = (locale: Locale) => ({ locale, messages: locale === "en" ? en : {} });
/** Escribe algo en el idioma de quien lo va a leer, no en el de esta solicitud. */
export const inLocale = <T extends string | object>(locale: Locale, write: () => T extends Promise<unknown> ? never : T) => withLanguage(languageOf(locale), write);
