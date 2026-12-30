import { t } from "@/app/lib/i18n";
/** Para quién es una cita, quién la creó y por dónde llegó. Son tres cosas distintas y ninguna es un estado. */
export const bookingSources = {
    VIRTUAL_BUDDY: "Virtual Buddy", WHATSAPP: "WhatsApp", get PHONE() { return t("Teléfono"); }, INSTAGRAM: "Instagram",
    FACEBOOK: "Facebook", get IN_PERSON() { return t("Presencial"); }, get OTHER() { return t("Otro"); }
} as const;
export type BookingSource = keyof typeof bookingSources;
export const isBookingSource = (value: unknown): value is BookingSource => typeof value === "string" && Object.hasOwn(bookingSources, value);

export const maxInternalNote = 1000;

/** Las citas que reservó el cliente antes de guardar el origen también llegaron por la aplicación. */
export function sourceOf({ origin, bookingSource }: { origin?: string | null; bookingSource?: string | null }): BookingSource | null {
    if (isBookingSource(bookingSource)) return bookingSource;
    return origin === "CLIENT_SELF_SERVICE" ? "VIRTUAL_BUDDY" : null;
}

type Person = { user?: { name: string; last_name: string } | null; externalClient?: { name: string } | null };
/** Nombre completo del cliente, tenga cuenta o no. Vacío si la respuesta no lo trae. */
export const personName = ({ user, externalClient }: Person) => user ? `${user.name} ${user.last_name}`.trim() : externalClient?.name ?? "";

/** Un cliente con cuenta y uno externo pueden tener el mismo número. */
export const clientKey = (row: { userId?: number | null; externalClientId?: number | null }) => row.externalClientId ? `external-${row.externalClientId}` : `account-${row.userId}`;

export const plainName = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es-CR").replace(/\s+/g, " ").trim();
export const phoneDigits = (value: string | null | undefined) => (value ?? "").replace(/\D/g, "").replace(/^506(?=\d{8}$)/, "");
export const validEmail = (value: string) => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
