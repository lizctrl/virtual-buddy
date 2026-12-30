/**
 * Apariencia: la única fuente de estado. `preference` es lo que la persona eligió y `resolved` lo que se ve, que va en
 * `data-theme` de <html>. La elección es de la cuenta; este navegador guarda la última que se vio, sin decir de quién es,
 * para pintar bien desde el principio y para las pantallas de acceso. Sin ninguna, Claro.
 */
export const themePreferences = ["light", "dark", "system"] as const;
export type ThemePreference = typeof themePreferences[number];
export type ResolvedTheme = "light" | "dark";
export const isThemePreference = (value: unknown): value is ThemePreference => themePreferences.includes(value as ThemePreference);

const storageKey = "virtual-buddy:theme";
const darkQuery = "(prefers-color-scheme: dark)";

/** Corre antes del primer pintado, sin esperar a React. La misma regla que `currentTheme()`. */
export const themeScript = `(function(){var t;try{t=localStorage.getItem("${storageKey}")}catch(e){}document.documentElement.dataset.theme=t==="dark"||t==="system"&&window.matchMedia&&matchMedia("${darkQuery}").matches?"dark":"light"})()`;

/** En memoria también: sin acceso a localStorage la elección dura lo que dure la página. */
let stored: ThemePreference | null = null;
const listeners = new Set<() => void>();

const systemDark = () => typeof window.matchMedia === "function" && window.matchMedia(darkQuery).matches;

export function currentPreference(): ThemePreference {
    if (stored) return stored;
    let saved: unknown;
    try { saved = window.localStorage.getItem(storageKey); } catch { /* sin almacenamiento */ }
    return stored = isThemePreference(saved) ? saved : "light";
}
export function currentTheme(): ResolvedTheme {
    const preference = currentPreference();
    return preference === "system" ? systemDark() ? "dark" : "light" : preference;
}
export function applyTheme() {
    document.documentElement.dataset.theme = currentTheme();
    listeners.forEach(listener => listener());
}

const fromAnotherTab = (event: StorageEvent) => {
    if (event.key !== null && event.key !== storageKey) return;
    stored = null;
    applyTheme();
};
export function subscribeTheme(listener: () => void) {
    if (!listeners.size) {
        window.matchMedia?.(darkQuery).addEventListener("change", applyTheme);
        window.addEventListener("storage", fromAnotherTab);
    }
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
        if (listeners.size) return;
        window.matchMedia?.(darkQuery).removeEventListener("change", applyTheme);
        window.removeEventListener("storage", fromAnotherTab);
    };
}

/** Se ve al instante y queda como la última de este navegador, también después de cerrar sesión. */
export function setThemePreference(theme: ThemePreference) {
    stored = theme;
    try { window.localStorage.setItem(storageKey, theme); } catch { /* queda en memoria */ }
    applyTheme();
}
/** La de la cuenta que entró. Si nunca eligió, Claro: no hereda la de quien usó antes el navegador. */
export const adoptAccountTheme = (theme: unknown) => setThemePreference(isThemePreference(theme) ? theme : "light");
