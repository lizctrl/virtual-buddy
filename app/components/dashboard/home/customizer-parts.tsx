import { GripVertical } from "lucide-react";
import { useId, type ReactNode } from "react";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import Switch from "@/app/components/ui/Switch";
import { useReorder } from "./use-reorder";
import { t } from "@/app/lib/i18n";
import { tones, type Tone } from "./widgets";

export const swatch = "flex size-11 items-center justify-center rounded-full border-3 border-surface text-sm font-bold text-transparent ring-1 ring-line peer-checked:text-white peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand lg:pointer-fine:size-9";
export const textButton = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control px-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-40 lg:pointer-fine:min-h-9";

export function Group({ title, note, value, children }: { title: string; /** Quién lo ve, o cuántas hay. */ note?: string; value?: string; children: ReactNode }) {
    const id = useId();
    return <section aria-labelledby={id} className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2"><h3 id={id} className="text-base font-semibold text-ink">{title}{value && <span className="text-sm font-normal text-muted"> · {value}</span>}</h3>
            {note && <span className="text-xs text-muted">{note}</span>}</div>
        {children}
    </section>;
}

/** Lista con agarre, icono e interruptor. El agarre también responde a las flechas del teclado. */
export function SortableList({ group, label, items, disabled, onMove, onToggle }: {
    group: string; label: string; items: { id: string; name: string; icon: AppIconName; tone: Tone; visible: boolean }[]; disabled: boolean;
    onMove: (id: string, target: string) => void; onToggle: (id: string, visible: boolean) => void;
}) {
    const sort = useReorder(group, (id, target) => {
        const next = typeof target === "number" ? items[items.findIndex(item => item.id === id) + target]?.id : target;
        if (next) onMove(id, next);
    });
    return <ul aria-label={label} className="divide-y divide-line rounded-card border border-line">{items.map(item => <li key={item.id} {...sort.item(item.id)}
        className={`relative flex min-w-0 items-center first:rounded-t-card last:rounded-b-card ${sort.dragging === item.id ? "opacity-40" : ""}`}>
        {sort.over === item.id && <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 z-10 h-0.5 rounded-full bg-brand ${sort.after ? "-bottom-0.5" : "-top-0.5"}`} />}
        <button type="button" disabled={disabled} aria-label={t("Mover {name}. Usa las flechas arriba y abajo", { name: item.name })} {...sort.handle(item.id)}
            className="grid h-11 w-9 shrink-0 cursor-grab place-items-center rounded-control text-muted hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand active:cursor-grabbing lg:pointer-fine:h-10"><GripVertical aria-hidden="true" className="size-4" /></button>
        <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-lg ${tones[item.tone]} ${item.visible ? "" : "opacity-50"}`}><AppIcon name={item.icon} className="size-4" /></span>
        <span className={`min-w-0 flex-1 pl-2.5 text-sm ${item.visible ? "text-ink" : "text-muted"}`}>{item.name}</span>
        <Switch label={t("Mostrar {name}", { name: item.name })} checked={item.visible} disabled={disabled} onChange={visible => onToggle(item.id, visible)} />
    </li>)}</ul>;
}
