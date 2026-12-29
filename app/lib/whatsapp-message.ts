export const whatsappTemplate = () => process.env.WHATSAPP_TEMPLATE || "recordatorio_cita";

/** Off unless it is switched on and every credential is present. */
export function whatsappRemindersEnabled() {
    return process.env.WHATSAPP_REMINDERS === "on" && !!process.env.WHATSAPP_TOKEN && !!process.env.WHATSAPP_PHONE_NUMBER_ID;
}

/**
 * accepted: WhatsApp took the message, not that it was delivered.
 * undeliverable: this person cannot receive it. unknown: no clear answer, so sending again could repeat it.
 * retry: temporary. blocked: account, template or limit problem that would also affect everyone else.
 */
export type WhatsappOutcome = { result: "accepted"; messageId: string | null }
    | { result: "undeliverable" | "unknown" | "retry" | "blocked"; code: string };

// developers.facebook.com/docs/whatsapp/cloud-api/support/error-codes
const personCodes = new Set([130403, 130497, 131021, 131026, 131049, 131050]);
const temporaryCodes = new Set([2, 131000, 131016, 131056, 133004]);

/** Template values are single-line text; a business name never breaks the message. */
const clean = (value: string) => value.replace(/\s+/g, " ").trim().slice(0, 100) || "-";

export async function sendWhatsappTemplate(phone: string, values: string[]): Promise<WhatsappOutcome> {
    const version = process.env.WHATSAPP_API_VERSION || "v27.0";
    let response: Response;
    try {
        response = await fetch(`https://graph.facebook.com/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
            method: "POST",
            headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
            body: JSON.stringify({
                messaging_product: "whatsapp", recipient_type: "individual", to: `+${phone}`, type: "template",
                template: {
                    name: whatsappTemplate(), language: { code: process.env.WHATSAPP_TEMPLATE_LANGUAGE || "es" },
                    components: [{ type: "body", parameters: values.map(value => ({ type: "text", text: clean(value) })) }]
                }
            }),
            signal: AbortSignal.timeout(5000)
        });
    } catch {
        return { result: "unknown", code: "network" };
    }
    const body = await response.json().catch(() => null) as { messages?: { id?: string }[]; error?: { code?: number } } | null;
    if (response.ok) return { result: "accepted", messageId: body?.messages?.[0]?.id ?? null };
    const code = body?.error?.code;
    if (code === undefined) return { result: response.status >= 500 ? "unknown" : "blocked", code: `http-${response.status}` };
    return { result: personCodes.has(code) ? "undeliverable" : temporaryCodes.has(code) ? "retry" : "blocked", code: String(code) };
}
