/** "accepted" means the provider took the message, not that it was delivered. */
export type BookingEmailOutcome = "accepted" | "unconfigured" | "failed";

export const sendBookingConfirmation = (id: number, recipients: string[], text: string) =>
    sendBookingEmail("booking-confirmation", "Cita confirmada", id, recipients, text);
/** A cancelled booking never becomes active again, so one key per booking is enough. */
export const sendBookingCancellation = (id: number, recipients: string[], text: string) =>
    sendBookingEmail("booking-cancellation", "Cita cancelada", id, recipients, text);

/** Call it after the commit: its result never changes the booking. */
async function sendBookingEmail(
    event: string,
    subject: string,
    id: number,
    recipients: string[],
    text: string
): Promise<BookingEmailOutcome> {
    const key = process.env.RESEND_API_KEY;
    const from = process.env.BOOKING_EMAIL_FROM;
    if (!key || !from) return "unconfigured";

    const messages = [...new Set(recipients)].map(email => ({
        from,
        to: [email],
        subject: `${subject} · Reserva #${id}`,
        text
    }));

    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const result = await fetch("https://api.resend.com/emails/batch", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${key}`,
                    "Content-Type": "application/json",
                    "Idempotency-Key": `${event}/${id}`
                },
                body: JSON.stringify(messages),
                signal: AbortSignal.timeout(3500)
            });
            if (result.ok) return "accepted";
            console.error("Booking email rejected", { id, status: result.status });
            if (result.status < 500) break;
        } catch {
            console.error("Booking email request failed", { id });
        }
    }
    return "failed";
}
