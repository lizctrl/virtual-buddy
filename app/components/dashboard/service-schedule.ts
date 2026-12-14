import { apiGet, type ApiResult, type Pagination } from "@/app/lib/api/client";

interface TimeWindow {
    id: number;
    startTime: string;
    endTime: string;
}

export interface WeeklyWindow extends TimeWindow { weekDay: string }
export interface DatedWindow extends TimeWindow { date: string; status: string }

async function loadRows<T extends TimeWindow, K extends string>(
    resource: string, key: K, serviceId: number, active: () => boolean
): Promise<ApiResult<T[]>> {
    const rows = new Map<number, T>();
    for (let page = 1; ; page++) {
        if (!active()) return { ok: false, data: null, status: 0, code: null, message: "Carga cancelada." };
        const query = new URLSearchParams({ serviceId: String(serviceId), state: "true", limit: "100", page: String(page), sortBy: "id", sortOrder: "asc" });
        const result = await apiGet<Record<K, T[]> & { pagination: Pagination }>(`/api/v1/${resource}?${query}`);
        if (!result.ok) return result;
        for (const row of result.data[key]) rows.set(row.id, row);
        if (!result.data.pagination.hasNextPage) return { ok: true, data: [...rows.values()], message: result.message };
    }
}

/** Publish a complete read only; a failed page must never look like a partial schedule. */
export async function loadServiceSchedule(serviceId: number, active: () => boolean = () => true) {
    const [weekly, dated] = await Promise.all([
        loadRows<WeeklyWindow, "workingHours">("workingHours", "workingHours", serviceId, active),
        loadRows<DatedWindow, "availabilities">("availability", "availabilities", serviceId, active)
    ]);
    if (!weekly.ok) return weekly;
    if (!dated.ok) return dated;
    return { ok: true as const, data: { weekly: weekly.data, dated: dated.data }, message: "Horario cargado." };
}
