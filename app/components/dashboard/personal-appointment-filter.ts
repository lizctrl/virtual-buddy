import { sourceOf, type BookingSource } from "@/app/lib/appointment-client";
import { calendarDate } from "@/app/lib/calendar";
import { t } from "@/app/lib/i18n";
import { businessName, clientName, serviceName, type Appointment } from "./agenda-events";

export const appointmentStatuses = [
    { value: "all", get label() { return t("Todos los estados"); } },
    { value: "confirmed", get label() { return t("Confirmadas"); } },
    { value: "pending", get label() { return t("Pendientes"); } },
    { value: "cancelled", get label() { return t("Canceladas"); } },
    { value: "rejected", get label() { return t("Rechazadas"); } }
] as const;
export type AppointmentStatusFilter = typeof appointmentStatuses[number]["value"];

function normalize(value: string) {
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");
}

/** Only public display names are searchable; contacts and booking notes stay out. */
export function filterPersonalAppointments(appointments: Appointment[], query: string, status: AppointmentStatusFilter) {
    const words = normalize(query).trim().split(/\s+/).filter(Boolean);
    return appointments.filter(appointment => {
        if (status !== "all" && appointment.status !== status) return false;
        const text = normalize(`${serviceName(appointment)} ${businessName(appointment)}`);
        return words.every(word => text.includes(word));
    });
}

/** Tres preguntas distintas: quién la creó, por dónde llegó y si la persona tiene cuenta. */
export interface OriginFilters { author: "all" | "client" | "business"; source: "all" | "unknown" | BookingSource; client: "all" | "account" | "external" }
export const noOriginFilters: OriginFilters = { author: "all", source: "all", client: "all" };
function matchesOrigin(row: Appointment, { author, source, client }: OriginFilters) {
    const byBusiness = row.origin === "OWNER_MANUAL";
    // Las citas anteriores a este dato no dicen quién las creó: solo aparecen en «Todas».
    return (author === "all" || (author === "business" ? byBusiness : row.origin === "CLIENT_SELF_SERVICE"))
        && (source === "all" || (sourceOf(row) ?? "unknown") === source)
        && (client === "all" || (client === "external") === !!row.externalClientId);
}

/** Reservas del negocio. Una sesión grupal se muestra completa si alguna de sus personas coincide. */
export function filterBusinessEvents(events: Appointment[], query: string, status: AppointmentStatusFilter, origin: OriginFilters = noOriginFilters) {
    const words = normalize(query).trim().split(/\s+/).filter(Boolean);
    const anyOrigin = Object.values(origin).every(value => value === "all");
    if (!words.length && status === "all" && anyOrigin) return events;
    const matches = (text: string) => words.every(word => normalize(text).includes(word));
    return events.filter(event => {
        const people = event.group ? event.group.participants : [event];
        // Una sesión todavía vacía no tiene estado de cita, pero sí se puede buscar por su servicio.
        if (!people.length) return status === "all" && anyOrigin && matches(serviceName(event));
        return people.some(row => (status === "all" || row.status === status) && matchesOrigin(row, origin) && matches(`${serviceName(event)} ${clientName(row)}`));
    });
}

/** Inclusive visible date keys, always in Costa Rica time. */
export function appointmentsInPeriod(appointments: Appointment[], first: string, last: string) {
    return appointments.filter(appointment => {
        const day = calendarDate(new Date(appointment.dueDate));
        return day >= first && day <= last;
    });
}
