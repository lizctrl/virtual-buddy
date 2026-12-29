import { clockIcon, fireSwal, messageIcon, Swal } from "@/app/components/ui/swal";
import type { ApiResult } from "@/app/lib/api/client";
import { maxAppointmentDescription } from "@/app/lib/calendar";

/** Pide la nota opcional y reserva. Solo `book` llama al servidor; aquí nunca se da por hecha la cita.
 *  Con éxito no espera el cierre, para enlazar con el resultado sin parpadeo. Devuelve null si la persona cancela. Un 401 o un 409 cierran el diálogo para resolverlos en la página; los demás
 *  errores se muestran dentro y conservan la nota para reintentar. */
export async function confirmBooking<T>({ draft, onDraft, book }: {
    draft: () => string; onDraft: (note: string) => void; book: (note: string) => Promise<ApiResult<T>>;
}): Promise<ApiResult<T> | null> {
    // Una sola solicitud en curso, aunque el diálogo reciba dos veces la misma acción.
    let pending: Promise<ApiResult<T> | false> | null = null;
    const attempt = (note: string) => pending ??= send(note).finally(() => { pending = null; });
    async function send(note: string) {
        Swal.resetValidationMessage();
        Swal.disableInput();
        const result = await book(note);
        if (result.ok || result.status === 401 || result.status === 409) return result;
        Swal.enableInput();
        Swal.showValidationMessage(result.message);
        return false;
    }

    for (;;) {
        const { result: ask, closed: askClosed } = await fireSwal<ApiResult<T>>({
            stacked: true, busyText: "Confirmando tu cita…",
            icon: "question", iconHtml: messageIcon, customClass: { icon: "vb-swal-glyph" },
            title: "¿Deseas agregar una nota?", text: "Puedes dejarle un mensaje al negocio antes de confirmar tu cita.",
            confirmButtonText: "Sí, agregar nota",
            showDenyButton: true, denyButtonText: "No, confirmar", showLoaderOnDeny: true, preDeny: () => attempt(""),
            showCancelButton: true, cancelButtonText: "Cancelar"
        });
        if (ask.isDenied) { if (!ask.value!.ok) await askClosed; return ask.value!; }
        if (!ask.isConfirmed) return null;

        const { result: write, closed } = await fireSwal<ApiResult<T>>({
            busyText: "Confirmando…",
            title: "Agrega tu nota", text: "El negocio recibirá tu mensaje junto con la cita.",
            input: "textarea", inputValue: draft(), inputPlaceholder: "Ej. Es mi primera visita...",
            inputAttributes: { "aria-label": "Nota para el negocio (opcional)", "aria-describedby": "booking-note-help", rows: "3", maxlength: String(maxAppointmentDescription) },
            confirmButtonText: "Confirmar cita", showLoaderOnConfirm: true, preConfirm: (note: string) => attempt(note),
            showCancelButton: true, cancelButtonText: "Volver",
            didOpen: () => {
                const field = Swal.getInput() as HTMLTextAreaElement | null;
                if (!field) return;
                const help = document.createElement("div"), advice = document.createElement("span"), count = document.createElement("span");
                help.className = "vb-swal-help";
                advice.id = "booking-note-help";
                advice.textContent = "No incluyas información sensible, como datos de salud.";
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
    const content = document.createElement("div"), message = document.createElement("p"), details = document.createElement("dl");
    // La notificación dentro de la app se crea junto con la cita; el correo solo se menciona si el proveedor lo aceptó.
    message.textContent = [
        confirmed ? "Tu cita está confirmada." : "El negocio debe aprobarla. Mira su estado en Mis citas.",
        confirmed && "Ya tienes una notificación con los detalles.",
        email === "accepted" && "También enviamos los detalles por correo.",
        email === "failed" && "El correo no pudo enviarse, pero tu cita quedó guardada."
    ].filter(Boolean).join(" ");
    details.className = "vb-swal-details";
    for (const [label, value] of [["Servicio", service], ["Negocio", business], ["Fecha", date], ["Hora", hours], ["Lugar", place]]) {
        if (!value) continue;
        const row = document.createElement("div"), term = document.createElement("dt"), data = document.createElement("dd");
        term.textContent = label!;
        data.textContent = value;
        row.append(term, data);
        details.append(row);
    }
    content.append(message, details);
    const { result, closed } = await fireSwal({
        ...(confirmed ? { icon: "success" as const } : { icon: "info" as const, iconHtml: clockIcon, customClass: { icon: "vb-swal-glyph" } }),
        title: confirmed ? "¡Cita agendada correctamente!" : "Tu cita está pendiente de confirmación",
        html: content, confirmButtonText: "Entendido", showCancelButton: true, cancelButtonText: "Ver mis citas"
    });
    await closed;
    return result.dismiss === Swal.DismissReason.cancel;
}

/** Si la página se va, el diálogo se va con ella. */
export function closeBookingSwal() { if (Swal.isVisible()) Swal.close(); }
