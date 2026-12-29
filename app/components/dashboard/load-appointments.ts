import { apiGet, type Pagination } from "@/app/lib/api/client";
import type { Appointment } from "./agenda-events";

/** Todas las páginas de una consulta: una parte nunca se muestra como si fuera todo. */
export async function loadAppointments(params: URLSearchParams) {
    const appointments: Appointment[] = [];

    for (let page = 1; ; page++) {
        params.set("page", String(page));
        const result = await apiGet<{ appointments: Appointment[]; pagination: Pagination }>(`/api/v1/appointment?${params}`);
        if (!result.ok) return result;
        appointments.push(...result.data.appointments);
        if (!result.data.pagination.hasNextPage) return { ok: true as const, data: appointments };
    }
}
