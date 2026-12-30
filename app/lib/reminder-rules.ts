import { msg } from "@/app/lib/i18n";
/** Reminders go out this many hours before the appointment. */
export const reminderHours = 24;
/** Messages included per business and calendar month in Costa Rica. */
export const reminderMonthlyLimit = 500;
/** Change it whenever `reminderConsentText` changes: each acceptance records which text was shown. */
export const reminderConsentVersion = "2026-12-29.1";
export const reminderConsentText = msg("Acepto que Virtual Buddy me envíe por WhatsApp un recordatorio un día antes de cada cita.");

export interface ReminderPreference {
    /** False while the feature is off: nothing is offered to the person. */
    available: boolean;
    active: boolean;
    /** Readable number the reminders go to; null when the account has no valid one. */
    phone: string | null;
}
