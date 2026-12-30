"use client";

import { useId } from "react";
import { useDismiss } from "@/app/components/notifications/use-dismiss";
import AppIcon from "@/app/components/ui/AppIcon";
import { t } from "@/app/lib/i18n";
import { themeOptions, useTheme } from "./use-theme";

/** `onChoose` cierra el menú antes de guardar. */
function ThemeOptions({ labelledBy, onChoose }: { labelledBy: string; onChoose: () => void }) {
    const { preference, choose } = useTheme();
    return <div role="group" aria-labelledby={labelledBy}>
        {themeOptions.map(({ value, label, icon }) => <button key={value} type="button" aria-pressed={preference === value} onClick={() => { onChoose(); void choose(value); }}
            className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium text-ink hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-700">
            <AppIcon name={icon} className="size-4 shrink-0" />{label}
            {preference === value && <AppIcon name="success" className="ml-auto size-4 shrink-0 text-brand-strong" />}
        </button>)}
    </div>;
}

/** Botón del encabezado. El icono muestra lo elegido, no el tema que resulta. `onDark` para una barra siempre oscura. */
export default function ThemeSwitcher({ onDark = false }: { onDark?: boolean }) {
    const { preference } = useTheme();
    const { open, setOpen, root, trigger, onKeyDown } = useDismiss();
    const id = useId();
    const { icon, label } = themeOptions.find(option => option.value === preference)!;
    return <div ref={root} className="relative shrink-0" onKeyDown={onKeyDown}>
        <button ref={trigger} type="button" aria-expanded={open} aria-controls={id} aria-label={t("Cambiar apariencia. Ahora: {label}", { label })} title={t("Cambiar apariencia")} onClick={() => setOpen(!open)}
            className={`relative inline-flex size-10 items-center justify-center rounded-lg transition-colors after:absolute after:-inset-0.5 focus-visible:outline-2 ${onDark
                ? "text-(--app-sidebar-text) hover:bg-(--app-sidebar-hover)" : "text-neutral-700 hover:bg-neutral-100 focus-visible:outline-brand-700"}`}>
            <AppIcon name={icon} className="size-5" />
        </button>
        {open && <div id={id} className="absolute top-full right-0 z-50 mt-2 w-48 rounded-card border border-line bg-raised p-2 shadow-popover">
            <p id={`${id}-title`} className="px-3 pt-1 pb-1.5 text-xs font-semibold text-muted">{t("Apariencia")}</p>
            <ThemeOptions labelledBy={`${id}-title`} onChoose={() => { trigger.current?.focus(); setOpen(false); }} />
        </div>}
    </div>;
}
