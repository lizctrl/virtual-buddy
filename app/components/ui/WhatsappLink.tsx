import { formatWhatsapp, whatsappUrl } from "@/app/lib/whatsapp";

export default function WhatsappLink({ number, business }: { number: string; business: string }) {
    return (
        <a href={whatsappUrl(number)} target="_blank" rel="noopener noreferrer"
            aria-label={`Escribir a ${business} por WhatsApp, ${formatWhatsapp(number)} (se abre en otra pestaña)`}
            className="inline-flex min-h-11 max-w-full items-center rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
            <span className="min-w-0 break-words">WhatsApp · {formatWhatsapp(number)}</span>
        </a>
    );
}
