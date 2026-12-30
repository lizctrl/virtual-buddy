"use client";

import { useSyncExternalStore } from "react";
import { showFailure, showToast } from "@/app/components/ui/alerts";
import type { AppIconName } from "@/app/components/ui/AppIcon";
import { apiPut } from "@/app/lib/api/client";
import { adoptAccountTheme, currentPreference, currentTheme, setThemePreference, subscribeTheme, type ResolvedTheme, type ThemePreference } from "@/app/lib/theme";

export const themeOptions: { value: ThemePreference; label: string; icon: AppIconName; text: string }[] = [
    { value: "light", label: "Claro", icon: "light", text: "Utiliza una apariencia clara y luminosa" },
    { value: "dark", label: "Oscuro", icon: "dark", text: "Utiliza una apariencia con fondos oscuros" },
    { value: "system", label: "Sistema", icon: "system", text: "Se adapta automáticamente al tema de tu dispositivo" }
];

let queue: Promise<unknown> = Promise.resolve();
let latest = 0, saving = 0;

/** Se ve al instante y se guarda después. Con varios cambios seguidos solo se envía y se anuncia el último. */
async function choose(theme: ThemePreference) {
    if (theme === currentPreference()) return;
    const turn = ++latest;
    setThemePreference(theme);
    saving++;
    try {
        for (;;) {
            const sent = queue.then(() => turn === latest ? apiPut("/api/v1/appearance", { theme }) : null);
            queue = sent.catch(() => {});
            const result = await sent;
            if (!result || turn !== latest) return;
            if (result.ok) return void showToast("Apariencia actualizada");
            if (!await showFailure("No pudimos guardar tu apariencia", result, true)) return;
        }
    } finally { saving--; }
}

/** Lo que dice el servidor, salvo que la persona acabe de elegir otra cosa. */
export function syncAccountTheme(theme: unknown) {
    if (!saving) adoptAccountTheme(theme);
}

/** Antes de hidratar se asume Claro; el color real ya lo puso `themeScript`. */
export function useTheme() {
    const preference = useSyncExternalStore<ThemePreference>(subscribeTheme, currentPreference, () => "light");
    const resolved = useSyncExternalStore<ResolvedTheme>(subscribeTheme, currentTheme, () => "light");
    return { preference, resolved, choose };
}
