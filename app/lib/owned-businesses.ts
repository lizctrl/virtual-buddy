import type { BusinessBannerFields, BusinessCoverFields } from "./business-cover";
import { apiGet, type ApiResult, type Pagination } from "./api/client";

export interface OwnedBusiness extends BusinessCoverFields, BusinessBannerFields {
    id: number;
    name: string;
    description: string;
    cantonCode: number | null;
    whatsapp?: string | null;
    ownerId: number | null;
    state: boolean;
}

/** Search only the already-authorized list; never infer ownership from a match. */
export function filterOwnedBusinesses(businesses: readonly OwnedBusiness[], search: string) {
    const normalize = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es-CR");
    const words = normalize(search).trim().split(/\s+/).filter(Boolean);
    return businesses.filter(business => {
        const text = normalize(`${business.name} ${business.description}`);
        return words.every(word => text.includes(word));
    });
}

/** Publish one complete authorized list; a failed page must not erase selection. */
export async function loadOwnedBusinesses(userId: number, isCurrent = () => true): Promise<ApiResult<OwnedBusiness[]> | null> {
    const businesses = new Map<number, OwnedBusiness>();
    for (let page = 1; ; page++) {
        if (!isCurrent()) return null;
        const params = new URLSearchParams({ ownerId: String(userId), state: "true", limit: "100", page: String(page), sortBy: "id", sortOrder: "asc" });
        const result = await apiGet<{ businesses: OwnedBusiness[]; pagination: Pagination }>(`/api/v1/business?${params}`);
        if (!isCurrent()) return null;
        if (!result.ok) return result;
        for (const business of result.data.businesses) businesses.set(business.id, business);
        if (!result.data.pagination.hasNextPage) return { ok: true, data: [...businesses.values()], message: result.message };
    }
}
