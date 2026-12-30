import { msg } from "@/app/lib/i18n";
/** Stored as international digits without "+", the format wa.me expects. */
export const whatsappError = msg("Escribe un número de WhatsApp de 8 dígitos o, si es de otro país, con + y su código.");

/** Eight digits mean Costa Rica. Returns null for an empty field and undefined when it is not a number. */
export function whatsappDigits(value: string): string | null | undefined {
    const text = value.trim();
    if (!text) return null;
    if (!/^\+?[\d\s().-]+$/.test(text)) return undefined;
    const digits = text.replace(/\D/g, "");
    if (!text.startsWith("+") && digits.length === 8) return /^[2-9]/.test(digits) ? `506${digits}` : undefined;
    if (digits.startsWith("506")) return /^506[2-9]\d{7}$/.test(digits) ? digits : undefined;
    return text.startsWith("+") && /^[1-9]\d{7,14}$/.test(digits) ? digits : undefined;
}

export const formatWhatsapp = (digits: string) => /^506\d{8}$/.test(digits)
    ? `+506 ${digits.slice(3, 7)} ${digits.slice(7)}` : `+${digits}`;
/** No prefilled text: nothing about the account or the appointment travels in the URL. */
export const whatsappUrl = (digits: string) => `https://wa.me/${digits}`;
