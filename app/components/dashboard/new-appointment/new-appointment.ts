import type { BookingSource } from "@/app/lib/appointment-client";
import { plainName, validEmail } from "@/app/lib/appointment-client";
import { calendarDate, calendarInstant } from "@/app/lib/calendar";
import type { BookingSlot } from "@/app/lib/flexible-schedule";
import type { BookingEmailOutcome } from "@/app/lib/booking-email";
import { t } from "@/app/lib/i18n";
import { clockTime } from "../agenda-events";

export type AccountClient = { type: "account"; id?: number; name: string; email: string };
export type ExternalClientChoice = { type: "external"; id: number; name: string; phone?: string | null; email?: string | null };
export type ChosenClient = AccountClient | ExternalClientChoice;

/** Con qué se abre el panel. Los minutos se cuentan desde la medianoche de Costa Rica; `end` solo existe al arrastrar. */
export interface AppointmentStart { day?: string; start?: number; end?: number; client?: ChosenClient }

export interface AppointmentDraft {
    type: "account" | "external"; client: ChosenClient | null; name: string; phone: string; email: string;
    slot: BookingSlot | null; source: BookingSource | ""; note: string; notify: boolean;
}
export type CreatedAppointment = { appointment: { id: number; dueDate: string; endsAt: string | null; status: string }; notified: boolean; email: BookingEmailOutcome | null };

const minuteOf = (instant: string, day: string) => (+new Date(instant) - +calendarInstant(day, "00:00")) / 60_000;
const spoken = (day: string, minutes: number) => clockTime.format(+calendarInstant(day, "00:00") + minutes * 60_000);

/**
 * Busca un horario publicado para la hora o el período que se tocó en la agenda. Nunca inventa uno:
 * si no hay, explica por qué y deja elegir.
 */
export function slotFor(slots: BookingSlot[], { day, start, end }: AppointmentStart): { slot: BookingSlot | null; notice: string } {
    if (!day || start === undefined) return { slot: null, notice: "" };
    const ofDay = slots.filter(slot => calendarDate(new Date(slot.startsAt)) === day);
    if (!ofDay.length) return { slot: null, notice: t("Ese día no tiene horas libres para este servicio. Elige otra fecha.") };
    if (end !== undefined) {
        const inside = ofDay.find(slot => minuteOf(slot.startsAt, day) >= start && minuteOf(slot.endsAt, day) <= end);
        if (inside) return { slot: inside, notice: "" };
        return { slot: null, notice: t("Este servicio no cabe entre {day} y {day2}. Elige otra hora.", { day: spoken(day, start), day2: spoken(day, end) }) };
    }
    const at = ofDay.find(slot => minuteOf(slot.startsAt, day) === start)
        // Se tocó media hora de la agenda: sirve la primera cita que empieza dentro de ella.
        ?? ofDay.find(slot => minuteOf(slot.startsAt, day) > start && minuteOf(slot.startsAt, day) < start + 30);
    return at ? { slot: at, notice: "" } : { slot: null, notice: t("A las {day} no hay espacio para este servicio. Elige otra hora.", { day: spoken(day, start) }) };
}

/** Al cambiar de servicio o actualizar las horas, conserva la hora elegida solo si sigue libre. */
export const sameSlot = (slots: BookingSlot[], slot: BookingSlot | null) =>
    slot && (slots.find(item => item.startsAt === slot.startsAt && item.venue?.id === slot.venue?.id) ?? null);

const phoneOk = (phone: string) => !phone.trim() || (phone.replace(/\D/g, "").length >= 7 && /^[+\d][\d\s().-]*$/.test(phone.trim()));
/** Los datos de contacto son opcionales; si se escriben, deben servir. */
export const contactErrors = ({ phone, email }: Pick<AppointmentDraft, "phone" | "email">) => ({
    phone: phoneOk(phone) ? "" : t("Revisa el teléfono."), email: !email.trim() || validEmail(email.trim()) ? "" : t("Revisa el correo.")
});

/** Lo que falta para poder agendar, en el orden del formulario. */
export function missingFields(draft: AppointmentDraft, serviceId: number | null): string[] {
    const missing: string[] = [];
    if (!draft.client) {
        if (draft.type === "account") missing.push(t("el cliente"));
        else {
            if (!draft.name.trim()) missing.push(t("el nombre del cliente"));
            const { phone, email } = contactErrors(draft);
            if (phone) missing.push(t("corregir el teléfono"));
            if (email) missing.push(t("corregir el correo"));
        }
    }
    if (!serviceId) missing.push(t("el servicio"));
    if (!draft.slot) missing.push(t("la hora"));
    return missing;
}

export function appointmentBody(draft: AppointmentDraft, serviceId: number) {
    const { client, slot } = draft;
    return {
        serviceId, dueDate: slot!.startsAt, ...(slot!.id !== null && { slotId: slot!.id }), ...(slot!.venue && { venueId: slot!.venue.id }),
        client: client?.type === "account" ? { type: "account", ...(client.id ? { userId: client.id } : { email: client.email }) }
            : client ? { type: "external", id: client.id }
            : { type: "external", name: draft.name.trim(), ...(draft.phone.trim() && { phone: draft.phone.trim() }), ...(draft.email.trim() && { email: draft.email.trim() }) },
        ...(draft.source && { source: draft.source }), ...(draft.note.trim() && { internalNote: draft.note.trim() }),
        ...(draft.type === "account" && { notify: draft.notify })
    };
}

/** Las últimas personas distintas con cita, de la más reciente a la más antigua. */
export function recentAccounts<T extends { id: number; block: unknown }>(clients: T[], recent: (number | null)[], limit = 3) {
    return [...new Set(recent)].flatMap(id => clients.find(client => client.id === id && !client.block) ?? []).slice(0, limit);
}

/** Cada palabra debe estar en el nombre o el correo, sin importar tildes. */
export function searchPeople<T extends { email?: string | null }>(people: T[], nameOf: (person: T) => string, query: string) {
    const words = plainName(query).split(" ").filter(Boolean);
    return people.filter(person => { const text = plainName(`${nameOf(person)} ${person.email ?? ""}`); return words.every(word => text.includes(word)); });
}
