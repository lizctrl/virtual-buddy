import { showFailure } from "@/app/components/ui/alerts";
import { apiPut } from "@/app/lib/api/client";
import { currentLocale, isLocale, localeCookie, t, type Locale } from "@/app/lib/i18n";

/** Cada idioma se escribe en su propio idioma, para que lo reconozca quien no entiende el actual. */
export const languages: { locale: Locale; name: string }[] = [{ locale: "es", name: "Español" }, { locale: "en", name: "English" }];

/** El servidor escribe la página en el idioma de esta cookie. No guarda de quién es la cuenta. */
function applyLanguage(locale: Locale) {
    document.cookie = `${localeCookie}=${locale}; path=/; max-age=31536000; samesite=lax`;
    window.location.reload();
}

/** Con sesión se guarda en la cuenta; si no se puede, nada cambia. */
export async function chooseLanguage(locale: Locale, signedIn: boolean) {
    if (locale === currentLocale()) return;
    while (signedIn) {
        const result = await apiPut("/api/v1/language", { locale });
        if (result.ok) break;
        if (!await showFailure(t("No pudimos cambiar el idioma"), result, true)) return;
    }
    applyLanguage(locale);
}

/** Al entrar manda el idioma de la cuenta. Si nunca eligió, se queda el que se está viendo. */
export function syncAccountLanguage(locale: unknown) {
    // Sin cookies la página volvería en el mismo idioma y se recargaría sin parar.
    if (isLocale(locale) && locale !== currentLocale() && navigator.cookieEnabled) applyLanguage(locale);
}
