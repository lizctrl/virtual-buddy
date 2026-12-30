"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import { trapDialogFocus } from "@/app/components/ui/dialog-keyboard";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import RowCircle from "@/app/components/ui/RowCircle";
import { calendarDate, calendarTimeZone } from "@/app/lib/calendar";
import { clockTime, serviceName, toneFor, type Appointment } from "./agenda-events";
import { ClientKind } from "./BookingOrigin";
import { loadAppointments } from "./load-appointments";
import type { ChosenClient } from "./new-appointment/new-appointment";
import { dateFormat, t } from "@/app/lib/i18n";
import { panelPrimary, panelSecondary } from "./panel-styles";

const visitDay = dateFormat({ weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: calendarTimeZone });

/** Las citas de una persona en este negocio, de la más reciente a la más antigua. */
export default function ClientHistory({ businessId, ownerId, client, blocked, onClose, onNew, onOpen }: {
    businessId: number; ownerId: number; client: ChosenClient; blocked: boolean; onClose: () => void; onNew: () => void; onOpen: (day: string, id: number) => void;
}) {
    const id = useId();
    const dialog = useRef<HTMLDialogElement>(null);
    const [attempt, setAttempt] = useState(0);
    const [result, setResult] = useState<{ rows?: Appointment[]; error?: string }>({});
    useLayoutEffect(() => { const panel = dialog.current; panel?.showModal(); return () => panel?.close(); }, []);
    useEffect(() => {
        let active = true;
        loadAppointments(new URLSearchParams({
            state: "true", ownerId: String(ownerId), businessId: String(businessId), business: "true", limit: "100", sortBy: "dueDate", sortOrder: "desc",
            [client.type === "account" ? "userId" : "externalClientId"]: String(client.id)
        })).then(response => { if (active) setResult(response.ok ? { rows: response.data } : { error: response.message }); });
        return () => { active = false; };
    }, [businessId, ownerId, client.type, client.id, attempt]);

    return <dialog ref={dialog} aria-labelledby={`${id}-title`} onKeyDown={trapDialogFocus} onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }}
        className="detail-in fixed inset-0 m-auto h-fit max-h-[calc(100dvh-24px)] w-[calc(100%-24px)] max-w-md overflow-y-auto rounded-card border-0 bg-raised p-5 text-ink shadow-dialog backdrop:bg-overlay/60">
        <div className="flex items-center gap-3"><RowCircle small icon="profile" name={client.name} /><div className="min-w-0 flex-1"><h3 id={`${id}-title`} className="text-lg leading-tight font-semibold break-words">{t("Citas de {name}", { name: client.name })}</h3><ClientKind external={client.type === "external"} /></div>
            <button type="button" aria-label={t("Cerrar")} onClick={onClose} className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center self-start rounded-control text-muted hover:bg-neutral-100 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"><AppIcon name="close" className="size-[1.125rem]" /></button></div>
        <div className="mt-4">
            {!result.rows ? <RequestFeedback loading={t("Cargando citas…")} error={result.error} onRetry={() => { setResult({}); setAttempt(value => value + 1); }} />
                : !result.rows.length ? <p className="py-3 text-sm text-muted">{t("Todavía no tiene citas en tu negocio.")}</p>
                : <ul className="max-h-[50dvh] divide-y divide-line overflow-y-auto border-y border-line">{result.rows.map(row => <li key={row.id}>
                    <button type="button" onClick={() => onOpen(calendarDate(new Date(row.dueDate)), row.id)} className="flex min-h-14 w-full min-w-0 items-center gap-3 py-2 text-left hover:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand">
                        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold break-words">{serviceName(row)}</span><span className="block text-sm text-muted"><span className="inline-block first-letter:uppercase">{visitDay.format(new Date(row.dueDate))}</span>, {clockTime.format(new Date(row.dueDate))}</span></span>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${toneFor(row.status).chip}`}>{toneFor(row.status).label}</span><AppIcon name="forward" className="size-4 shrink-0 text-muted" /><span className="sr-only">{t("Ver en la agenda")}</span></button></li>)}</ul>}
        </div>
        <div className="mt-4 flex justify-end gap-2"><button type="button" className={panelSecondary} onClick={onClose}>{t("Cerrar")}</button>
            {!blocked && <button type="button" className={panelPrimary} onClick={onNew}><AppIcon name="add" className="size-4 shrink-0" />{t("Nueva cita")}</button>}</div>
    </dialog>;
}
