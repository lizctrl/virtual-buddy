import { commerceBusinessWhere } from "./commerce";
import type { Prisma } from "@prisma/client";
import type { BusinessCoverFields } from "./business-cover";
import { businessLocation } from "./costa-rica-locations";

// Listed publicly only while the business and its owner's account are active.
export function publicBusinessWhere(): Prisma.BusinessWhereInput { return { state: true, owner: { state: true }, AND: [commerceBusinessWhere()] }; }

export const publicBusinessSelect = {
    id: true,
    name: true,
    description: true,
    cantonCode: true,
    coverColor: true,
    coverArt: true,
    tagline: true,
    logoVersion: true,
    owner: { select: { state: true } },
    catalogs: {
        where: { state: true },
        orderBy: [{ name: "asc" }, { id: "asc" }],
        select: {
            id: true,
            name: true,
            services: {
                where: { state: true },
                orderBy: [{ name: "asc" }, { id: "asc" }],
                select: { id: true, name: true, durationMinutes: true, priceAmount: true, currency: true }
            }
        }
    }
} satisfies Prisma.BusinessSelect;

export function publicBusiness({ owner, cantonCode, ...business }: Prisma.BusinessGetPayload<{ select: typeof publicBusinessSelect }>) {
    // The price is already public on the booking page. It travels as text so no decimal is rounded.
    const catalogs = business.catalogs.map(catalog => ({
        ...catalog, services: catalog.services.map(service => ({ ...service, priceAmount: service.priceAmount?.toString() ?? null }))
    }));
    return { ...business, catalogs, location: businessLocation(cantonCode), acceptsBookings: owner?.state === true && business.catalogs.some(catalog => catalog.services.length > 0) };
}

/** The contact comes only from the business detail, never from the directory list. */
export type PublicBusiness = Omit<ReturnType<typeof publicBusiness>, keyof BusinessCoverFields> & BusinessCoverFields & { whatsapp?: string | null };
