"use client";

import { useRef, useState } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import RowCircle from "@/app/components/ui/RowCircle";
import { apiGet } from "@/app/lib/api/client";
import { calendarTimeZone } from "@/app/lib/calendar";
import type { OwnerOverview } from "@/app/lib/owner-overview-types";
import { AppointmentDetail } from "../AgendaDay";
import type { Appointment as FullAppointment, AppointmentChange } from "../agenda-events";
import { applyAppointmentChange, saveAppointmentChange } from "../appointment-change";
import { useHome } from "./home-context";

export type HomeAppointment = OwnerOverview["todayAppointments"][number];
const time = new Intl.DateTimeFormat("es-CR", { hour: "numeric", minute: "2-digit", timeZone: calendarTimeZone });
const chip = "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium";

function Row({ appointment, next, busy, onOpen }: { appointment: HomeAppointment; next: boolean; busy: boolean; onOpen: (id: number, trigger: HTMLElement) => void }) {
    const pending = appointment.status === "pending";
    const length = appointment.endsAt ? Math.round((+new Date(appointment.endsAt) - +new Date(appointment.dueDate)) / 60_000) : 0;
    return <li className="border-t border-line py-1 first:border-0">
        <button type="button" aria-busy={busy} onClick={event => onOpen(appointment.id, event.currentTarget)}
            className={`-mx-2 flex min-h-14 w-[calc(100%+1rem)] min-w-0 items-center gap-x-3 gap-y-1 rounded-lg px-2 py-2 text-left @max-md:flex-wrap @max-md:justify-between focus-visible:outline-2 focus-visible:outline-brand ${next ? "bg-brand-soft" : "hover:bg-neutral-50"}`}>
            <time dateTime={appointment.dueDate} className="w-20 shrink-0 text-sm font-semibold text-brand-strong">{time.format(new Date(appointment.dueDate))}</time>
            <span className="flex min-w-0 flex-1 items-center gap-3 @max-md:order-last @max-md:basis-full"><RowCircle small icon="profile" name={appointment.client} />
                <span className="min-w-0"><span className="block text-sm font-semibold text-ink">{appointment.client}</span><span className={`mt-0.5 block text-sm ${next ? "text-neutral-700" : "text-muted"}`}>{appointment.service}{length > 0 && ` · ${length} min`}</span></span></span>
            <span className="flex flex-wrap justify-end gap-1.5">
                {next && <span className={`${chip} bg-group-100 text-group-900`}>Próxima</span>}
                <span className={`${chip} ${pending ? "bg-pending-100 text-pending-900" : "bg-success-100 text-success-900"}`}>{pending ? "Pendiente" : "Confirmada"}</span>
            </span>
            <AppIcon name="forward" className="size-4 shrink-0 text-muted @max-md:hidden" /><span className="sr-only">{busy ? "Abriendo…" : "Ver información completa"}</span>
        </button>
    </li>;
}

/** Filas que abren el mismo detalle de la Agenda, con sus acciones. `nextId`: la próxima cita, destacada. */
export default function AppointmentRows({ items, nextId, fallbackId }: { items: HomeAppointment[]; nextId?: number; /** Recibe el foco si la cita salió de la lista. */ fallbackId: string }) {
    const { business: { id: businessId }, ownerId, onChanged: changed } = useHome();
    const [opening, setOpening] = useState<number | null>(null);
    const [openError, setOpenError] = useState("");
    const [detail, setDetail] = useState<{ appointment: FullAppointment; trigger: HTMLElement; anchor: DOMRect } | null>(null);
    const [saving, setSaving] = useState<number | null>(null);
    const [actionError, setActionError] = useState("");
    const request = useRef(0);

    async function load(id: number) {
        // Same authorized agenda query: it is the one that includes the notes and contact details.
        const result = await apiGet<{ appointments: FullAppointment[] }>(`/api/v1/appointment?${new URLSearchParams({
            ownerId: String(ownerId), businessId: String(businessId), business: "true", state: "true", idFrom: String(id), idTo: String(id), limit: "1"
        })}`);
        if (!result.ok) return { message: result.message };
        return { appointment: result.data.appointments[0], message: "Esta cita ya no está disponible. Actualiza la página." };
    }

    async function open(id: number, trigger: HTMLElement) {
        const current = ++request.current;
        setOpening(id);
        setOpenError("");
        const { appointment, message } = await load(id);
        if (current !== request.current) return;
        setOpening(null);
        setActionError("");
        if (appointment) setDetail({ appointment, trigger, anchor: trigger.getBoundingClientRect() });
        else setOpenError(message);
    }

    async function updateStatus(appointment: FullAppointment, status: string, change?: AppointmentChange) {
        setActionError("");
        setSaving(appointment.id);
        const result = await saveAppointmentChange(appointment, status, change);
        setSaving(null);
        if (!result.ok) { setActionError(result.message); return false; }
        setDetail(previous => previous && { ...previous, appointment: applyAppointmentChange(previous.appointment, result.data.appointment.status, change?.slot) });
        changed();
        return result.data.email ?? true;
    }

    function close() {
        const connected = detail?.trigger.isConnected;
        setDetail(null);
        // A cancelled or moved booking may have left the list together with its button.
        if (!connected) requestAnimationFrame(() => document.getElementById(fallbackId)?.focus());
    }

    return <>
        <ol>{items.map(item => <Row key={item.id} appointment={item} next={item.id === nextId} busy={opening === item.id} onOpen={open} />)}</ol>
        {openError && <p role="alert" className="mt-2 rounded-xl bg-danger-50 p-3 text-sm text-danger-800">{openError}</p>}
        {detail && <AppointmentDetail appointment={detail.appointment} anchor={detail.anchor} trigger={detail.trigger} close={close}
            saving={saving} actionError={actionError} personal={false} updateStatus={updateStatus} />}
    </>;
}
