import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import { bookingSources, sourceOf, type BookingSource } from "@/app/lib/appointment-client";

export const sourceIcons: Record<BookingSource, AppIconName> = {
    VIRTUAL_BUDDY: "app", WHATSAPP: "message", PHONE: "phone", INSTAGRAM: "instagram", FACEBOOK: "facebook", IN_PERSON: "business", OTHER: "other"
};

/** Por dónde llegó la cita: un icono pequeño, sin color propio para no confundirlo con el estado. */
export function SourceIcon({ row, className = "size-3.5" }: { row: { origin?: string | null; bookingSource?: string | null }; className?: string }) {
    const source = sourceOf(row);
    return source && <span title={bookingSources[source]} className="inline-flex shrink-0 opacity-70"><AppIcon name={sourceIcons[source]} className={className} /><span className="sr-only">, por {bookingSources[source]}</span></span>;
}

export function ClientKind({ external }: { external: boolean }) {
    return <span className="text-xs font-medium text-muted">{external ? "Cliente externo" : "Usuario de Virtual Buddy"}</span>;
}
