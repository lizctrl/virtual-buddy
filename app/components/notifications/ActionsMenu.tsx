"use client";

import { Ellipsis } from "lucide-react";
import Link from "next/link";
import { t } from "@/app/lib/i18n";
import { useDismiss } from "./use-dismiss";

export interface MenuAction { label: string; run?: () => void; href?: string; /** Solo donde no cabe el botón de la fila. */ narrow?: boolean }
const item = "flex min-h-11 w-full items-center rounded-control px-3 text-left text-sm text-ink hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand lg:pointer-fine:min-h-9";

export default function ActionsMenu({ label, actions, bordered = false }: { label: string; actions: MenuAction[]; bordered?: boolean }) {
    const { open, setOpen, root, trigger, onKeyDown } = useDismiss();
    return <div ref={root} className={`relative shrink-0 ${open ? "z-30" : "z-10"}`} onKeyDown={onKeyDown}>
        <button ref={trigger} type="button" aria-expanded={open} aria-label={label} title={t("Más opciones")} onClick={() => setOpen(!open)}
            className={`grid min-h-(--app-control) min-w-(--app-control) place-items-center rounded-control text-neutral-700 hover:bg-neutral-100 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand ${bordered ? "border border-line bg-surface" : ""}`}><Ellipsis aria-hidden="true" className="size-[1.125rem]" /></button>
        {open && <ul aria-label={label} className="absolute top-full right-0 mt-1 w-52 rounded-card border border-line bg-raised p-1.5 shadow-popover">
            {actions.map(({ label: text, run, href, narrow }) => <li key={text} className={narrow ? "@2xl:hidden" : ""}>
                {href ? <Link href={href} className={item} onClick={() => { run?.(); setOpen(false); }}>{text}</Link>
                    : <button type="button" className={item} onClick={() => { setOpen(false); trigger.current?.focus({ preventScroll: true }); run?.(); }}>{text}</button>}</li>)}
        </ul>}
    </div>;
}
