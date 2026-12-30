"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { createContext, useContext, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { SidebarSlotsContext } from "./SidebarSlots";

/* Estructura de todas las páginas: PageLayout › PageHeader, PageToolbar, contenido y PageFooter.
   Cada pieza es opcional y no ocupa espacio cuando no se usa. */

const ActionsContext = createContext<{ slot: HTMLDivElement | null; setSlot: (element: HTMLDivElement | null) => void } | null>(null);

/** Ancho y separación comunes. El margen lateral lo pone el shell. */
export default function PageLayout({ children, className = "" }: { children: ReactNode; className?: string }) {
    const [slot, setSlot] = useState<HTMLDivElement | null>(null);
    return <ActionsContext.Provider value={{ slot, setSlot }}>
        <div lang="es" className={`mx-auto w-full min-w-0 max-w-[120rem] space-y-6 ${className}`}>{children}</div>
    </ActionsContext.Provider>;
}

/** Título y descripción a la izquierda; acciones a la derecha, con la principal al final. */
export function PageHeader({ id, title, description, status, primaryAction, secondaryActions, className = "", children }: {
    id?: string; title: ReactNode; description?: ReactNode; status?: ReactNode; primaryAction?: ReactNode; secondaryActions?: ReactNode; className?: string; children?: ReactNode;
}) {
    const setSlot = useContext(ActionsContext)?.setSlot;
    return <header className={`flex min-w-0 flex-wrap items-start justify-between gap-x-6 gap-y-3 ${className}`}>
        <div className="min-w-0 max-w-full flex-1 basis-72">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h1 id={id} tabIndex={-1} className="page-title rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700">{title}</h1>
                {status}
            </div>
            {children}
            {description && <p className="mt-1.5 max-w-2xl text-sm break-words text-muted">{description}</p>}
        </div>
        <div className="page-actions flex max-w-full flex-wrap items-center gap-2 empty:hidden max-sm:w-full">
            {secondaryActions}{primaryAction}
            {/* Aquí llegan las acciones que necesitan el estado de su módulo. */}
            {setSlot && <div data-slot ref={setSlot} className="contents" />}
        </div>
    </header>;
}

/** Acciones de un módulo dentro del encabezado de su página. Fuera de PageLayout quedan en su lugar. */
export function PageActions({ children }: { children: ReactNode }) {
    const actions = useContext(ActionsContext);
    if (!actions) return <div className="flex flex-wrap justify-end gap-2">{children}</div>;
    return actions.slot && createPortal(children, actions.slot);
}

/** Navegación, vistas y filtros. Nunca acciones de crear. `attached`: pegada al panel que controla. */
export function PageToolbar({ label, start, center, end, attached = false, wide = false, className = "" }: {
    label: string; start?: ReactNode; center?: ReactNode; end?: ReactNode; attached?: boolean; /** El inicio es largo: hasta 1280 px el centro baja a otra fila. */ wide?: boolean; className?: string;
}) {
    if (!start && !center && !end) return null;
    // El centro queda en medio de toda la barra mientras los lados quepan; si no, cede espacio sin encimarse.
    const centered = center && !attached;
    return <div role="group" aria-label={label} className={`page-toolbar flex min-w-0 flex-wrap items-center justify-between gap-2 bg-surface ${attached ? "border-b border-line" : "min-h-14 rounded-card border border-line p-2 sm:px-3"} ${!centered ? "" : wide ? "xl:grid xl:grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)]" : "lg:grid lg:grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)]"} ${className}`}>
        {(start || centered) && <div className="flex min-w-0 flex-wrap items-center gap-2 max-sm:flex-1">{start}</div>}
        {center && <div className={`flex min-w-0 flex-wrap items-center gap-2 lg:flex-nowrap ${wide ? "max-xl:order-last max-xl:w-full" : "max-lg:order-last max-lg:w-full"}`}>{center}</div>}
        {end && <div className="flex min-w-0 flex-wrap items-center gap-2 max-sm:has-[input]:w-full lg:justify-self-end">{end}</div>}
    </div>;
}

/** Guardar, confirmar o descartar. `sticky`: barra que acompaña a un editor largo; sin él, cierra un formulario corto. */
export function PageFooter({ status, notice, children, sticky = false, className = "" }: {
    status?: ReactNode; /** Un error o aviso que ocupa todo el ancho. */ notice?: ReactNode; children?: ReactNode; sticky?: boolean; className?: string;
}) {
    return <div className={`space-y-3 border-t border-line ${sticky ? "sticky bottom-0 z-20 -mx-4 -mb-4 min-h-16 rounded-b-card bg-surface px-4 py-3 shadow-bar sm:-mx-5 sm:-mb-5 sm:px-5 md:-bottom-6" : "pt-4"} ${className}`}>
        {notice}
        {(status || children) && <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            {status}
            {children && <div className="ml-auto flex flex-wrap justify-end gap-2 max-sm:w-full">{children}</div>}
        </div>}
    </div>;
}

/** Último tramo de la ruta en la barra superior; `parent` es la página de la que depende. Fuera del shell no se muestra. */
export function PageCrumb({ children, parent }: { children: ReactNode; parent?: { label: string; href: string } }) {
    const { crumb } = useContext(SidebarSlotsContext);
    return crumb && createPortal(<>
        {parent && <CrumbItem><Link href={parent.href} className="rounded hover:text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-brand-700">{parent.label}</Link></CrumbItem>}
        <CrumbItem current>{children}</CrumbItem>
    </>, crumb);
}

export function CrumbItem({ children, first = false, current = false }: { children: ReactNode; first?: boolean; current?: boolean }) {
    return <span className={`flex items-center gap-1.5 ${first ? "shrink-0" : "min-w-0"}`}>
        {!first && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted" />}
        <span aria-current={current ? "page" : undefined} className={`truncate ${current ? "font-semibold text-ink" : "text-muted"}`}>{children}</span>
    </span>;
}
