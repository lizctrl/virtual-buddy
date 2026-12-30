import { PageToolbar } from "@/app/components/layout/PageLayout";
import Input from "@/app/components/ui/Input";
import Select from "@/app/components/ui/Select";
import { bookingSources, type BookingSource } from "@/app/lib/appointment-client";
import { panelFilter, panelSecondary } from "./panel-styles";
import { msg, t } from "@/app/lib/i18n";
import { appointmentStatuses, type AppointmentStatusFilter, type OriginFilters } from "./personal-appointment-filter";

const authors = [["all", msg("Todas")], ["client", msg("Reservadas por clientes")], ["business", msg("Creadas por el negocio")]] as const;

/** Filtros de Reservas. La fecha se elige en la barra de abajo. */
export default function ReservationFilters({ query, onQuery, status, onStatus, filters, onFilters, onClear }: {
    query: string; onQuery: (query: string) => void; status: AppointmentStatusFilter; onStatus: (status: AppointmentStatusFilter) => void;
    filters: OriginFilters; onFilters: (filters: OriginFilters) => void; onClear?: () => void;
}) {
    return <div className="rounded-card border border-line bg-surface">
        <PageToolbar attached label={t("Quién creó la cita y búsqueda")} className="rounded-t-card p-2 sm:px-3"
            start={<div className="flex flex-wrap gap-1">{authors.map(([key, label]) => <button key={key} type="button" aria-pressed={filters.author === key} className={panelFilter} onClick={() => onFilters({ ...filters, author: key })}>{t(label)}</button>)}</div>}
            end={<div className="w-full sm:w-64"><Input type="search" aria-label={t("Buscar por cliente o servicio")} placeholder={t("Cliente o servicio")} value={query} maxLength={200} onChange={event => onQuery(event.target.value)} className="text-sm" /></div>} />
        <div role="group" aria-label={t("Más filtros")} className="grid gap-2 p-2 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap sm:px-3">
            <Select aria-label={t("Estado de la cita")} value={status} options={appointmentStatuses.map(option => option.value === "all" ? { ...option, label: t("Estado: todos") } : option)} onChange={event => onStatus(event.target.value as AppointmentStatusFilter)} className="w-full text-sm" />
            <Select aria-label={t("Origen de la cita")} value={filters.source} className="w-full text-sm" onChange={event => onFilters({ ...filters, source: event.target.value as OriginFilters["source"] })}
                options={[{ value: "all", label: t("Origen: todos") }, ...(Object.keys(bookingSources) as BookingSource[]).map(value => ({ value, label: bookingSources[value] })), { value: "unknown", label: t("Sin origen indicado") }]} />
            <Select aria-label={t("Tipo de cliente")} value={filters.client} className="w-full text-sm" onChange={event => onFilters({ ...filters, client: event.target.value as OriginFilters["client"] })}
                options={[{ value: "all", label: t("Cliente: todos") }, { value: "account", label: t("Usuarios de Virtual Buddy") }, { value: "external", label: t("Clientes externos") }]} />
            {onClear && <button type="button" className={panelSecondary} onClick={onClear}>{t("Limpiar filtros")}</button>}
        </div>
    </div>;
}
