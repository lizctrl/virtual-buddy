import { sendEmails, type EmailOutcome } from "./email";
import { t } from "./i18n";

export type BookingEmailOutcome = EmailOutcome;

const message = (id: number, subject: string, text: string) => ({ subject, text: `${text}\n${t("Reserva #{id}", { id })}` });

/** Call these after the commit: their result never changes the booking. `write` uses `t`, once per recipient's language. */
export const sendBookingConfirmation = (id: number, recipients: string[], write: () => string) =>
    sendEmails(`booking-confirmation/${id}`, recipients, () => message(id, t("Cita confirmada · Reserva #{id}", { id }), write()));
/** A cancelled booking never becomes active again, so one key per booking is enough. */
export const sendBookingCancellation = (id: number, recipients: string[], write: () => string) =>
    sendEmails(`booking-cancellation/${id}`, recipients, () => message(id, t("Cita cancelada · Reserva #{id}", { id }), write()));
export const sendBookingReschedule = (id: number, noticeId: number, recipients: string[], write: () => string) =>
    sendEmails(`booking-reschedule/${id}/${noticeId}`, recipients, () => message(id, t("Cita reprogramada · Reserva #{id}", { id }), write()));
