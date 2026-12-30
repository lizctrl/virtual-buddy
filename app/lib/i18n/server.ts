import { cookies, headers } from "next/headers";
import { isLocale, localeCookie, requestLanguage, type Locale } from ".";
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
    const locale = await preferredLocale();
    return requestLanguage().current = { locale, messages: locale === "en" ? en : {} };
}
