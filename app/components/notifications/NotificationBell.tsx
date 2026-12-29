"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import NotificationIcon from "@/app/components/ui/NotificationIcon";
import { calendarDate } from "@/app/lib/calendar";
import { dayTitle, describeNotice, noticeTime } from "@/app/lib/notifications";
import { useNotificationCenter } from "./NotificationCenter";
import { useDismiss } from "./use-dismiss";

const textAction = "inline-flex min-h-11 items-center rounded-control px-2 text-sm font-medium text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50 lg:min-h-9";

/** Los avisos recientes, con el mismo estado que la página completa. */
export default function NotificationBell() {
    const { viewerId, rows, inbox, error, refresh, change, open: openNotice } = useNotificationCenter();
    const { open, setOpen, root, trigger, onKeyDown } = useDismiss();
    const [failure, setFailure] = useState("");
    const router = useRouter();
    const unread = inbox?.unread.total ?? 0;
    const recent = (inbox?.latest ?? []).map(id => rows[id]).filter(row => row && !row.archived).slice(0, 5);
    const today = calendarDate(new Date());
    return <div ref={root} className="sm:relative" onKeyDown={onKeyDown}>
        <button ref={trigger} type="button" aria-expanded={open} aria-controls="notification-popover" title="Notificaciones"
            aria-label={`Notificaciones${unread ? `, ${unread} sin leer` : ""}`} onClick={() => { if (!open) { refresh(30_000); setFailure(""); } setOpen(!open); }}
            className="relative inline-flex min-h-(--app-control) min-w-(--app-control) items-center justify-center rounded-control text-neutral-700 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-brand-700">
            <AppIcon name="notifications" className="size-[1.125rem]" />
            {unread > 0 && <span aria-hidden="true" className="absolute top-0.5 right-0.5 min-w-4.5 rounded-full border-2 border-white bg-brand px-1 text-center text-[0.625rem] leading-3.5 font-bold text-white tabular-nums">{unread > 99 ? "99+" : unread}</span>}
        </button>
        {open && <section id="notification-popover" aria-label="Notificaciones recientes" className="absolute top-full right-0 z-50 mt-2 w-88 overflow-hidden rounded-card border border-line bg-white shadow-popover max-sm:right-2 max-sm:left-2 max-sm:w-auto">
            <div className="flex items-center justify-between gap-2 border-b border-line py-1.5 pr-2 pl-4"><h2 className="text-sm font-semibold text-ink">Notificaciones</h2>
                {unread > 0 && <button type="button" className={textAction} onClick={() => { trigger.current?.focus(); void change("all", { read: true }).then(message => setFailure(message ?? "")); }}>Marcar todas como leídas</button>}</div>
            {failure && <p role="alert" className="px-4 pt-3 text-sm text-danger-800">{failure}</p>}
            {recent.length ? <ul className="max-h-[60dvh] divide-y divide-line overflow-y-auto">{recent.map(notice => {
                const view = describeNotice(notice, viewerId!);
                return <li key={notice.id}><button type="button" onClick={() => { setOpen(false); openNotice(notice.id); router.push("/notifications"); }}
                    className={`flex w-full items-start gap-3 px-4 py-2.5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${notice.read ? "hover:bg-neutral-50" : "bg-brand-50 hover:bg-brand-soft"}`}>
                    <NotificationIcon kind={view.kind} small />
                    <span className="min-w-0 flex-1 text-xs leading-snug text-neutral-700 [overflow-wrap:anywhere]">
                        <span className={`flex items-baseline gap-1.5 text-sm text-ink ${notice.read ? "font-medium" : "font-semibold"}`}>{!notice.read && <span className="size-1.5 shrink-0 self-center rounded-full bg-brand"><span className="sr-only">Sin leer:</span></span>}{view.title}</span>
                        <span className="block font-medium text-ink">{view.business.name}</span>
                        <span className="block">{view.personal ? view.service : `${view.client} · ${view.service}`}</span>
                        <span className="block text-muted"><span className="sr-only">Recibida: </span>{dayTitle(calendarDate(new Date(notice.createTime)), today)}, {noticeTime.format(new Date(notice.createTime))}</span>
                    </span></button></li>;
            })}</ul>
                : error && !inbox ? <div role="alert" className="p-4 text-sm text-danger-800"><p>No se pudieron cargar. {error.message}</p><button type="button" className={textAction} onClick={() => refresh()}>Reintentar</button></div>
                    : <p role="status" className="px-4 py-6 text-center text-sm text-muted">{inbox ? "Estás al día. No tienes notificaciones en este momento." : "Cargando notificaciones…"}</p>}
            <div className="border-t border-line p-1.5 text-center"><Link href="/notifications" onClick={() => setOpen(false)} className={textAction}>Ver todas las notificaciones</Link></div>
        </section>}
    </div>;
}
