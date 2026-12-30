import { bookingAttempt } from "@/app/components/calendar/booking-swal";
import { fireSwal, Swal, swalDetails } from "@/app/components/ui/swal";
import type { ApiResult } from "@/app/lib/api/client";
import { t } from "@/app/lib/i18n";
import type { CreatedAppointment } from "./new-appointment";

export interface AppointmentSummary { client: string; service: string; date: string; hours: string; duration: string; place?: string; source?: string }
const rows = ({ client, service, date, hours, duration, place, source }: AppointmentSummary): [string, string | undefined][] =>
    [[t("Cliente"), client], [t("Servicio"), service], [t("Fecha"), date], [t("Hora"), hours], [t("Duración"), duration], [t("Lugar"), place], [t("Origen"), source]];

/** Resumen antes de guardar. Null: la persona volvió al formulario. Un conflicto cierra el diálogo para elegir otra hora. */
export async function confirmAppointment({ summary, notice, save }: { summary: AppointmentSummary; notice: string; save: () => Promise<ApiResult<CreatedAppointment>> }) {
    const attempt = bookingAttempt(save, [401, 403, 404, 409]);
    const { result, closed } = await fireSwal<ApiResult<CreatedAppointment>>({
        busyText: t("Agendando…"), title: t("¿Agendar esta cita?"), html: swalDetails(notice, rows(summary)),
        confirmButtonText: t("Agendar cita"), showLoaderOnConfirm: true, preConfirm: () => attempt(),
        showCancelButton: true, cancelButtonText: t("Volver")
    });
    if (!result.isConfirmed) return null;
    if (!result.value!.ok) await closed;
    return result.value!;
}

/** Solo con la respuesta del servidor. Se cumple con true si quiere ver la cita. */
export async function showAppointmentCreated(summary: AppointmentSummary, { notified, email }: CreatedAppointment) {
    const message = [t("La cita se ha agregado a la agenda de tu negocio."), notified && t("El cliente ha recibido una notificación."),
        email === "accepted" && t("También le enviamos un correo."), email === "failed" && t("El correo no pudo enviarse.")].filter(Boolean).join(" ");
    const { result, closed } = await fireSwal({
        icon: "success", title: t("¡Cita agendada correctamente!"), html: swalDetails(message, rows(summary)),
        confirmButtonText: t("Entendido"), showCancelButton: true, cancelButtonText: t("Ver cita")
    });
    await closed;
    return result.dismiss === Swal.DismissReason.cancel;
}
