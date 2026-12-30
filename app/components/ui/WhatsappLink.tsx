import AppIcon from "./AppIcon";
import { t } from "@/app/lib/i18n";
import { formatWhatsapp, whatsappDigits, whatsappUrl } from "@/app/lib/whatsapp";

export default function WhatsappLink({ number, business }: { number: string; business: string }) {
    return (
        <a href={whatsappUrl(number)} target="_blank" rel="noopener noreferrer"
            aria-label={t("Escribir a {business} por WhatsApp, {number} (se abre en otra pestaña)", { business, number: formatWhatsapp(number) })}
            className="inline-flex min-h-11 max-w-full items-center rounded-lg border border-success-300 bg-success-50 px-3 py-2 text-sm font-semibold text-success-900 hover:bg-success-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success-700">
            <span className="min-w-0 break-words">WhatsApp · {formatWhatsapp(number)}</span>
        </a>
    );
}

/** For the owner: the number opens an empty WhatsApp chat, or a call when it is not a full number. */
export function ClientPhone({ phone, name, className }: { phone: string; name: string; className: string }) {
    const digits = whatsappDigits(phone);
    if (!digits) return <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={className}><AppIcon name="phone" className="size-4 shrink-0" />{phone}</a>;
    return (
        <a href={whatsappUrl(digits)} target="_blank" rel="noopener noreferrer" title={t("Escribir por WhatsApp")}
            aria-label={t("{phone}, escribir a {name} por WhatsApp (se abre en otra pestaña)", { phone, name })} className={className}>
            <AppIcon name="message" className="size-4 shrink-0 text-success-700" />{phone}
        </a>
    );
}
