import { clockIcon, fireSwal, messageIcon, Swal, swalDetails } from "@/app/components/ui/swal";
import type { ApiResult } from "@/app/lib/api/client";
import { t } from "@/app/lib/i18n";
import { maxAppointmentDescription } from "@/app/lib/calendar";

/** Una sola solicitud en curso, aunque el diálogo reciba dos veces la misma acción. Los estados de `leave` cierran el diálogo
 *  para resolverse en la página; los demás errores se muestran dentro y se puede reintentar. */
export function bookingAttempt<T, Args extends unknown[]>(book: (...args: Args) => Promise<ApiResult<T>>, leave: number[]) {
    let pending: Promise<ApiResult<T> | false> | null = null;
    async function send(...args: Args) {
        Swal.resetValidationMessage();
        Swal.disableInput();
        const result = await book(...args);
        if (result.ok || leave.includes(result.status)) return result;
        Swal.enableInput();
        Swal.showValidationMessage(result.message);
        return false as const;
    }
    return (...args: Args) => pending ??= send(...args).finally(() => { pending = null; });
}

/** Pide la nota opcional y reserva. Solo `book` llama al servidor; aquí nunca se da por hecha la cita.
 *  Con éxito no espera el cierre, para enlazar con el resultado sin parpadeo. Devuelve null si la persona cancela. Un 401 o un 409 cierran el diálogo para resolverlos en la página; los demás
 *  errores se muestran dentro y conservan la nota para reintentar. */
export async function confirmBooking<T>({ draft, onDraft, book }: {
    draft: () => string; onDraft: (note: string) => void; book: (note: string) => Promise<ApiResult<T>>;
}): Promise<ApiResult<T> | null> {
    const attempt = bookingAttempt(book, [401, 409]);

    for (;;) {
        const { result: ask, closed: askClosed } = await fireSwal<ApiResult<T>>({
            stacked: true, busyText: t("Confirmando tu cita…"),
            icon: "question", iconHtml: messageIcon, customClass: { icon: "vb-swal-glyph" },
            title: t("¿Deseas agregar una nota?"), text: t("Puedes dejarle un mensaje al negocio antes de confirmar tu cita."),
            confirmButtonText: t("Sí, agregar nota"),
            showDenyButton: true, denyButtonText: t("No, confirmar"), showLoaderOnDeny: true, preDeny: () => attempt(""),
            showCancelButton: true, cancelButtonText: t("Cancelar")
        });
        if (ask.isDenied) { if (!ask.value!.ok) await askClosed; return ask.value!; }
        if (!ask.isConfirmed) return null;

        const { result: write, closed } = await fireSwal<ApiResult<T>>({
            busyText: t("Confirmando…"),
            title: t("Agrega tu nota"), text: t("El negocio recibirá tu mensaje junto con la cita."),
            input: "textarea", inputValue: draft(), inputPlaceholder: t("Ej. Es mi primera visita..."),
            inputAttributes: { "aria-label": t("Nota para el negocio (opcional)"), "aria-describedby": "booking-note-help", rows: "3", maxlength: String(maxAppointmentDescription) },
            confirmButtonText: t("Confirmar cita"), showLoaderOnConfirm: true, preConfirm: (note: string) => attempt(note),
            showCancelButton: true, cancelButtonText: t("Volver"),
            didOpen: () => {
                const field = Swal.getInput() as HTMLTextAreaElement | null;
                if (!field) return;
                const help = document.createElement("div"), advice = document.createElement("span"), count = document.createElement("span");
                help.className = "vb-swal-help";
                advice.id = "booking-note-help";
                advice.textContent = t("No incluyas información sensible, como datos de salud.");
                const update = () => { count.textContent = `${field.value.length}/${maxAppointmentDescription}`; };
                update();
                help.append(advice, count);
                field.after(help);
                field.addEventListener("input", () => { update(); onDraft(field.value); });
            }
        });
        if (write.isConfirmed) { if (!write.value!.ok) await closed; return write.value!; }
        if (write.dismiss !== Swal.DismissReason.cancel) return null;
    }
}

/** Resultado que devolvió el servidor. Se cumple con true si la persona quiere ver sus citas. */
export async function showBooked({ status, email, service, business, date, hours, place }: {
    status: string; email: "accepted" | "unconfigured" | "failed"; service: string; business: string; date: string; hours: string; place?: string;
}) {
    const confirmed = status === "confirmed";
    // La notificación dentro de la app se crea junto con la cita; el correo solo se menciona si el proveedor lo aceptó.
    const message = [
        confirmed ? t("Tu cita está confirmada.") : t("El negocio debe aprobarla. Mira su estado en Mis citas."),
        confirmed && t("Ya tienes una notificación con los detalles."),
        email === "accepted" && t("También enviamos los detalles por correo."),
        email === "failed" && t("El correo no pudo enviarse, pero tu cita quedó guardada.")
    ].filter(Boolean).join(" ");
    const content = swalDetails(message, [[t("Servicio"), service], [t("Negocio"), business], [t("Fecha"), date], [t("Hora"), hours], [t("Lugar"), place]]);
    const { result, closed } = await fireSwal({
        ...(confirmed ? { icon: "success" as const } : { icon: "info" as const, iconHtml: clockIcon, customClass: { icon: "vb-swal-glyph" } }),
        title: confirmed ? t("¡Cita agendada correctamente!") : t("Tu cita está pendiente de confirmación"),
        html: content, confirmButtonText: t("Entendido"), showCancelButton: true, cancelButtonText: t("Ver mis citas")
    });
    await closed;
    return result.dismiss === Swal.DismissReason.cancel;
}

/** Si la página se va, el diálogo se va con ella. */
export function closeBookingSwal() { if (Swal.isVisible()) Swal.close(); }
