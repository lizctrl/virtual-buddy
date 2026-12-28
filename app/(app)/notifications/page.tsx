"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import NotificationIcon, { type NotificationKind } from "@/app/components/ui/NotificationIcon";
import { panelSecondary } from "@/app/components/dashboard/panel-styles";
import { apiGet, type Pagination } from "@/app/lib/api/client";
import { calendarDate, calendarTimeZone, formatAppointment } from "@/app/lib/calendar";
import RequestFeedback from "@/app/components/ui/RequestFeedback";

interface Notice {
    id: number;
    createTime: string;
    title: string;
    content: string;
    appointment?: {
        dueDate: string;
        user: { name: string; last_name: string };
        service: { name: string; catalog: { business: { name: string } } };
    };
}

const styles: Record<NotificationKind, string> = {
    bell: "bg-brand-100 text-brand-800",
    booking: "bg-brand-100 text-brand-800",
    confirmed: "bg-success-100 text-success-900",
    cancelled: "bg-danger-100 text-danger-900",
    updated: "bg-warning-100 text-warning-950"
};

const presentations = new Map<string, { title: string; kind: NotificationKind }>([
    ["new appointment booked", { title: "Nueva reserva", kind: "booking" }],
    ["cita confirmada", { title: "Cita confirmada", kind: "confirmed" }],
    ["appointment confirmed", { title: "Cita confirmada", kind: "confirmed" }],
    ["cita cancelada", { title: "Cita cancelada", kind: "cancelled" }],
    ["appointment cancelled", { title: "Cita cancelada", kind: "cancelled" }],
    ["appointment rejected", { title: "Cita rechazada", kind: "cancelled" }],
    ["cita reprogramada", { title: "Cita reprogramada", kind: "updated" }],
    ["cita actualizada", { title: "Cita actualizada", kind: "updated" }]
]);

const dateLabel = new Intl.DateTimeFormat("es-CR", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: calendarTimeZone
});
const timeLabel = new Intl.DateTimeFormat("es-CR", { timeStyle: "short", timeZone: calendarTimeZone });

function NoticeCard({ notice }: { notice: Notice }) {
    const { title, kind } = presentations.get(notice.title.trim().toLowerCase()) ?? { title: notice.title, kind: "bell" };
    const appointment = notice.appointment;
    const legacyBooking = kind === "booking" && appointment && notice.content.startsWith("A client booked ");
    const timestamp = new Date(notice.createTime);

    return (
        <li className="flex min-w-0 items-start gap-3 rounded-xl border border-line bg-white p-3.5 sm:gap-4 sm:p-4">
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${styles[kind]}`}>
                <NotificationIcon kind={kind} />
            </span>
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <h3 className="max-w-full text-sm font-bold break-words text-neutral-900 sm:text-base">{title}</h3>
                    <time dateTime={notice.createTime} className="text-xs whitespace-nowrap text-neutral-600">{timeLabel.format(timestamp)}</time>
                </div>
                {legacyBooking ? (
                    <>
                        <p className="mt-1 text-sm break-words text-neutral-700">
                            {appointment.user.name} {appointment.user.last_name} · {appointment.service.name} · {appointment.service.catalog.business.name}
                        </p>
                        <p className="mt-1 text-xs break-words text-neutral-600">Horario actual de la cita · {formatAppointment(appointment.dueDate)}</p>
                    </>
                ) : (
                    <p className="mt-1 text-sm break-words whitespace-pre-line text-neutral-700">{notice.content}</p>
                )}
            </div>
        </li>
    );
}

export default function NotificationsPage() {
    const [page, setPage] = useState(1);
    const [retry, setRetry] = useState(0);
    const changingPage = useRef(false);
    const resultSummary = useRef<HTMLParagraphElement>(null);
    const [result, setResult] = useState<{
        key: string;
        data?: { notifications: Notice[]; pagination: Pagination };
        failure?: { message: string; status: number };
    } | null>(null);
    const requestKey = `${page}:${retry}`;
    const current = result?.key === requestKey ? result : null;
    const data = current?.data;
    const failure = current?.failure;
    const today = calendarDate(new Date());

    useEffect(() => {
        let active = true;
        apiGet<{ notifications: Notice[]; pagination: Pagination }>(
            `/api/v1/notification?appointment=true&sortBy=createTime&sortOrder=desc&limit=20&page=${page}`
        ).then(response => {
            if (!active) return;
            if (response.ok) {
                setResult({ key: requestKey, data: response.data });
                if (changingPage.current) requestAnimationFrame(() => { if (active) resultSummary.current?.focus(); });
            } else setResult({ key: requestKey, failure: { message: response.message, status: response.status } });
            changingPage.current = false;
        });
        return () => { active = false; };
    }, [page, requestKey]);

    function movePage(next: number) {
        if (!data || changingPage.current || next === page || next < 1 || next > Math.max(1, data.pagination.totalPages)) return;
        changingPage.current = true;
        setPage(next);
        requestAnimationFrame(() => document.getElementById("notifications-title")?.focus());
    }

    const days = new Map<string, Notice[]>();
    for (const notice of data?.notifications ?? []) {
        const day = calendarDate(new Date(notice.createTime));
        const notices = days.get(day) ?? [];
        notices.push(notice);
        days.set(day, notices);
    }

    return (
        <>
            <section lang="es" aria-labelledby="notifications-title" className="mx-auto max-w-5xl rounded-2xl border border-line bg-white shadow-card">
                <header className="flex flex-wrap items-center justify-between gap-3 rounded-t-2xl border-b border-line bg-white px-4 py-4 sm:px-6">
                    <div className="flex items-center gap-3">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><NotificationIcon /></span>
                        <div>
                            <h1 id="notifications-title" tabIndex={-1} className="text-2xl font-bold tracking-tight text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600">Notificaciones</h1>
                            <p className="mt-0.5 text-xs text-neutral-600">Actualizaciones de tus citas y de tu negocio.</p>
                        </div>
                    </div>
                    {data && (
                        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">
                            {data.pagination.totalItems} {data.pagination.totalItems === 1 ? "aviso" : "avisos"}
                        </span>
                    )}
                </header>

                <div className="space-y-5 p-3 sm:p-5">
                    {(!current || failure) && <RequestFeedback loading="Cargando notificaciones…"
                        error={failure && (failure.status === 401 ? "Inicia sesión para ver tus notificaciones." : `No se pudieron cargar las notificaciones. ${failure.message}`)}
                        onRetry={() => setRetry(n => n + 1)} successFocusId="notifications-title" />}
                    {failure?.status === 401 && <Link href="/login" className={panelSecondary}>Iniciar sesión</Link>}
                    {data && <p ref={resultSummary} tabIndex={-1} role="status" aria-atomic="true"
                        className="rounded-lg px-1 text-sm font-semibold text-brand-900 focus-visible:outline-2 focus-visible:outline-brand-600">
                        {data.pagination.totalItems === 0 ? "No hay notificaciones." : `Página ${page} · ${data.notifications.length} avisos de ${data.pagination.totalItems} en total.`}
                    </p>}
                    {data?.notifications.length === 0 && (
                        <div className="rounded-xl border border-dashed border-brand-200 bg-white px-4 py-8 text-center">
                            <span className="mx-auto mb-3 flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><NotificationIcon /></span>
                            <p className="font-semibold text-neutral-900">{data.pagination.totalItems > 0 ? "No hay avisos en esta página" : "Todavía no tienes avisos"}</p>
                            <p className="mt-1 text-sm text-neutral-600">{data.pagination.totalItems > 0 ? "La bandeja cambió. Vuelve a la primera página para consultar los avisos disponibles." : "Aquí aparecerán las actualizaciones de tus citas."}</p>
                            {page > 1 && <button type="button" className={`${panelSecondary} mt-3 min-h-11`} onClick={() => movePage(1)}>Volver a la primera página</button>}
                        </div>
                    )}
                    {[...days].map(([day, notices]) => (
                        <section key={day}>
                            <h2 className="mb-2 px-1 text-xs font-bold tracking-wide text-brand-900 first-letter:uppercase">
                                {day === today ? "Hoy" : dateLabel.format(new Date(notices[0].createTime))}
                            </h2>
                            <ul className="space-y-2">
                                {notices.map(notice => <NoticeCard key={notice.id} notice={notice} />)}
                            </ul>
                        </section>
                    ))}
                    {data && data.notifications.length > 0 && data.pagination.totalPages > 1 && (
                        <nav aria-label="Páginas de notificaciones" className="flex flex-wrap items-center justify-between gap-2">
                            <button type="button" className={`${panelSecondary} min-h-11`} disabled={!data.pagination.hasPreviousPage} onClick={() => movePage(page - 1)}>Anterior</button>
                            <span className="text-xs font-semibold text-neutral-600">Página {page} de {data.pagination.totalPages}</span>
                            <button type="button" className={`${panelSecondary} min-h-11`} disabled={!data.pagination.hasNextPage} onClick={() => movePage(page + 1)}>Siguiente</button>
                        </nav>
                    )}
                </div>
            </section>
        </>
    );
}
