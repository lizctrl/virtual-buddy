"use client";

import PanelSection from "@/app/components/dashboard/PanelSection";
import AppIcon from "@/app/components/ui/AppIcon";
import type { ResolvedTheme } from "@/app/lib/theme";
import { t } from "@/app/lib/i18n";
import { themeOptions, useTheme } from "./use-theme";

/** Una pantalla en miniatura. `data-theme` le da los colores reales de ese tema, sin repetirlos aquí. */
function ThemePreview({ theme, className = "" }: { theme: ResolvedTheme; className?: string }) {
    return <span aria-hidden="true" data-theme={theme} className={`absolute inset-0 flex bg-canvas ${className}`}>
        <span className="flex w-1/4 flex-col gap-1.5 bg-(--app-sidebar) p-2">
            <span className="size-2.5 rounded-sm bg-(--app-sidebar-edge)" />
            {[0, 1, 2].map(row => <span key={row} className={`h-1 rounded-full ${row ? "bg-(--app-sidebar-field)" : "bg-(--app-sidebar-edge)"}`} />)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-2 p-2.5">
            <span className="h-1.5 w-1/2 rounded-full bg-ink" />
            <span className="flex flex-1 flex-col justify-center gap-1.5 rounded-md border border-line bg-surface px-2">
                <span className="h-1 w-3/4 rounded-full bg-muted" /><span className="h-1 w-1/2 rounded-full bg-neutral-300" />
            </span>
            <span className="h-2.5 w-2/5 self-end rounded-sm bg-brand" />
        </span>
    </span>;
}

/** Es de la persona: no cambia con el negocio activo. */
export default function AppearanceSettings({ className }: { className?: string }) {
    const { preference, resolved, choose } = useTheme();
    return <PanelSection id="appearance-title" icon="appearance" tone="petrol" title={t("Apariencia")} textId="appearance-text" text={t("Personaliza cómo se ve Virtual Buddy en tus dispositivos.")} className={className}>
        <div role="radiogroup" aria-labelledby="appearance-title" aria-describedby="appearance-text" className="grid gap-3 sm:grid-cols-3 sm:gap-4">
            {themeOptions.map(({ value, label, icon, text }) => <label key={value}
                className="group/theme relative flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-card border border-line bg-surface transition-colors hover:border-neutral-300 has-checked:border-brand has-checked:ring-1 has-checked:ring-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand">
                <input type="radio" name="theme" value={value} checked={preference === value} onChange={() => void choose(value)} aria-describedby={`theme-${value}`} className="peer sr-only" />
                <span className="relative block h-28 overflow-hidden border-b border-line">
                    <ThemePreview theme={value === "dark" ? "dark" : "light"} />
                    {value === "system" && <ThemePreview theme="dark" className="[clip-path:inset(0_0_0_50%)]" />}
                </span>
                <span className="flex items-center gap-2 px-3.5 pt-3 text-sm font-semibold text-ink"><AppIcon name={icon} className="size-4 shrink-0" />{label}
                    <span aria-hidden="true" className="ml-auto grid size-5 shrink-0 place-items-center rounded-full border border-field text-transparent group-has-checked/theme:border-brand group-has-checked/theme:bg-brand group-has-checked/theme:text-on-brand"><AppIcon name="success" className="size-3.5 stroke-[2.5]" /></span></span>
                <span id={`theme-${value}`} className="px-3.5 pt-1 pb-3.5 text-xs leading-snug text-muted">{text}</span>
            </label>)}
        </div>
        <p role="status" className="mt-3 min-h-5 text-sm text-muted">{preference === "system" && (resolved === "dark" ? t("Actualmente estás utilizando el modo oscuro.") : t("Actualmente estás utilizando el modo claro."))}</p>
    </PanelSection>;
}
