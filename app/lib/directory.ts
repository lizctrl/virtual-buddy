import { apiGet } from "./api/client";
import type { PublicBusiness } from "./public-business";

function normalize(value: string) {
    return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es-CR");
}

const words = (search: string) => normalize(search).trim().split(/\s+/).filter(Boolean);

function matches(query: string[], ...fields: string[]) {
    if (!query.length) return true;
    const text = normalize(fields.join(" "));
    return query.every(word => text.includes(word));
}

/** Todas las palabras de la búsqueda están en alguno de los textos, sin importar tildes ni mayúsculas. */
export function matchesSearch(search: string, ...fields: string[]) {
    return matches(words(search), ...fields);
}

export async function loadDirectory() {
    const businesses: PublicBusiness[] = [];
    for (let page = 1; ; page++) {
        const result = await apiGet<{ businesses: PublicBusiness[]; hasNextPage: boolean }>(
            `/api/v1/directory?limit=100&page=${page}`
        );
        if (!result.ok) return result;
        businesses.push(...result.data.businesses);
        if (!result.data.hasNextPage) return { ok: true as const, data: businesses };
    }
}

export function filterDirectory(businesses: PublicBusiness[], search: string, provinceCode = 0, cantonCode = 0) {
    const query = words(search);
    const local = businesses.filter(business =>
        (!provinceCode || business.location?.provinceCode === provinceCode) &&
        (!cantonCode || business.location?.cantonCode === cantonCode)
    );
    return {
        businesses: local.filter(business => matches(query, business.name, business.description,
            business.location?.canton ?? "", business.location?.province ?? "",
            ...business.catalogs.flatMap(catalog => [catalog.name, ...catalog.services.map(service => service.name)]))),
        services: local.flatMap(business => business.acceptsBookings
            ? business.catalogs.flatMap(catalog => catalog.services
                .filter(service => matches(query, business.name, business.description,
                    business.location?.canton ?? "", business.location?.province ?? "", catalog.name, service.name))
                .map(service => ({ ...service, business, catalogName: catalog.name })))
            : [])
    };
}
