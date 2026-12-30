import { t } from "@/app/lib/i18n";
/** Preferencias de Inicio de una persona en un negocio. Las comparten la pantalla y la API. */
export const widgetSizes = {
    small: { get label() { return t("Pequeña"); }, span: 3 },
    medium: { get label() { return t("Mediana"); }, span: 5 },
    large: { get label() { return t("Grande"); }, span: 7 },
    full: { get label() { return t("Ancho completo"); }, span: 12 }
} as const;
export type WidgetSize = keyof typeof widgetSizes;

/** Tamaños en que cada tarjeta se lee bien. El primero es el predeterminado. */
export const widgetRules = {
    today: { sizes: ["small", "medium"], visible: true },
    upcoming: { sizes: ["small", "medium"], visible: true },
    revenue: { sizes: ["small", "medium"], visible: true },
    clients: { sizes: ["small", "medium"], visible: true },
    pending: { sizes: ["small", "medium"], visible: false },
    free: { sizes: ["small", "medium"], visible: false },
    cancellations: { sizes: ["small", "medium"], visible: false },
    /** Una lista corta: a todo el ancho solo ocuparía espacio. */
    attention: { sizes: ["medium", "large"], visible: true },
    agenda: { sizes: ["large", "medium", "full"], visible: true },
    actions: { sizes: ["full", "medium", "large"], visible: true },
    occupancy: { sizes: ["large", "medium", "full"], visible: true },
    link: { sizes: ["medium", "large", "full"], visible: true },
    nextday: { sizes: ["medium", "large", "full"], visible: false }
} as const satisfies Record<string, { sizes: readonly WidgetSize[]; visible: boolean }>;
export type WidgetId = keyof typeof widgetRules;
export const widgetIds = Object.keys(widgetRules) as WidgetId[];

export const actionIds = ["appointment", "service", "availability", "block", "group", "share", "public"] as const;
export type ActionId = typeof actionIds[number];
export const layouts = ["standard", "compact", "focused"] as const;
export type DashboardLayout = typeof layouts[number];

/** Acentos con los que se lee bien el texto blanco. Un color propio se ajusta en dashboard-accent.ts. */
export const accents = {
    petroleo: { get label() { return t("Verde petróleo"); }, hex: "#087D83" },
    morado: { get label() { return t("Morado"); }, hex: "#6D4BB8" },
    azul: { get label() { return t("Azul"); }, hex: "#2563AE" },
    rosa: { get label() { return t("Rosa"); }, hex: "#B83268" },
    naranja: { get label() { return t("Naranja"); }, hex: "#B4500F" },
    verde: { get label() { return t("Verde"); }, hex: "#2F7A3E" }
} as const;
export type Accent = keyof typeof accents;
export const isHex = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
const isAccent = (value: unknown): value is Accent => typeof value === "string" && Object.hasOwn(accents, value);

export interface WidgetSetting { id: WidgetId; visible: boolean; size: WidgetSize }
export interface ActionSetting { id: ActionId; visible: boolean }
export interface DashboardSettings {
    layout: DashboardLayout;
    /** Clave de `accents` o un color «#rrggbb». */ accent: string;
    widgets: WidgetSetting[]; actions: ActionSetting[];
}

const metrics: WidgetId[] = ["today", "upcoming", "revenue", "clients", "pending", "free", "cancellations"];
const presetOrder: Record<DashboardLayout, WidgetId[]> = {
    standard: [...metrics, "agenda", "attention", "occupancy", "link", "actions", "nextday"],
    compact: [...metrics, "agenda", "attention", "occupancy", "link", "actions", "nextday"],
    focused: ["agenda", "attention", "actions", "nextday", ...metrics, "occupancy", "link"]
};
const defaultWidget = (id: WidgetId): WidgetSetting => ({ id, visible: widgetRules[id].visible, size: widgetRules[id].sizes[0] });

export function defaultDashboard(): DashboardSettings {
    return {
        layout: "standard", accent: "petroleo", widgets: presetOrder.standard.map(defaultWidget),
        actions: actionIds.map(id => ({ id, visible: id !== "block" && id !== "group" }))
    };
}

/** Una distribución ordena y mide las tarjetas; las ocultas siguen ocultas. */
export function applyLayout(settings: DashboardSettings, layout: DashboardLayout): DashboardSettings {
    const visible = new Map(settings.widgets.map(widget => [widget.id, widget.visible]));
    return { ...settings, layout, widgets: presetOrder[layout].map(id => ({ ...defaultWidget(id), visible: visible.get(id) ?? widgetRules[id].visible })) };
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

function list<T extends { id: string }>(value: unknown, defaults: T[], valid: (row: Record<string, unknown>) => T | null, strict: boolean) {
    if (!Array.isArray(value) || value.length > 50) return strict ? null : defaults;
    const rows: T[] = [];
    for (const item of value) {
        const row = isRecord(item) ? valid(item) : null;
        if (row && !rows.some(other => other.id === row.id)) rows.push(row);
        else if (strict) return null;
    }
    // Una tarjeta creada después de guardar aparece en el catálogo, sin cambiarle la pantalla a nadie.
    return [...rows, ...defaults.filter(item => !rows.some(row => row.id === item.id)).map(item => ({ ...item, visible: false }))];
}

/** `strict` rechaza cualquier valor desconocido (lo que envía la API); sin él, se descarta solo lo que ya no existe. */
export function readDashboard(value: unknown, strict = false): DashboardSettings | null {
    const base = defaultDashboard();
    if (!isRecord(value)) return strict ? null : base;
    const layout = layouts.find(item => item === value.layout);
    const accent = isAccent(value.accent) ? value.accent : isHex(value.accent) ? value.accent.toLowerCase() : null;
    const widgets = list<WidgetSetting>(value.widgets, base.widgets, row => {
        const id = widgetIds.find(item => item === row.id);
        if (!id || typeof row.visible !== "boolean") return null;
        const sizes: readonly WidgetSize[] = widgetRules[id].sizes;
        const size = sizes.find(item => item === row.size);
        return size || !strict ? { id, visible: row.visible, size: size ?? sizes[0] } : null;
    }, strict);
    const actions = list<ActionSetting>(value.actions, base.actions, row => {
        const id = actionIds.find(item => item === row.id);
        return id && typeof row.visible === "boolean" ? { id, visible: row.visible } : null;
    }, strict);
    if (strict && (!layout || !accent || !widgets || !actions)) return null;
    return { layout: layout ?? base.layout, accent: accent ?? base.accent, widgets: widgets ?? base.widgets, actions: actions ?? base.actions };
}

export function moveItem<T extends { id: string }>(items: T[], id: string, target: string | number): T[] {
    const from = items.findIndex(item => item.id === id);
    const to = typeof target === "number" ? from + target : items.findIndex(item => item.id === target);
    if (from < 0 || to < 0 || to >= items.length || from === to) return items;
    const next = items.filter(item => item.id !== id);
    next.splice(to, 0, items[from]);
    return next;
}

/** Reparte las 12 columnas para que ninguna fila quede con huecos. `mid`: el ancho cuando cuatro
 * cifras no caben juntas. `wide`: ocupa las dos columnas en pantallas angostas. */
export function packWidgets(widgets: { id: WidgetId; size: WidgetSize }[]) {
    const rows: typeof widgets[] = [];
    const isSmall = (index: number) => widgets[index]?.size === "small";
    for (let index = 0; index < widgets.length;) {
        let run = 0;
        while (isSmall(index + run)) run++;
        if (run > 4) {
            // Cinco pequeñas quedan 3 y 2, no 4 y una sola.
            const count = Math.ceil(run / 4);
            for (let row = 0; row < count; row++) {
                const size = Math.ceil((run - rows.slice(rows.length - row).reduce((sum, item) => sum + item.length, 0)) / (count - row));
                rows.push(widgets.slice(index, index + size));
                index += size;
            }
            continue;
        }
        const row: typeof widgets = [];
        let used = 0;
        while (index < widgets.length && used + widgetSizes[widgets[index].size].span <= 12) {
            used += widgetSizes[widgets[index].size].span;
            row.push(widgets[index++]);
        }
        rows.push(row);
    }
    // Una pequeña sola se vería enorme: se acomoda en la fila de al lado si ahí todavía se lee bien.
    const fits = (row?: typeof widgets) => !!row && row.reduce((sum, item) => sum + widgetSizes[item.size].span, 0) <= 12 && row.every(item => item.size !== "full") && row.length < 4;
    for (let index = 0; index < rows.length; index++) {
        const [only, ...others] = rows[index];
        if (others.length || only.size !== "small") continue;
        if (fits(rows[index - 1])) rows[index - 1].push(only);
        else if (fits(rows[index + 1])) rows[index + 1].unshift(only);
        else continue;
        rows.splice(index--, 1);
    }
    const placed = new Map<WidgetId, { span: number; mid: number; wide: boolean }>();
    for (const row of rows) {
        const total = row.reduce((sum, item) => sum + widgetSizes[item.size].span, 0);
        let left = 12;
        row.forEach((item, index) => {
            const span = index === row.length - 1 ? left : Math.round(widgetSizes[item.size].span * 12 / total);
            left -= span;
            placed.set(item.id, { span, mid: row.length === 4 ? 6 : span, wide: true });
        });
    }
    for (let index = 0; index < widgets.length; index++) {
        if (!isSmall(index) || !isSmall(index + 1)) continue;
        placed.get(widgets[index].id)!.wide = false;
        placed.get(widgets[++index].id)!.wide = false;
    }
    return placed;
}
