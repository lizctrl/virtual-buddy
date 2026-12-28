import { apiPut } from "@/app/lib/api/client";
import type { BookingEmailOutcome } from "@/app/lib/booking-email";
import type { BookingSlot } from "@/app/lib/flexible-schedule";
import type { Appointment, AppointmentChange } from "./agenda-events";

export type StatusResult = { appointment: { status: string }; email?: BookingEmailOutcome };

/** Owner request. A new slot keeps the status: moving a booking never confirms it by itself. */
export function saveAppointmentChange(appointment: Appointment, status: string, { slot, reason }: AppointmentChange = {}) {
    return apiPut<StatusResult>(`/api/v1/appointment/${appointment.id}`, {
        ...(slot ? { dueDate: slot.startsAt, ...(slot.id !== null && { slotId: slot.id }) } : { status }),
        ...(reason && { reason })
    });
}

export function applyAppointmentChange(appointment: Appointment, status: string, slot?: BookingSlot): Appointment {
    return slot ? { ...appointment, status, dueDate: slot.startsAt, endsAt: slot.endsAt, venue: slot.venue, flexibleSlotId: slot.id, session: null }
        : { ...appointment, status };
}
