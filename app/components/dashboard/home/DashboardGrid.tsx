"use client";

import { Ellipsis, GripVertical } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { packWidgets, widgetRules, widgetSizes, type WidgetId, type WidgetSetting, type WidgetSize } from "@/app/lib/dashboard-layout";
import { useReorder } from "./use-reorder";
import { t } from "@/app/lib/i18n";
import { widgetRegistry } from "./widgets";

export interface GridEditing { onMove: (id: string, target: string | number) => void; onSize: (id: WidgetId, size: WidgetSize) => void; onHide: (id: WidgetId) => void }

const menuItem = "flex min-h-11 w-full items-center rounded-control px-2.5 text-left text-sm text-ink hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:opacity-40 lg:pointer-fine:min-h-9";
const control = "relative grid h-7 w-8 place-items-center text-neutral-700 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand pointer-coarse:h-11 pointer-coarse:w-11";

function WidgetMenu({ widget, first, last, editing, open, setOpen }: { widget: WidgetSetting; first: boolean; last: boolean; editing: GridEditing; open: boolean; setOpen: (open: boolean) => void }) {
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const [fromLeft, setFromLeft] = useState(false);
    const { name } = widgetRegistry[widget.id];
    const sizes: WidgetSize[] = [...widgetRules[widget.id].sizes].sort((a, b) => widgetSizes[a].span - widgetSizes[b].span);
    useEffect(() => {
        if (!open) return;
        const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
        document.addEventListener("pointerdown", outside);
        return () => document.removeEventListener("pointerdown", outside);
    }, [open, setOpen]);
    const run = (action: () => void) => { action(); setOpen(false); trigger.current?.focus({ preventScroll: true }); };
    function toggle() {
        // En una tarjeta angosta junto al borde, el menú abre hacia el otro lado para no cortarse.
        const edge = document.getElementById("main-content")?.getBoundingClientRect().left ?? 0;
        setFromLeft((trigger.current?.getBoundingClientRect().right ?? 0) - 248 < edge);
        setOpen(!open);
    }
    return <div ref={root} className="relative" onKeyDown={event => { if (open && event.key === "Escape") { event.stopPropagation(); setOpen(false); trigger.current?.focus(); } }}>
        <button ref={trigger} type="button" aria-expanded={open} aria-label={t("Opciones de {name}", { name })} onClick={toggle} className={`${control} rounded-r-full`}><Ellipsis aria-hidden="true" className="size-4" /></button>
        {open && <div role="group" aria-label={t("Opciones de {name}", { name })} className={`absolute top-full z-30 mt-1.5 w-60 rounded-card border border-line bg-raised p-2 shadow-popover ${fromLeft ? "left-0" : "right-0"}`}>
            <p className="px-1 pb-1.5 text-xs font-medium text-muted">{t("Cambiar tamaño")}</p>
            <div className="flex gap-1">{sizes.map(size => <button key={size} type="button" aria-pressed={widget.size === size} onClick={() => run(() => editing.onSize(widget.id, size))}
                className="flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-control border border-transparent px-1 text-center text-xs leading-tight text-neutral-700 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-brand aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:font-semibold aria-pressed:text-brand-strong">
                <span aria-hidden="true" className="flex h-3.5 w-10 rounded-[3px] bg-neutral-200"><span className="rounded-[3px] bg-current" style={{ width: `${widgetSizes[size].span / 12 * 100}%` }} /></span>{widgetSizes[size].label}</button>)}</div>
            <div className="my-1.5 border-t border-line" />
            <button type="button" disabled={first} className={menuItem} onClick={() => run(() => editing.onMove(widget.id, -1))}>{t("Mover hacia arriba")}</button>
            <button type="button" disabled={last} className={menuItem} onClick={() => run(() => editing.onMove(widget.id, 1))}>{t("Mover hacia abajo")}</button>
            <button type="button" className={menuItem} onClick={() => editing.onHide(widget.id)}>{t("Ocultar tarjeta")}</button>
        </div>}
    </div>;
}

/**
 * Se adapta a su propio ancho, no al de la ventana. Al personalizar, cada tarjeta queda igual: los controles flotan sobre
 * su borde, como en los widgets del teléfono, y no cambian su medida.
 */
export default function DashboardGrid({ widgets, editing }: { widgets: WidgetSetting[]; /** Solo mientras se personaliza. */ editing?: GridEditing }) {
    const [menu, setMenu] = useState<WidgetId | null>(null);
    const shown = widgets.filter(widget => widget.visible);
    const placed = packWidgets(shown);
    // El vecino visible: saltar una tarjeta oculta no se notaría.
    const move = (id: string, target: string | number) => {
        const next = typeof target === "number" ? shown[shown.findIndex(widget => widget.id === id) + target]?.id : target;
        if (next) editing?.onMove(id, next);
    };
    const sort = useReorder("grid", move);
    if (!shown.length) return <p className="rounded-card border border-line bg-surface p-6 text-center text-sm text-muted">{t("No hay tarjetas a la vista. Usa «Personalizar dashboard» para agregar las que necesites.")}</p>;
    return <div className="grid min-w-0 grid-cols-1 gap-3 @xs:grid-cols-2 @md:gap-4 @xl:grid-cols-12 @4xl:gap-[var(--home-gap,1.25rem)]">
        {shown.map((widget, index) => {
            const { component: Content, name } = widgetRegistry[widget.id];
            const { span, mid, wide } = placed.get(widget.id)!;
            // El mismo árbol con el panel abierto o cerrado: abrirlo no vuelve a consultar nada.
            return <div key={widget.id} {...sort.item(widget.id)} style={{ "--span": span, "--mid": mid } as CSSProperties}
                className={`group/widget relative min-w-0 @xl:col-span-(--mid) @2xl:col-span-(--span) ${wide ? "@xs:col-span-2" : ""}`}>
                <div {...(editing ? sort.surface(widget.id) : {})} className={`h-full rounded-card transition-opacity ${editing ? "cursor-grab select-none active:cursor-grabbing" : ""} ${sort.dragging === widget.id ? "opacity-40" : ""}`}>
                    <div inert={!!editing} className="h-full"><Content /></div>
                </div>
                {editing && <>
                    <span aria-hidden="true" className={`pointer-events-none absolute inset-0 rounded-card ring-1 ring-brand/40 ${menu === widget.id ? "" : "opacity-0 transition-opacity duration-150 group-hover/widget:opacity-100"} ${sort.dragging ? "hidden" : ""}`} />
                    {sort.over === widget.id && <span aria-hidden="true" className={`pointer-events-none absolute inset-y-0 w-1 rounded-full bg-brand ${sort.after ? "-right-2.5" : "-left-2.5"}`} />}
                    <div className={`absolute -top-3.5 right-3 flex items-center rounded-full border border-line bg-surface shadow-card transition-opacity duration-150 focus-within:opacity-100 group-hover/widget:opacity-100 pointer-coarse:-top-5 pointer-coarse:opacity-100 ${menu === widget.id ? "z-30" : "z-10 opacity-0"}`}>
                        <button type="button" aria-label={t("Mover {name}. Usa las flechas del teclado", { name })} {...sort.handle(widget.id)} className={`${control} cursor-grab rounded-l-full active:cursor-grabbing`}><GripVertical aria-hidden="true" className="size-4" /></button>
                        <WidgetMenu widget={widget} first={!index} last={index === shown.length - 1} editing={{ ...editing, onMove: move }}
                            open={menu === widget.id} setOpen={open => setMenu(open ? widget.id : null)} />
                    </div>
                </>}
            </div>;
        })}
    </div>;
}
