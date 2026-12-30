import { apiGet } from "@/app/lib/api/client";

export interface KnownClient { id: number; name: string; last_name: string; email: string; block: { reason: string | null } | null }
export interface ExternalPerson { id: number; name: string; phone: string | null; email: string | null }
export type BusinessPeople = { clients: KnownClient[]; external: ExternalPerson[] };

export const loadPeople = (businessId: number) => apiGet<BusinessPeople>(`/api/v1/business/${businessId}/clients`);
