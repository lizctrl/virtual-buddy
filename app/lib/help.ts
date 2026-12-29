export type HelpTopic = "all" | "booking" | "business";

/** Public pilot contact supplied by the product owner; no user context in the URL. */
export const helpSupport = {
    phone: "+506 8829 3745",
    whatsappUrl: "https://wa.me/50688293745"
} as const;

/** Public product guidance only: no account information or support messages. */
export const helpArticles = [
    { id: "reservar", topic: "booking", question: "¿Cómo reservo una cita?",
        answer: "Busca un negocio en Explorar, abre un servicio, toca el día y la hora, y confirma. Si te pide iniciar sesión, después vuelves al mismo servicio. Tu cita queda confirmada al instante si la hora sigue libre.",
        href: "/explore", action: "Explorar servicios" },
    { id: "confirmacion", topic: "booking", question: "¿Cómo sé si mi cita quedó confirmada?",
        answer: "Mírala en Mis citas: ahí dice «Confirmada». El correo de confirmación es aparte: si no te llega, revisa Mis citas antes de reservar otra vez.",
        href: "/my-appointments", action: "Ver mis citas" },
    { id: "cancelaciones", topic: "booking", question: "¿Puedo cancelar una cita?",
        answer: "Sí, hasta la hora de inicio. En Mis citas, abre la cita y elige «Cancelar cita». Para cambiarla de hora, cancélala y reserva otra, o consulta con el negocio. Si publicó su WhatsApp, lo verás en el detalle.",
        href: "/my-appointments", action: "Consultar mi reserva" },
    { id: "descargar-calendario", topic: "booking", question: "¿Cómo veo mis citas en Google o Apple?",
        answer: "En Mis citas, abre «Ver mis citas en mi calendario» y conecta el Calendario de tu Mac o iPhone: mostrará tus citas, y las de tu negocio si tienes uno, y se actualizará solo. No compartas ese enlace privado. Para guardar una sola cita, elige Google o Apple al confirmarla o en su detalle; esa copia no se actualiza si la cita cambia.",
        href: "/my-appointments", action: "Abrir mis citas" },
    { id: "horas", topic: "booking", question: "¿De qué país es la hora de las citas?",
        answer: "Siempre en la zona horaria de Costa Rica, aunque estés en otro país.",
        href: "/explore", action: "Buscar un horario" },
    { id: "cupos", topic: "booking", question: "¿Cómo funcionan los cupos de una sesión grupal?",
        answer: "Cada reserva ocupa un cupo. Elegir la hora todavía no lo aparta: queda tuyo al confirmar. Si la sesión se llena antes, elige otra hora.",
        href: "/explore", action: "Explorar sesiones" },
    { id: "cuenta", topic: "business", question: "¿Puedo tener un negocio y también reservar como cliente?",
        answer: "Sí, con la misma cuenta. En Panel atiendes tu negocio y en Mis citas ves las que reservaste tú.",
        href: "/dashboard", action: "Ir a mi panel" },
    { id: "disponibilidad", topic: "business", question: "¿Cómo configuro horarios y bloqueos?",
        answer: "En Panel, elige tu negocio y abre Disponibilidad. Ahí pones tu horario habitual, agregas fechas o eventos grupales y marcas bloqueos. Un bloqueo impide citas nuevas, pero no cancela las que ya tienes.",
        href: "/dashboard", action: "Gestionar mi negocio" },
    { id: "perfil", topic: "business", question: "¿Dónde cambio mis datos o mi foto de perfil?",
        answer: "En Mi perfil cambias tu nombre, teléfono y foto. Para la foto, pega el enlace de una imagen. Para la contraseña, usa «¿Olvidaste tu contraseña?» al iniciar sesión. El correo no se puede cambiar todavía.",
        href: "/profile", action: "Abrir mi perfil" }
] as const;

export function filterHelp(query: string, topic: HelpTopic) {
    const normalize = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es-CR");
    const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
    return helpArticles.filter(article => (topic === "all" || article.topic === topic) &&
        terms.every(term => normalize(`${article.question} ${article.answer}`).includes(term)));
}
