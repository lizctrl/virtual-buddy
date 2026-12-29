import { calendarDate } from "@/app/lib/calendar";
import { businessName, clientName, serviceName, type Appointment } from "./agenda-events";

export const appointmentStatuses = [
    { value: "all", label: "Todos los estados" },
    { value: "confirmed", label: "Confirmadas" },
    { value: "pending", label: "Pendientes" },
    { value: "cancelled", label: "Canceladas" },
    { value: "rejected", label: "Rechazadas" }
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

/** Reservas del negocio. Una sesión grupal se muestra completa si alguna de sus personas coincide. */
export function filterBusinessEvents(events: Appointment[], query: string, status: AppointmentStatusFilter) {
    const words = normalize(query).trim().split(/\s+/).filter(Boolean);
    if (!words.length && status === "all") return events;
    const matches = (text: string) => words.every(word => normalize(text).includes(word));
    return events.filter(event => {
        const people = event.group ? event.group.participants : [event];
        // Una sesión todavía vacía no tiene estado de cita, pero sí se puede buscar por su servicio.
        if (!people.length) return status === "all" && matches(serviceName(event));
        return people.some(row => (status === "all" || row.status === status) && matches(`${serviceName(event)} ${clientName(row)}`));
    });
}

/** Inclusive visible date keys, always in Costa Rica time. */
export function appointmentsInPeriod(appointments: Appointment[], first: string, last: string) {
    return appointments.filter(appointment => {
        const day = calendarDate(new Date(appointment.dueDate));
        return day >= first && day <= last;
    });
}
