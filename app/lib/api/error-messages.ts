import { t } from "@/app/lib/i18n";
import type { ApiResponseCode } from "./responses";

/** Shared by the register route and the form, which returns to the email when it reads this. */
export const emailTaken = "Ya existe una cuenta con ese correo.";

/** Reviewed public Spanish messages. Unknown server text is never rendered verbatim.
 * Keep backend messages unchanged: this is presentation in the shared API client.
 */
const publicMessages = new Set([
    "Cita no encontrada.",
    "Notificación no encontrada.",
    "Revisa las notificaciones elegidas.",
    "Revisa los filtros de tus notificaciones.",
    "Negocio no encontrado.",
    "Servicio no encontrado.",
    "Este servicio tiene citas próximas. Cancélalas o espera a que pasen antes de eliminarlo.",
    "Escribe el nombre del servicio.",
    "Bloqueo no encontrado.",
    "Disponibilidad no encontrada.",
    "Emprendimiento no encontrado.",
    "Cliente del negocio no encontrado.",
    "Disponibilidad inválida.",
    "Hay turnos de este lugar que se cruzan con tu agenda. Elimina los horarios en conflicto antes de reactivarlo.",
    "Lugar no encontrado.",
    "Rango de fechas inválido.",
    "Servicio o lugar no encontrado.",
    "Servicio, lugar o disponibilidad no encontrados.",
    "Revisa las horas: el cierre va después de la apertura y debe alcanzar para tus servicios, antes y después del descanso.",
    "Cancela las reservas explícitamente antes de eliminar la disponibilidad.",
    "Esta disponibilidad tiene reservas. Cancélalas explícitamente antes de modificarla.",
    "Este lugar tiene reservas vigentes. Conserva sus datos hasta que finalicen o se cancelen.",
    "Divide esta configuración en grupos de menos fechas.",
    "Revisa el nombre, la dirección y la información del lugar.",
    "Revisa el servicio, lugar, fechas y horas.",
    "Revisa las horas de cada día.",
    "Revisa que los turnos no se crucen y que quepan en el horario del día.",
    "Selecciona días, servicios y lugar.",
    "Selecciona fechas y horarios futuros.",
    "Acepta la política de privacidad y las condiciones de uso vigentes. Si ya las aceptaste, recarga la página.",
    "Escribe un número de WhatsApp de 8 dígitos o, si es de otro país, con + y su código.",
    "Elige opciones de la lista y una frase de hasta 80 caracteres.",
    "Elige una imagen JPG, PNG o WebP.",
    "Imagen no encontrada.",
    "La imagen optimizada admite hasta 1 MB.",
    "La imagen optimizada admite hasta 2 MB.",
    "Revisa las tarjetas, el orden y el color elegidos.",
    "Negocio no autorizado.",
    "La cita ya empezó y no se puede cancelar. Comunícate con el negocio.",
    "Bloqueo inválido.",
    "Catálogo no encontrado.",
    "Cita, estado u horario inválido.",
    "Correo o contraseña incorrectos.",
    "Demasiados parámetros.",
    "Duración inválida.",
    "Día u horario inválido.",
    "El JSON admite hasta 64 KiB.",
    "El bloqueo debe terminar después de su inicio y de la hora actual.",
    "El nombre admite hasta 100 caracteres.",
    "Emprendimiento inválido.",
    "Envía un objeto JSON válido.",
    "Envía un objeto JSON.",
    "Escribe el nombre y la descripción del negocio.",
    "Escribe tu nombre.",
    "Escribe un correo y una contraseña válidos.",
    "Escribe un correo válido.",
    "Escribe una contraseña de entre 8 y 100 caracteres.",
    "El enlace no es válido o ya venció. Pide uno nuevo.",
    "Ese horario ya no está disponible.",
    "Ese horario ya no está disponible. Elige otro.",
    "Fecha, horario o servicio inválido.",
    "Indica un estado válido y un motivo para bloquear.",
    "Inicia sesión para reservar.",
    "Inicia sesión.",
    "La cita ya está cerrada o no se puede mover.",
    "La descripción admite hasta 1000 caracteres.",
    "Moderación inválida.",
    "Moderación no encontrada.",
    "Negocio inválido.",
    "No puedes reservar en este negocio.",
    "Protección temporalmente no disponible.",
    "Recurso no encontrado.",
    "Revisa el rango de fechas.",
    "Revisa los apellidos y el teléfono.",
    "Revisa los datos enviados.",
    "Revisa tus datos, el correo y una contraseña de entre 8 y 100 caracteres.",
    "Selecciona un cantón válido.",
    "Selecciona un cliente válido e indica un motivo de hasta 500 caracteres para bloquearlo.",
    "Selecciona un día de la semana válido.",
    "Selecciona un horario futuro.",
    "Selecciona un negocio y un cantón válidos.",
    "Selecciona un servicio y un horario válidos.",
    "Selecciona una fecha válida.",
    "Servicio inválido.",
    "Servicio o duración inválidos.",
    "Servicio temporalmente no disponible.",
    "Solo puedes consultar tu propio perfil.",
    "Solo puedes consultar tus propios datos.",
    "Solo puedes crear negocios para tu cuenta.",
    "Solo puedes desactivar tu propia cuenta.",
    "Solo puedes editar tus propios datos.",
    "Solo puedes guardar tu propio perfil.",
    "Tamaño de solicitud inválido.",
    "Usa una dirección de imagen que empiece con https:// o http://.",
    "Ya existe un registro con esos datos.",
    "Bloqueaste a este cliente. Desbloquéalo para agendarle una cita.",
    "No encontramos a ese cliente.",
    "Revisa los datos del cliente.",
    "Escribe el correo completo del cliente.",
    "Elige por dónde llegó la cita.",
    "La nota interna admite hasta 1000 caracteres.",
    "Ya hay una persona con ese nombre en esta sesión. Si es otra, agrega su apellido.",
    "Este negocio no tiene autorización y suscripción vigentes.",
    emailTaken,
]);

const legacy: Record<string, string> = {
    "User not authenticated": "Inicia sesión para continuar.",
    "Unauthorized": "Inicia sesión para continuar.",
    "Service not found": "Servicio no encontrado.",
    "Business not found": "Negocio no encontrado.",
    "Catalog not found": "Catálogo no encontrado.",
    "User not found": "Usuario no encontrado.",
    "Profile not found": "Perfil no encontrado.",
    "Appointment not found": "Cita no encontrada.",
    "Working hours not found": "Horario habitual no encontrado.",
    "Availability not found": "Disponibilidad no encontrada.",
    "Invalid startTime or endTime": "Revisa la hora de inicio y la hora de fin.",
    "endTime must be after startTime": "La hora de fin debe ser posterior a la de inicio.",
    "page must be a positive integer": "Selecciona una página válida.",
    "limit must be between 1 and 100": "La cantidad de resultados debe estar entre 1 y 100.",
    "Pagination offset exceeds 1000000": "La página solicitada supera el límite de consulta.",
    "sortOrder must be either 'asc' or 'desc'": "Selecciona un orden válido para los resultados.",
    "Usa Content-Type application/json.": "No se pudieron enviar los datos. Recarga la página e inténtalo de nuevo."
};

const fieldLabels: Record<string, string> = {
    name: "nombre", last_name: "apellidos", email: "correo electrónico", password: "contraseña",
    phone: "teléfono", description: "descripción", reason: "motivo", picture: "dirección de la foto",
    startTime: "hora de inicio", endTime: "hora de fin", dueDate: "fecha y hora de la cita",
    date: "fecha", dates: "fechas", weekDay: "día de la semana", days: "días",
    hours: "horarios", durationMinutes: "duración", capacity: "capacidad", status: "estado",
    cantonCode: "cantón", serviceId: "servicio", serviceIds: "servicios", venueId: "lugar",
    businessId: "negocio", catalogId: "catálogo", state: "estado", replacesWeekly: "reemplazo del horario habitual"
};

export function apiErrorMessage(status: number, code: ApiResponseCode | null, raw: string | null): string {
    // Infrastructure errors must never disclose SQL, stack traces, credentials or provider text.
    if (status >= 500) return status === 503
        ? t("El servicio no está disponible temporalmente. Inténtalo de nuevo más tarde.")
        : t("No se pudo completar la operación. Inténtalo de nuevo más tarde.");
    if (status === 429) return t("Has realizado demasiadas solicitudes. Espera un momento antes de volver a intentarlo.");
    const message = raw?.trim() ?? "";
    if (publicMessages.has(message)) return t(message);
    // Only this reviewed 409 template may carry a dynamic value. Do not accept
    // arbitrary Spanish text, prefixes, suffixes or provider details.
    if (status === 409 && /^El \d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01]) se cruza con otro turno personalizado, bloqueo o reserva\.$/.test(message)) return t("El {date} se cruza con otro turno personalizado, bloqueo o reserva.", { date: message.slice(3, 13) });
    if (Object.hasOwn(legacy, message) && (status === 401 || !["Unauthorized", "User not authenticated"].includes(message))) return t(legacy[message]);
    const field = /^(?:Revisa el campo (\w+)\.|Missing (\w+) (?:field|parameter)|Invalid (\w+) parameter)$/.exec(message);
    const label = field && fieldLabels[field[1] ?? field[2] ?? field[3]];
    if (label) return t("Revisa el campo: {label}.", { label: t(label) });
    if (status === 401) return t("Inicia sesión para continuar.");
    if (status === 403) return t("No tienes permiso para realizar esta acción.");
    if (status === 404) return t("No se encontró la información solicitada.");
    if (status === 409) return t("Los datos cambiaron o la operación entra en conflicto con un registro existente. Actualiza la información antes de continuar.");
    if (status === 413) return t("La información enviada supera el tamaño permitido. Reduce su contenido e inténtalo de nuevo.");
    if (code === "InvalidSorting") return t("Revisa el orden de los resultados.");
    if (code === "InvalidPagination") return t("Revisa la página y la cantidad de resultados.");
    if (code === "InvalidRange") return t("Revisa el rango de fechas o valores.");
    if (status === 400 || status === 422) return t("Revisa los datos enviados e inténtalo de nuevo.");
    return t("No se pudo completar la solicitud. Inténtalo de nuevo.");
}
