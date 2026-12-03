import { apiGet, type ApiResult } from "@/app/lib/api/client";
import type { Appointment } from "./agenda-events";

export type PersonalDirection = "next" | "previous";

/** Ordered, session-scoped lookups, independent of the currently visible month. */
export async function findPersonalAppointment(direction: PersonalDirection, now = new Date()): Promise<ApiResult<Appointment | null>> {
    const queries = direction === "next" ? ["confirmed", "pending"] : [null];
    const results = await Promise.all(queries.map(status => {
        const params = new URLSearchParams({
            mine: "true", business: "true", state: "true", page: "1", limit: "1",
            sortBy: "dueDate", sortOrder: direction === "next" ? "asc" : "desc",
            [direction === "next" ? "dueDateFrom" : "dueDateTo"]: now.toISOString()
        });
        if (status) params.set("status", status);
        return apiGet<{ appointments: Appointment[] }>(`/api/v1/appointment?${params}`);
    }));
    const candidates: Appointment[] = [];
    for (const result of results) {
        if (!result.ok) return result; // A failed request is not an empty history.
        candidates.push(...result.data.appointments);
    }
    candidates.sort((a, b) => +new Date(a.dueDate) - +new Date(b.dueDate) || a.id - b.id);
    return { ok: true, data: candidates[0] ?? null, message: "" };
}
