"use client";

import { ChevronRight, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import { useTheme } from "@/app/components/theme/use-theme";
import { accentStyle, accentTokens } from "@/app/lib/dashboard-accent";
import { accents, applyLayout, defaultDashboard, isHex, moveItem, widgetRules, type Accent, type DashboardLayout, type DashboardSettings, type WidgetId, type WidgetSetting } from "@/app/lib/dashboard-layout";
import type { OwnedBusiness } from "@/app/lib/owned-businesses";
import { panelPrimary, panelSecondary } from "../panel-styles";
import { Group, SortableList, swatch, textButton } from "./customizer-parts";
import type { IdentityDraft } from "./dashboard-draft";
import IdentityTab from "./IdentityTab";
import { t } from "@/app/lib/i18n";
import { quickActions, tones, widgetRegistry } from "./widgets";

export type CustomizerTab = "content" | "look" | "identity";
const tabs: { key: CustomizerTab; label: string; icon: AppIconName }[] = [
    { key: "content", get label() { return t("Contenido"); }, icon: "grid" }, { key: "look", get label() { return t("Apariencia"); }, icon: "palette" }, { key: "identity", get label() { return t("Identidad"); }, icon: "image" }
];
const layoutNames: Record<DashboardLayout, { label: string; text: string; rows: number[][] }> = {
    standard: { get label() { return t("Estándar"); }, get text() { return t("Cifras arriba, después tu día y tus atajos."); }, rows: [[1, 1, 1, 1], [7, 5], [7, 5]] },
    compact: { get label() { return t("Compacto"); }, get text() { return t("Menos espacio y más información a la vista."); }, rows: [[1, 1, 1, 1], [7, 5], [7, 5], [1]] },
    focused: { get label() { return t("Enfocado"); }, get text() { return t("Primero tu agenda y tus pendientes; las cifras después."); }, rows: [[7, 5], [7, 5], [1, 1, 1, 1]] }
};
const listItem = (id: WidgetId) => ({ name: widgetRegistry[id].short ?? widgetRegistry[id].name, icon: widgetRegistry[id].icon, tone: widgetRegistry[id].tone });

/** Tarjetas adicionales que no están en la lista: no se puede agregar una dos veces. */
function DashboardWidgetPicker({ ids, onAdd }: { ids: WidgetId[]; onAdd: (id: WidgetId) => void }) {
    const heading = useRef<HTMLHeadingElement>(null);
    useEffect(() => heading.current?.focus(), []);
    return <section aria-labelledby="widget-picker"><h4 ref={heading} id="widget-picker" tabIndex={-1} className="rounded-sm text-xs font-medium text-muted outline-none">{t("Tarjetas para agregar")}</h4>
        <ul className="mt-1.5 divide-y divide-line rounded-card border border-line">{ids.map(id => <li key={id} className="flex min-w-0 items-center gap-2.5 py-1 pr-1 pl-3">
            <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-lg ${tones[widgetRegistry[id].tone]}`}><AppIcon name={widgetRegistry[id].icon} className="size-4" /></span>
            <p className="min-w-0 flex-1 text-sm leading-snug text-ink">{listItem(id).name}<span className="block text-xs text-muted">{widgetRegistry[id].description}</span></p>
            <button type="button" aria-label={t("Agregar {name}", { name: listItem(id).name })} onClick={() => { onAdd(id); heading.current?.focus(); }}
                className="grid size-11 shrink-0 place-items-center rounded-control text-brand-strong hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand"><AppIcon name="plus" className="size-[1.125rem]" /></button>
        </li>)}</ul>
    </section>;
}

function LayoutPreview({ rows, dense }: { rows: number[][]; dense: boolean }) {
    const gap = dense ? "gap-0.5" : "gap-1";
    return <span aria-hidden="true" className={`flex h-15 flex-col p-2 ${gap}`}>
        <span className="h-2 rounded-[2px] bg-current opacity-60" />
        {rows.map((row, index) => <span key={index} className={`flex ${gap} ${row.length === 4 ? "h-1.5" : "flex-1"}`}>
            {row.map((size, cell) => <span key={cell} style={{ flexGrow: size }} className="basis-0 rounded-[2px] bg-current opacity-30" />)}</span>)}</span>;
}

export default function DashboardCustomizer({ business, settings, identity, tab, busy, dirty, onTab, onSettings, onIdentity, onCancel, onSave }: {
    business: OwnedBusiness; settings: DashboardSettings; identity: IdentityDraft; tab: CustomizerTab; busy: boolean; dirty: boolean;
    onTab: (tab: CustomizerTab) => void; onSettings: (settings: DashboardSettings, said?: string) => void; onIdentity: (change: Partial<IdentityDraft>) => void; onCancel: () => void; onSave: () => void;
}) {
    const [picking, setPicking] = useState(false);
    // Las tarjetas adicionales entran a la lista al agregarlas y no desaparecen de ella al apagarlas.
    const [listed, setListed] = useState<WidgetId[]>([]);
    const inList = (widget: WidgetSetting) => widget.visible || widgetRules[widget.id].visible || listed.includes(widget.id);
    const extra = settings.widgets.filter(widget => !inList(widget)).map(widget => widget.id);
    const heading = useRef<HTMLHeadingElement>(null);
    const id = useId();
    useEffect(() => heading.current?.focus(), []);
    const nameOf = (item: string) => widgetRegistry[item as WidgetId]?.name ?? quickActions[item as keyof typeof quickActions].label;
    const move = (field: "widgets" | "actions") => (item: string, target: string) => {
        const next = moveItem<{ id: string }>(settings[field], item, target);
        const rows = field === "widgets" ? (next as WidgetSetting[]).filter(inList) : next;
        onSettings({ ...settings, [field]: next }, t("{item}: posición {position} de {count}.", { item: nameOf(item), position: rows.findIndex(row => row.id === item) + 1, count: rows.length }));
    };
    const toggle = (field: "widgets" | "actions") => (item: string, visible: boolean) => {
        if (field === "widgets") setListed(previous => previous.includes(item as WidgetId) ? previous : [...previous, item as WidgetId]);
        onSettings({ ...settings, [field]: settings[field].map(row => row.id === item ? { ...row, visible } : row) }, visible ? t("{name}: visible.", { name: nameOf(item) }) : t("{name}: oculta.", { name: nameOf(item) }));
    };
    const shown = settings.widgets.filter(widget => widget.visible).length;
    const shortcuts = settings.actions.filter(action => action.visible).length;
    const custom = isHex(settings.accent);
    const original = JSON.stringify(settings) === JSON.stringify(defaultDashboard());
    const dark = useTheme().resolved === "dark";
    const adjusted = custom && accentTokens(settings.accent).brand !== settings.accent.toLowerCase();

    function keyboard(event: KeyboardEvent<HTMLElement>) {
        if (event.key === "Escape" && !busy) { event.stopPropagation(); onCancel(); }
    }
    function tabKeys(event: KeyboardEvent) {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const next = tabs[(tabs.findIndex(({ key }) => key === tab) + step + tabs.length) % tabs.length].key;
        onTab(next);
        document.getElementById(`${id}-${next}`)?.focus();
    }
    const panels: Record<CustomizerTab, ReactNode> = {
        content: <div className="space-y-6">
            <Group title={t("Tarjetas")} note={shown === 1 ? t("1 tarjeta visible") : t("{shown} tarjetas visibles", { shown })}>
                <SortableList group="widgets" label={t("Tarjetas")} disabled={busy} items={settings.widgets.filter(inList).map(widget => ({ ...widget, ...listItem(widget.id) }))} onMove={move("widgets")} onToggle={toggle("widgets")} />
                {extra.length > 0 && <button type="button" disabled={busy} aria-expanded={picking} className={`${textButton} -ml-2 text-brand-strong`} onClick={() => setPicking(value => !value)}><AppIcon name="plus" className="size-4 shrink-0" />{t("Agregar tarjeta")}</button>}
                {picking && extra.length > 0 && <DashboardWidgetPicker ids={extra} onAdd={item => toggle("widgets")(item, true)} />}
                <p className="text-xs text-muted">{t("También puedes arrastrar las tarjetas en tu dashboard. En sus tres puntos está el tamaño.")}</p>
            </Group>
            <details className="group/atajos border-t border-line pt-2"><summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-control text-base font-semibold text-ink focus-visible:outline-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">{t("Acciones rápidas")}<span className="ml-auto text-xs font-normal text-muted">{shortcuts === 1 ? t("1 atajo") : t("{shortcuts} atajos", { shortcuts })}</span><ChevronRight aria-hidden="true" className="size-4 text-muted transition-transform group-open/atajos:rotate-90" /></summary>
                <div className="pt-2"><SortableList group="actions" label={t("Acciones rápidas")} disabled={busy} items={settings.actions.map(action => ({ ...action, name: quickActions[action.id].label, icon: quickActions[action.id].icon, tone: "brand" }))} onMove={move("actions")} onToggle={toggle("actions")} /></div>
            </details>
        </div>,
        look: <div className="space-y-6">
            <Group title={t("Distribución")}>
                <div role="radiogroup" aria-label={t("Distribución")} className="grid grid-cols-3 gap-2">{(Object.keys(layoutNames) as DashboardLayout[]).map(key => <label key={key} className="relative cursor-pointer text-center">
                    <input type="radio" name="layout" checked={settings.layout === key} disabled={busy} onChange={() => onSettings(applyLayout(settings, key))} className="peer sr-only" />
                    <span className="block rounded-control border border-line bg-surface text-field transition-colors hover:border-neutral-300 peer-checked:border-brand peer-checked:bg-brand-soft peer-checked:text-brand peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand"><LayoutPreview rows={layoutNames[key].rows} dense={key === "compact"} /></span>
                    <span aria-hidden="true" className="absolute -top-1.5 -right-1.5 hidden size-4.5 place-items-center rounded-full bg-brand text-on-brand peer-checked:grid"><AppIcon name="success" className="size-3 stroke-[3]" /></span>
                    <span className="mt-1.5 block text-xs text-neutral-700 peer-checked:font-semibold peer-checked:text-brand-strong">{layoutNames[key].label}</span></label>)}</div>
                <p className="text-xs text-muted">{layoutNames[settings.layout].text}</p>
            </Group>
            <Group title={t("Color de acento")} value={custom ? t("Personalizado") : accents[settings.accent as Accent].label} note={t("Solo tú lo ves")}>
                <div role="radiogroup" aria-label={t("Color de acento")} className="flex flex-wrap gap-1.5">{(Object.keys(accents) as Accent[]).map(key => <label key={key} title={accents[key].label} className="relative cursor-pointer">
                    <input type="radio" name="accent" checked={settings.accent === key} disabled={busy} aria-label={accents[key].label} onChange={() => onSettings({ ...settings, accent: key })} className="peer sr-only" />
                    <span aria-hidden="true" style={{ backgroundColor: accents[key].hex }} className={swatch}>✓</span></label>)}
                    <label title={t("Color propio")} className="relative cursor-pointer">
                        <input type="radio" name="accent" checked={custom} disabled={busy} aria-label={t("Color propio")} onChange={() => onSettings({ ...settings, accent: accents[settings.accent as Accent].hex.toLowerCase() })} className="peer sr-only" />
                        <span aria-hidden="true" style={custom ? { backgroundColor: settings.accent } : { backgroundImage: "conic-gradient(#b83268, #b4500f, #2f7a3e, #087d83, #2563ae, #6d4bb8, #b83268)" }} className={swatch}>✓</span></label></div>
                {custom && <CustomColor value={settings.accent} disabled={busy} onChange={accent => onSettings({ ...settings, accent })} />}
                {adjusted && <p className="text-xs text-neutral-700">{t("Lo oscurecimos un poco para que los textos se lean bien.")}</p>}
            </Group>
        </div>,
        identity: <IdentityTab business={business} draft={identity} disabled={busy} onChange={onIdentity} />
    };
    // Va fuera del contenido para acompañar la página completa; `app-shell` conserva las medidas del panel.
    // Hasta 1279 px sube desde abajo y deja ver el dashboard; en computadora va al lado.
    return createPortal(<aside role="dialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-text`} aria-busy={busy} onKeyDown={keyboard} style={accentStyle(settings.accent, dark)}
        className="dashboard-drawer app-shell fixed inset-x-0 bottom-0 z-40 mx-auto flex md:max-xl:left-52 lg:max-xl:left-60 h-[max(62dvh,22rem)] max-h-dvh max-w-2xl flex-col rounded-t-2xl border border-line bg-raised shadow-popover motion-safe:animate-[sheet-in_.18s_ease-out] xl:inset-y-0 xl:right-0 xl:left-auto xl:mx-0 xl:h-auto xl:w-[23rem] xl:rounded-none xl:border-y-0 xl:border-r-0 xl:motion-safe:animate-[drawer-in_.18s_ease-out]">
        <header className="shrink-0 px-5 pt-3 pb-3 xl:pt-5">
            <div className="flex items-start justify-between gap-3"><h2 ref={heading} id={`${id}-title`} tabIndex={-1} className="rounded-sm text-lg font-semibold text-ink outline-none">{t("Personaliza tu dashboard")}</h2>
                <button type="button" aria-label={t("Cerrar sin guardar")} disabled={busy} onClick={onCancel} className="-mt-2 -mr-3 grid size-11 shrink-0 place-items-center rounded-control text-muted hover:bg-neutral-100 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"><X aria-hidden="true" className="size-[1.125rem]" /></button></div>
            <p id={`${id}-text`} className="text-sm text-muted max-xl:sr-only">{t("Elige qué quieres ver y cómo quieres verlo.")}</p>
            <div role="tablist" aria-label={t("Qué personalizar")} onKeyDown={tabKeys} className="mt-1 flex rounded-control bg-neutral-100 p-0.5 xl:mt-3">{tabs.map(({ key, label, icon }) => <button key={key} id={`${id}-${key}`} type="button" role="tab" aria-selected={tab === key} aria-controls={`${id}-panel`} tabIndex={tab === key ? 0 : -1} onClick={() => onTab(key)}
                className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-1 text-[0.8125rem] font-medium text-neutral-700 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-brand aria-selected:bg-surface aria-selected:font-semibold aria-selected:text-brand-strong aria-selected:shadow-card lg:pointer-fine:min-h-8"><AppIcon name={icon} className="size-4 shrink-0 max-[22rem]:hidden" />{label}</button>)}</div>
        </header>
        <div key={tab} id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${tab}`} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-2 pb-5">{panels[tab]}</div>
        <footer className="shrink-0 space-y-2 border-t border-line px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {tab !== "identity" && <button type="button" disabled={busy || original} className={`${textButton} -ml-1 text-xs`} onClick={() => onSettings(defaultDashboard(), t("Diseño original recuperado. Falta guardar."))}><AppIcon name="undo" className="size-3.5 shrink-0" />{t("Restablecer diseño")}</button>}
            <div className={`flex gap-2 ${tab === "identity" ? "pt-2" : ""}`}><button type="button" disabled={busy} className={`${panelSecondary} flex-1`} onClick={onCancel}>{t("Cancelar")}</button>
                <button type="button" disabled={busy || !dirty} className={`${panelPrimary} flex-[1.6]`} onClick={onSave}>{busy ? t("Guardando…") : t("Guardar cambios")}</button></div>
        </footer>
    </aside>, document.body);
}

/** Selector y código HEX. El código se aplica solo cuando está completo. */
function CustomColor({ value, disabled, onChange }: { value: string; disabled: boolean; onChange: (value: string) => void }) {
    const [text, setText] = useState(value);
    const id = useId();
    const change = (next: string) => {
        setText(next);
        const hex = next.startsWith("#") ? next : `#${next}`;
        if (isHex(hex)) onChange(hex.toLowerCase());
    };
    const invalid = !isHex(text.startsWith("#") ? text : `#${text}`);
    return <div><label htmlFor={id} className="sr-only">{t("Código del color propio")}</label>
        <div className="flex items-center gap-2">
            <input type="color" aria-label={t("Elegir color propio")} disabled={disabled} value={isHex(value) ? value : "#087d83"} onChange={event => change(event.target.value)} className="h-11 w-14 shrink-0 cursor-pointer rounded-control border border-line bg-surface p-1 lg:pointer-fine:h-10" />
            <input id={id} type="text" disabled={disabled} value={text} maxLength={7} spellCheck={false} autoComplete="off" aria-invalid={invalid} aria-describedby={invalid ? `${id}-help` : undefined} onChange={event => change(event.target.value.trim())}
                className="min-h-11 w-32 min-w-0 border border-field bg-surface px-3 text-sm text-ink uppercase tabular-nums focus-visible:outline-2 focus-visible:outline-brand lg:pointer-fine:min-h-10" /></div>
        {invalid && <p id={`${id}-help`} className="mt-1 text-xs text-muted">{t("Escribe seis letras o números, por ejemplo #2563AE.")}</p>}</div>;
}
