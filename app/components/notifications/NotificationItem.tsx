"use client";

import { CalendarDays } from "lucide-react";
import Link from "next/link";
import { BusinessMark } from "@/app/components/directory/BusinessIdentity";
import { panelSecondary } from "@/app/components/dashboard/panel-styles";
import NotificationIcon from "@/app/components/ui/NotificationIcon";
import { coverHex } from "@/app/lib/business-cover";
import { logoUrl } from "@/app/lib/business-image";
import { rememberBusinessSelection } from "@/app/lib/business-selection";
import { describeNotice, noticeDate, noticeHref, noticeTime, type Notice, type NoticeView } from "@/app/lib/notifications";
import { t } from "@/app/lib/i18n";
import ActionsMenu from "./ActionsMenu";

/** Nombre del negocio con su logo o sus iniciales. El color de marca queda en el cuadro. */
export function NoticeBusinessName({ business, tag }: { business: NoticeView["business"]; tag?: string }) {
    return <span className="flex min-w-0 items-center gap-1.5">
        <span aria-hidden="true" style={{ backgroundColor: coverHex(business.coverColor) }} className="grid size-5 shrink-0 place-items-center overflow-hidden rounded-[5px] text-[0.5625rem] leading-none font-bold text-white"><BusinessMark name={business.name} logo={logoUrl(business)} /></span>
        <span className="min-w-0 font-medium break-words text-ink">{business.name}</span>
        {tag && <span className="shrink-0 rounded-full border border-line px-1.5 text-xs leading-[1.125rem] text-muted">{tag}</span>}
    </span>;
}

export const noticeWhen = (notice: Notice, view: NoticeView) =>
    [noticeDate(new Date(notice.appointment.dueDate)), noticeTime.format(new Date(notice.appointment.dueDate)), view.duration].filter(Boolean).join(" · ");

/** La agenda abre en el negocio del aviso; el servidor vuelve a comprobar el permiso. */
export const prepareVisit = (view: NoticeView, viewerId: number) => () => { if (!view.personal) rememberBusinessSelection(viewerId, view.business.id); };

export default function NotificationItem({ notice, viewerId, showScope, current, selecting, selected, onSelect, onOpen, onRead, onArchive }: {
    notice: Notice; viewerId: number; /** Solo ayuda a quien también administra negocios. */ showScope: boolean; current: boolean;
    selecting: boolean; selected: boolean; onSelect: (selected: boolean) => void; onOpen: () => void; onRead: (read: boolean) => void; onArchive: (archived: boolean) => void;
}) {
    const view = describeNotice(notice, viewerId);
    const visit = prepareVisit(view, viewerId);
    const received = new Date(notice.createTime);
    return <li data-notice={notice.id} className={`group/notice relative flex min-h-19 min-w-0 items-start gap-3 px-3 py-3 transition-colors duration-150 first:rounded-t-card last:rounded-b-card sm:px-4 ${selected ? "bg-brand-soft" : notice.read ? "bg-surface hover:bg-neutral-50" : "bg-brand-50 hover:bg-brand-soft"} ${current ? "ring-1 ring-brand ring-inset" : ""}`}>
        {selecting && <label className="relative z-10 -my-1 -ml-2 grid size-11 shrink-0 cursor-pointer place-items-center"><input type="checkbox" checked={selected} onChange={event => onSelect(event.target.checked)} aria-label={t("Seleccionar {title}, {name}", { title: view.title, name: view.business.name })} className="size-[1.125rem] cursor-pointer" /></label>}
        <NotificationIcon kind={view.kind} />
        <div className="min-w-0 flex-1 text-[0.8125rem] leading-snug text-neutral-700 [overflow-wrap:anywhere]">
            <h3 className="flex items-baseline gap-2 @max-2xl:pr-28">
                {!notice.read && <span className="size-2 shrink-0 self-center rounded-full bg-brand"><span className="sr-only">{t("Sin leer:")}</span></span>}
                {/* El botón cubre toda la fila; los demás controles quedan encima. */}
                <button type="button" id={`notice-${notice.id}`} aria-expanded={current} onClick={onOpen}
                    className={`min-w-0 text-left text-[0.9375rem] leading-snug text-ink outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-brand ${notice.read ? "font-medium" : "font-semibold"}`}>{view.title}</button>
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <NoticeBusinessName business={view.business} tag={showScope ? view.personal ? t("Personal") : t("Mi negocio") : undefined} />
            </div>
            <p className="mt-0.5">{view.personal ? view.service : `${view.client} · ${view.service}`}</p>
            <p className="mt-0.5 flex items-start gap-x-1.5 text-xs text-muted"><CalendarDays aria-hidden="true" className="mt-px size-3.5 shrink-0" /><span className="min-w-0"><span className="sr-only">{t("Cita:")} </span>{noticeWhen(notice, view)}{view.later && <span className="font-medium text-neutral-700"> · {view.later}</span>}</span></p>
        </div>
        <div className="flex shrink-0 items-center gap-1 @max-2xl:absolute @max-2xl:top-1 @max-2xl:right-1 @2xl:gap-3 @2xl:self-center">
            <time dateTime={notice.createTime} className="text-xs whitespace-nowrap text-muted"><span className="sr-only">{t("Recibida a las")} </span>{noticeTime.format(received)}</time>
            <div className="relative z-10 hidden w-32 justify-end @2xl:flex">{view.action
                ? <Link href={noticeHref(view)} onClick={() => { visit(); if (!notice.read) onRead(true); }} className={panelSecondary}>{view.action}</Link>
                : <button type="button" onClick={onOpen} className={panelSecondary}>{t("Ver detalles")}</button>}</div>
            <ActionsMenu label={t("Opciones de {title}, {name}", { title: view.title, name: view.business.name })} actions={[
                { label: t("Ver detalles"), run: onOpen },
                ...(view.action ? [{ label: view.action, href: noticeHref(view), run: () => { visit(); if (!notice.read) onRead(true); }, narrow: true }] : []),
                { label: notice.read ? t("Marcar como no leída") : t("Marcar como leída"), run: () => onRead(!notice.read) },
                { label: notice.archived ? t("Devolver a la bandeja") : t("Archivar"), run: () => onArchive(!notice.archived) }
            ]} />
        </div>
    </li>;
}
