export type HelpTopic = "all" | "booking" | "business";

/** Public pilot contact supplied by the product owner; no user context in the URL. */
export const helpSupport = {
    phone: "+506 8829 3745",
    whatsappUrl: "https://wa.me/50688293745"
} as const;

/** Public product guidance only: no account information or support messages. */
export const helpArticles = [
    { id: "descargar-calendario", topic: "booking", question: "¿Cómo llevo una cita a mi calendario personal?",
        answer: "En Mis citas, abre Ver mis citas en mi calendario y crea tu enlace privado: tu calendario mostrará tus reservas y las de tu negocio, si tienes uno, y las actualizará solo. No compartas ese enlace. Si prefieres guardar una sola cita, elige Google o Apple al confirmar la reserva o en el detalle de la cita. La copia incluye servicio, negocio y horario; no incluye notas ni contactos y no se actualiza automáticamente. Si la cita cambia, actualiza también la copia. Las citas sin una hora final registrada no se pueden exportar.",
        href: "/my-appointments", action: "Abrir mis citas" },
    { id: "reservar", topic: "booking", question: "¿Cómo reservo una cita?",
        answer: "Busca un emprendimiento en Explorar, abre un servicio y elige un día y horario disponibles. Revisa el resumen y confirma. Si necesitas iniciar sesión o registrarte, conservarás el servicio que elegiste. La cita se confirma automáticamente si el horario sigue disponible.",
        href: "/explore", action: "Explorar servicios" },
    { id: "confirmacion", topic: "booking", question: "¿Cómo sé si mi cita quedó confirmada?",
        answer: "Revisa el resultado de la reserva y consulta su estado en Mis citas. El envío del correo y la confirmación de la cita son procesos separados: si el correo no llega, comprueba Mis citas antes de reservar otra vez.",
        href: "/my-appointments", action: "Ver mis citas" },
    { id: "cancelaciones", topic: "booking", question: "¿Puedo cancelar una cita?",
        answer: "Sí, hasta la hora de inicio. En Mis citas, abre la cita y elige Cancelar cita. Todavía no puedes cambiarla de horario: cancélala y reserva otro, o consulta con el negocio. Si publicó su WhatsApp, lo verás en el detalle de la cita.",
        href: "/my-appointments", action: "Consultar mi reserva" },
    { id: "horas", topic: "booking", question: "¿En qué zona horaria se muestran las citas?",
        answer: "Los calendarios, horarios y resúmenes de reserva usan la hora de Costa Rica, aunque consultes la aplicación desde otra zona horaria. Revisa la fecha y la hora del resumen antes de confirmar.",
        href: "/explore", action: "Buscar un horario" },
    { id: "cupos", topic: "booking", question: "¿Cómo funcionan los cupos de una sesión grupal?",
        answer: "Cada reserva ocupa un cupo en la sesión. Elegir un horario no aparta el lugar: el servidor comprueba los cupos al confirmar. Si la sesión se llena mientras reservas, elige otro horario disponible.",
        href: "/explore", action: "Explorar sesiones" },
    { id: "cuenta", topic: "business", question: "¿Puedo tener un negocio y también reservar como cliente?",
        answer: "Sí. Con la misma cuenta puedes gestionar tus negocios en Panel y reservar en otros emprendimientos. Mis citas muestra tus reservas personales; la Agenda del negocio muestra las reservas de sus clientes.",
        href: "/dashboard", action: "Ir a mi panel" },
    { id: "disponibilidad", topic: "business", question: "¿Cómo configuro horarios y bloqueos?",
        answer: "En Panel, selecciona tu negocio y abre Disponibilidad. Puedes configurar el horario habitual, agregar fechas específicas o sesiones grupales y bloquear períodos. Un bloqueo impide nuevas reservas en ese período; las citas que ya existen no se cancelan automáticamente.",
        href: "/dashboard", action: "Gestionar mi negocio" },
    { id: "perfil", topic: "business", question: "¿Dónde cambio mis datos o mi foto de perfil?",
        answer: "En Mi perfil puedes editar nombre, apellidos y teléfono. Para cambiar la foto, pega el enlace HTTP o HTTPS de una imagen y guarda. El correo de inicio de sesión y la contraseña no se cambian desde este formulario. Para cambiar la contraseña, usa ¿Olvidaste tu contraseña? en la pantalla de ingreso.",
        href: "/profile", action: "Abrir mi perfil" }
] as const;

export function filterHelp(query: string, topic: HelpTopic) {
    const normalize = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es-CR");
    const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
    return helpArticles.filter(article => (topic === "all" || article.topic === topic) &&
        terms.every(term => normalize(`${article.question} ${article.answer}`).includes(term)));
}
