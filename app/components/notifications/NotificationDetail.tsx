"use client";

import Link from "next/link";
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { panelPrimary, panelSecondary } from "@/app/components/dashboard/panel-styles";
import { toneFor } from "@/app/components/dashboard/agenda-events";
import AppIcon from "@/app/components/ui/AppIcon";
import NotificationIcon from "@/app/components/ui/NotificationIcon";
import { trapDialogFocus } from "@/app/components/ui/dialog-keyboard";
import { formatAppointment } from "@/app/lib/calendar";
import { describeNotice, noticeDate, noticeHref, noticeTime, type Notice } from "@/app/lib/notifications";
import { t } from "@/app/lib/i18n";
import { NoticeBusinessName, prepareVisit } from "./NotificationItem";

function Fact({ label, children }: { label: string; children: ReactNode }) {
    return <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2 py-1.5"><dt className="text-muted">{label}</dt><dd className="min-w-0 text-ink [overflow-wrap:anywhere]">{children}</dd></div>;
}

/** Al lado de la lista en computadora; encima en tableta y desde abajo en el celular. */
export default function NotificationDetail({ notice, viewerId, onClose, onRead, onArchive }: {
    notice: Notice; viewerId: number; onClose: () => void; onRead: (read: boolean) => void; onArchive: (archived: boolean) => void;
}) {
    const heading = useRef<HTMLHeadingElement>(null);
    useEffect(() => heading.current?.focus({ preventScroll: true }), [notice.id]);
    const view = describeNotice(notice, viewerId);
    const { appointment } = notice;
    const when = new Date(appointment.dueDate);
    function keyboard(event: KeyboardEvent<HTMLElement>) {
        if (event.key === "Escape") { event.preventDefault(); onClose(); }
        else if (window.matchMedia?.("(max-width: 79.99rem)").matches) trapDialogFocus(event);
    }
    return <>
        <div aria-hidden="true" onClick={onClose} className="fixed inset-0 z-40 bg-overlay/30 xl:hidden" />
        <aside role="dialog" aria-labelledby="notice-detail-title" onKeyDown={keyboard}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] min-w-0 flex-col rounded-t-2xl border border-line bg-raised shadow-popover motion-safe:animate-[sheet-in_.18s_ease-out] sm:inset-y-0 sm:left-auto sm:max-h-none sm:w-[22.5rem] sm:rounded-none sm:border-y-0 sm:border-r-0 sm:motion-safe:animate-[drawer-in_.18s_ease-out] xl:sticky xl:top-0 xl:z-0 xl:max-h-[calc(100dvh-7rem)] xl:shrink-0 xl:rounded-card xl:border xl:shadow-card">
            <div className="flex items-center justify-between gap-2 border-b border-line py-1.5 pr-1.5 pl-4"><p className="text-sm font-medium text-muted">{t("Detalles")}</p>
                <button type="button" onClick={onClose} aria-label={t("Cerrar detalles")} className="grid size-11 place-items-center rounded-control text-muted hover:bg-neutral-100 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand lg:pointer-fine:size-9"><AppIcon name="close" className="size-[1.125rem]" /></button></div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 text-sm">
                <div className="flex items-start gap-3"><NotificationIcon kind={view.kind} />
                    <div className="min-w-0"><h2 ref={heading} id="notice-detail-title" tabIndex={-1} className="rounded-sm text-base leading-snug font-semibold text-ink outline-none">{view.title}</h2>
                        <p className="mt-0.5 text-xs text-muted">{t("Recibida el")} {noticeDate(new Date(notice.createTime))}, {noticeTime.format(new Date(notice.createTime))}</p></div></div>
                {view.message && <p className="mt-4 rounded-control bg-neutral-50 p-3 whitespace-pre-line text-neutral-700 [overflow-wrap:anywhere]">{view.message}</p>}
                <h3 className="mt-5 text-xs font-medium text-muted">{t("La cita, como está ahora")}</h3>
                <dl className="mt-1 divide-y divide-line">
                    <Fact label={t("Estado")}>{toneFor(appointment.status).label}</Fact>
                    <Fact label={t("Negocio")}><NoticeBusinessName business={view.business} /></Fact>
                    {!view.personal && <Fact label={t("Cliente")}>{view.client}</Fact>}
                    <Fact label={t("Servicio")}>{view.service}</Fact>
                    <Fact label={t("Fecha")}>{noticeDate(when)}</Fact>
                    <Fact label={t("Hora")}><span title={formatAppointment(when)}>{noticeTime.format(when)}</span> <span className="text-muted">{t("(Costa Rica)")}</span></Fact>
                    {view.duration && <Fact label={t("Duración")}>{view.duration}</Fact>}
                    {appointment.venue && <Fact label={t("Lugar")}>{appointment.venue.name}</Fact>}
                    {appointment.description && <Fact label={view.personal ? t("Tu nota") : t("Nota")}><span className="whitespace-pre-line">{appointment.description}</span></Fact>}
                </dl>
            </div>
            <div className="space-y-2 border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <Link href={noticeHref(view)} onClick={prepareVisit(view, viewerId)} className={`${panelPrimary} w-full`}>{view.action ?? (view.personal ? t("Ver en Mis citas") : t("Ver en la agenda"))}</Link>
                <div className="flex gap-2"><button type="button" className={`${panelSecondary} flex-1`} onClick={() => onRead(!notice.read)}>{notice.read ? t("Marcar no leída") : t("Marcar leída")}</button>
                    <button type="button" className={`${panelSecondary} flex-1`} onClick={() => onArchive(!notice.archived)}>{notice.archived ? t("Devolver") : t("Archivar")}</button></div>
            </div>
        </aside>
    </>;
}
