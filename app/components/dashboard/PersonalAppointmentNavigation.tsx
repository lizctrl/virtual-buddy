"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatAppointment } from "@/app/lib/calendar";
import { calendarControl } from "@/app/components/calendar/CalendarToolbar";
import { businessName, serviceName, type Appointment } from "./agenda-events";
import { findPersonalAppointment, type PersonalDirection } from "./personal-appointment-navigation";

export default function PersonalAppointmentNavigation({ onSelect }: { onSelect: (appointment: Appointment) => void }) {
    const [busy, setBusy] = useState<PersonalDirection | null>(null);
    const [error, setError] = useState<{ message: string; status: number } | null>(null);
    const [notice, setNotice] = useState("");
    const pending = useRef(false);
    const active = useRef(true);
    const alert = useRef<HTMLDivElement>(null);
    useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
    useEffect(() => { if (error) alert.current?.focus(); }, [error]);

    async function find(direction: PersonalDirection, trigger: HTMLButtonElement) {
        if (pending.current) return;
        pending.current = true;
        setBusy(direction);
        setError(null);
        setNotice("");
        try {
            const result = await findPersonalAppointment(direction);
            if (!active.current) return;
            if (!result.ok) {
                setError({ message: result.status === 401 ? "Inicia sesión para consultar tus citas." : result.message, status: result.status });
                return;
            }
            if (result.data) {
                setNotice(`${serviceName(result.data)} · ${businessName(result.data)} · ${formatAppointment(result.data.dueDate)}`);
                onSelect(result.data);
            } else {
                setNotice(direction === "next" ? "No tienes citas próximas confirmadas o pendientes." : "No tienes citas anteriores.");
                requestAnimationFrame(() => { if (trigger.isConnected) trigger.focus({ preventScroll: true }); });
            }
        } finally {
            pending.current = false;
            if (active.current) setBusy(null);
        }
    }

    return <section aria-label="Buscar mis citas por fecha" aria-busy={busy !== null} className="mb-3 space-y-2 rounded-xl border border-brand-100 bg-white p-3 text-sm text-neutral-900">
        <p className="text-xs text-neutral-600">Ve directamente al día de tu próxima cita o de la anterior más reciente. Hora de Costa Rica.</p>
        <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy !== null} className={calendarControl} onClick={event => void find("next", event.currentTarget)}>
                {busy === "next" ? "Buscando próxima cita…" : "Próxima cita"}
            </button>
            <button type="button" disabled={busy !== null} className={calendarControl} onClick={event => void find("previous", event.currentTarget)}>
                {busy === "previous" ? "Buscando cita anterior…" : "Cita anterior"}
            </button>
        </div>
        <p role="status" className="text-xs text-brand-900">{notice}</p>
        {error && <div ref={alert} role="alert" tabIndex={-1} className="rounded-lg bg-danger-50 p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">
            <p>No se pudo buscar tu cita. {error.message}</p>
            {error.status === 401 && <Link href="/login" className="mt-1 inline-flex min-h-11 items-center font-semibold underline">Iniciar sesión</Link>}
        </div>}
    </section>;
}
