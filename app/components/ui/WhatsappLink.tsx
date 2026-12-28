import AppIcon from "./AppIcon";
import { formatWhatsapp, whatsappDigits, whatsappUrl } from "@/app/lib/whatsapp";

export default function WhatsappLink({ number, business }: { number: string; business: string }) {
    return (
        <a href={whatsappUrl(number)} target="_blank" rel="noopener noreferrer"
            aria-label={`Escribir a ${business} por WhatsApp, ${formatWhatsapp(number)} (se abre en otra pestaña)`}
            className="inline-flex min-h-11 max-w-full items-center rounded-lg border border-success-300 bg-success-50 px-3 py-2 text-sm font-semibold text-success-900 hover:bg-success-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success-700">
            <span className="min-w-0 break-words">WhatsApp · {formatWhatsapp(number)}</span>
        </a>
    );
}

/** For the owner: opens an empty chat with a client. Nothing shows when the phone is not a full number. */
export function ClientWhatsapp({ phone, name, className = "" }: { phone?: string | null; name: string; className?: string }) {
    const digits = whatsappDigits(phone ?? "");
    if (!digits) return null;
    return (
        <a href={whatsappUrl(digits)} target="_blank" rel="noopener noreferrer"
            aria-label={`WhatsApp: escribir a ${name}, ${formatWhatsapp(digits)} (se abre en otra pestaña)`}
            className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-control border border-success-300 bg-success-50 px-3 text-sm font-semibold text-success-900 hover:bg-success-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success-700 max-[360px]:px-2 ${className}`}>
            <AppIcon name="message" className="size-4 max-[360px]:hidden" />WhatsApp
        </a>
    );
}
