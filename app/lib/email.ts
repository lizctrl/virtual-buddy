import { prisma } from "./db";
import { isLocale, type Locale } from "./i18n";
import { inLocale } from "./i18n/server";

/** "accepted" means the provider took the message, not that it was delivered. */
export type EmailOutcome = "accepted" | "unconfigured" | "failed";

export const emailConfigured = () => !!process.env.RESEND_API_KEY && !!process.env.BOOKING_EMAIL_FROM;

/** The language each account chose. Without one, or if it cannot be read, Spanish: a saved booking never fails because of this. */
async function languages(emails: string[]) {
    const rows = await prisma.user.findMany({ where: { email: { in: emails } }, select: { email: true, locale: true } })
        .catch(() => { console.error("Email language lookup failed"); return []; });
    const chosen = new Map(rows.map(row => [row.email, row.locale]));
    return (email: string): Locale => { const locale = chosen.get(email); return isLocale(locale) ? locale : "es"; };
}

/** One private copy per recipient, in their own language: `write` runs once for each and uses `t`. The key makes the retry safe and is logged: never put a secret in it. */
export async function sendEmails(idempotencyKey: string, recipients: string[], write: () => { subject: string; text: string }): Promise<EmailOutcome> {
    const key = process.env.RESEND_API_KEY;
    const from = process.env.BOOKING_EMAIL_FROM;
    if (!key || !from) return "unconfigured";

    const emails = [...new Set(recipients)], localeOf = await languages(emails);
    const messages = emails.map(email => ({ from, to: [email], ...inLocale(localeOf(email), write) }));
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const result = await fetch("https://api.resend.com/emails/batch", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${key}`,
                    "Content-Type": "application/json",
                    "Idempotency-Key": idempotencyKey
                },
                body: JSON.stringify(messages),
                signal: AbortSignal.timeout(3500)
            });
            if (result.ok) return "accepted";
            console.error("Email rejected", { idempotencyKey, status: result.status });
            if (result.status < 500) break;
        } catch {
            console.error("Email request failed", { idempotencyKey });
        }
    }
    return "failed";
}
