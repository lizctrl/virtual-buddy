import { bookingAttempt, swalDetails } from "@/app/components/calendar/booking-swal";
import { fireSwal, Swal } from "@/app/components/ui/swal";
import type { ApiResult } from "@/app/lib/api/client";
import type { CreatedAppointment } from "./new-appointment";

export interface AppointmentSummary { client: string; service: string; date: string; hours: string; duration: string; place?: string; source?: string }
const rows = ({ client, service, date, hours, duration, place, source }: AppointmentSummary): [string, string | undefined][] =>
    [["Cliente", client], ["Servicio", service], ["Fecha", date], ["Hora", hours], ["Duración", duration], ["Lugar", place], ["Origen", source]];

/** Resumen antes de guardar. Null: la persona volvió al formulario. Un conflicto cierra el diálogo para elegir otra hora. */
export async function confirmAppointment({ summary, notice, save }: { summary: AppointmentSummary; notice: string; save: () => Promise<ApiResult<CreatedAppointment>> }) {
    const attempt = bookingAttempt(save, [401, 403, 404, 409]);
    const { result, closed } = await fireSwal<ApiResult<CreatedAppointment>>({
        busyText: "Agendando…", title: "¿Agendar esta cita?", html: swalDetails(notice, rows(summary)),
        confirmButtonText: "Agendar cita", showLoaderOnConfirm: true, preConfirm: () => attempt(),
        showCancelButton: true, cancelButtonText: "Volver"
    });
    if (!result.isConfirmed) return null;
    if (!result.value!.ok) await closed;
    return result.value!;
}

/** Solo con la respuesta del servidor. Se cumple con true si quiere ver la cita. */
export async function showAppointmentCreated(summary: AppointmentSummary, { notified, email }: CreatedAppointment) {
    const message = ["La cita se ha agregado a la agenda de tu negocio.", notified && "El cliente ha recibido una notificación.",
        email === "accepted" && "También le enviamos un correo.", email === "failed" && "El correo no pudo enviarse."].filter(Boolean).join(" ");
    const { result, closed } = await fireSwal({
        icon: "success", title: "¡Cita agendada correctamente!", html: swalDetails(message, rows(summary)),
        confirmButtonText: "Entendido", showCancelButton: true, cancelButtonText: "Ver cita"
    });
    await closed;
    return result.dismiss === Swal.DismissReason.cancel;
}
