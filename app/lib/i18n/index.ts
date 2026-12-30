import * as React from "react";

/**
 * Idiomas. El español es el texto original y vive en el código: `t("Guardar cambios")`. El inglés está en `en.ts`, con el
 * español como clave; lo que falte ahí se ve en español. Los datos van con nombre: `t("Hola, {name}", { name })`.
 *
 * Si una misma palabra se traduce de dos formas, lo que va tras `||` las distingue y no se muestra: `t("Mañana||turno")`.
 *
 * `t` sirve en componentes, en eventos y en funciones que se llaman desde ellos, pero no al cargar un módulo, cuando el idioma
 * todavía no se conoce: en una constante se usa un getter. En un componente de servidor va antes `await loadLocale()`.
 */
export const locales = ["es", "en"] as const;
export type Locale = typeof locales[number];
export type Messages = Record<string, string>;
export const isLocale = (value: unknown): value is Locale => locales.some(locale => locale === value);
export const localeCookie = "vb-locale";

interface Language { locale: Locale; messages: Messages }
const spanish: Language = { locale: "es", messages: {} };

/** En el servidor el idioma es de cada solicitud: nunca puede quedar en el módulo, que comparten todas las personas. */
export const LocaleContext = React.createContext?.(spanish);
export const requestLanguage = React.cache?.((): { current: Language } => ({ current: spanish }));
let current: Language | null = null;
/** Solo en el navegador (y en las pruebas), donde hay una sola persona. */
export const setLanguage = (language: Language) => { current = language; };

let forced: Language | null = null;
/**
 * Para lo que lee otra persona, como un correo: usa su idioma y no el de quien hizo la solicitud. `write` no puede ser
 * asíncrona; así nada más corre mientras tanto y el idioma nunca pasa a otra solicitud.
 */
export function withLanguage<T extends string | object>(language: Language, write: () => T extends Promise<unknown> ? never : T): T {
    const previous = forced;
    forced = language;
    try { return write(); } finally { forced = previous; }
}

function language(): Language {
    if (forced) return forced;
    if (current) return current;
    if (typeof window !== "undefined" || process.env.NODE_ENV === "test") return spanish;
    // `t` se llama mientras se dibuja: aquí `use` solo lee el contexto.
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return LocaleContext ? React.use(LocaleContext) : requestLanguage().current;
}

export const currentLocale = () => language().locale;

type Values = Record<string, string | number | null | undefined>;
export function t(text: string, values?: Values) {
    const message = language().messages[text] ?? text.split("||")[0];
    return values ? message.replace(/\{(\w+)\}/g, (match, name: string) => Object.hasOwn(values, name) ? String(values[name] ?? "") : match) : message;
}

/** Marca un texto de una constante que se traduce al mostrarlo, con `t(texto)`. */
export const msg = <T extends string>(text: T): T => text;

/** Fechas y números se escriben como en el idioma elegido. La hora es siempre la de Costa Rica o la que indique `options`. */
export const formatLocale = () => currentLocale() === "en" ? "en-US" : "es-CR";

const formats = new Map<string, Intl.DateTimeFormat>();
/** Como `Intl.DateTimeFormat`, pero elige el idioma al usarlo: se puede guardar en una constante. */
export function dateFormat(options: Intl.DateTimeFormatOptions) {
    const key = JSON.stringify(options);
    const format = () => {
        const locale = formatLocale(), id = locale + key;
        let found = formats.get(id);
        if (!found) formats.set(id, found = new Intl.DateTimeFormat(locale, options));
        return found;
    };
    return {
        format: (date?: Date | number) => format().format(date),
        formatToParts: (date?: Date | number) => format().formatToParts(date),
        formatRange: (start: Date | number, end: Date | number) => format().formatRange(start, end)
    };
}

/** «a. m.» o «AM», para las horas que no pasan por `dateFormat`. */
export const dayPeriod = (hour: number) => currentLocale() === "en" ? hour % 24 < 12 ? "AM" : "PM" : hour % 24 < 12 ? "a. m." : "p. m.";
