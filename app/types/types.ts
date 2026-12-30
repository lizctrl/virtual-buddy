import type { CommerceCapabilities } from "@/app/lib/commerce-types";
import type { LegalDocumentKey } from "@/app/lib/legal";

export type User = {
    capabilities?: CommerceCapabilities,
    /** Only in /auth/me: current legal texts still to accept. */
    legalPending?: LegalDocumentKey[],
    /** Only in /auth/me: seconds until the session expires. */
    sessionSeconds?: number | null,
    /** Only in /auth/me: light, dark or system; null when never chosen. */
    theme?: string | null,
    /** Only in /auth/me: es or en; null when never chosen. */
    locale?: string | null,
    id: number,
    name: string,
    email: string,
    last_name: string,
    state: boolean,
    phone: string,
}
export type Services = {
    id: string
    name: string
    catalog: number
}
export type Catalog = {
    id: string
    name: string
    business: number
}