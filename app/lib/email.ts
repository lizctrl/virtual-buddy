/** "accepted" means the provider took the message, not that it was delivered. */
export type EmailOutcome = "accepted" | "unconfigured" | "failed";

export const emailConfigured = () => !!process.env.RESEND_API_KEY && !!process.env.BOOKING_EMAIL_FROM;

/** One private copy per recipient. The key makes the retry safe and is logged: never put a secret in it. */
export async function sendEmails(idempotencyKey: string, subject: string, recipients: string[], text: string): Promise<EmailOutcome> {
    const key = process.env.RESEND_API_KEY;
    const from = process.env.BOOKING_EMAIL_FROM;
    if (!key || !from) return "unconfigured";

    const messages = [...new Set(recipients)].map(email => ({ from, to: [email], subject, text }));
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
