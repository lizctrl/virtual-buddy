"use client";

import { useId, useRef } from "react";
import Input from "@/app/components/ui/Input";
import Select from "@/app/components/ui/Select";
import { appointmentStatuses, type AppointmentStatusFilter } from "./personal-appointment-filter";

export default function PersonalCalendarFilters({ query, status, onQuery, onStatus, onClear, count, total }: {
    query: string; status: AppointmentStatusFilter;
    onQuery: (value: string) => void; onStatus: (value: AppointmentStatusFilter) => void;
    onClear: () => void; count: number | null; total: number | null;
}) {
    const hint = useId();
    const root = useRef<HTMLDivElement>(null);
    const active = query.trim() !== "" || status !== "all";
    return <div ref={root} role="search" aria-label="Filtrar mis citas" className="mb-3 px-1 text-neutral-900">
        <details>
        <summary className="min-h-11 w-fit cursor-pointer rounded-lg py-3 text-sm font-semibold text-brand-800 focus-visible:outline-2 focus-visible:outline-brand-700">Buscar y filtrar{active ? " · Filtros activos" : ""}</summary>
        <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,auto)_auto] sm:items-end">
            <Input type="search" label="Buscar por servicio o negocio" value={query} maxLength={200}
                aria-describedby={hint} onChange={event => onQuery(event.target.value)} className="w-full min-w-0" />
            <Select label="Estado de la cita" value={status} options={[...appointmentStatuses]}
                onChange={event => onStatus(event.target.value as AppointmentStatusFilter)} />
            <button type="button" disabled={!active} onClick={() => {
                onClear(); root.current?.querySelector("input")?.focus();
            }} className="min-h-11 rounded-control border border-line px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50">Limpiar filtros</button>
        </div>
        <p id={hint} className="mt-2 mb-3 text-xs text-neutral-600">Busca en las fechas que estás viendo. «Próxima cita» y «Cita anterior» buscan en todo tu historial y limpian los filtros.</p>
        </details>
        <p role="status" aria-atomic="true" className="text-sm text-brand-900">
            {count !== null && total !== null && <>{count} de {total} {total === 1 ? "cita" : "citas"} en esta vista.{active && count === 0 ? " No hay coincidencias. Cambia las fechas o limpia los filtros." : ""}</>}
        </p>
    </div>;
}
