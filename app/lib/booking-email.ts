import { sendEmails, type EmailOutcome } from "./email";

export type BookingEmailOutcome = EmailOutcome;

/** Call these after the commit: their result never changes the booking. */
export const sendBookingConfirmation = (id: number, recipients: string[], text: string) =>
    sendEmails(`booking-confirmation/${id}`, `Cita confirmada · Reserva #${id}`, recipients, text);
/** A cancelled booking never becomes active again, so one key per booking is enough. */
export const sendBookingCancellation = (id: number, recipients: string[], text: string) =>
    sendEmails(`booking-cancellation/${id}`, `Cita cancelada · Reserva #${id}`, recipients, text);
export const sendBookingReschedule = (id: number, noticeId: number, recipients: string[], text: string) =>
    sendEmails(`booking-reschedule/${id}/${noticeId}`, `Cita reprogramada · Reserva #${id}`, recipients, text);
