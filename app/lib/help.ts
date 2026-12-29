/** Contacto público que dio la dueña del producto. El mensaje es fijo: nunca lleva datos de la cuenta. */
export const helpSupport = {
    phone: "+506 8829 3745",
    whatsappUrl: `https://wa.me/50688293745?text=${encodeURIComponent("Hola, necesito ayuda con Virtual Buddy")}`
} as const;

export type HelpAudience = "client" | "business";

/** El orden en que se muestran los temas. */
export const helpCategories = {
    bookings: { title: "Reservas y citas", text: "Reservar, consultar, cambiar o cancelar una cita." },
    availability: { title: "Disponibilidad", text: "Tus horarios, descansos y días libres." },
    services: { title: "Servicios", text: "Crea y organiza lo que ofrece tu negocio." },
    clients: { title: "Clientes", text: "Quién tiene citas contigo y a quién bloquear." },
    business: { title: "Mi negocio", text: "Personaliza tu negocio y comparte tu página." },
    account: { title: "Mi cuenta", text: "Tu perfil, tu foto y tu contraseña." },
    notifications: { title: "Notificaciones", text: "Los avisos de tus citas y negocios." },
    plan: { title: "Planes y suscripción", text: "El estado de tu plan y qué pasa si vence." }
} as const;
export type HelpCategory = keyof typeof helpCategories;

export interface HelpArticle {
    id: string; category: HelpCategory; audience: readonly HelpAudience[];
    title: string; answer: string; steps?: readonly string[]; note?: string;
    /** Palabras con las que alguien lo buscaría y que no están en el texto. */
    keywords?: string;
    /** Una pantalla que existe. */
    route?: { href: string; label: string };
    related?: readonly string[];
    /** Aparece en la lista inicial. */
    frequent?: boolean;
}

const client = ["client"] as const, business = ["business"] as const, both = ["client", "business"] as const;
const section = (name: string) => `/dashboard?seccion=${name}`;

/**
 * Única fuente del buscador, los temas y las preguntas. Orientación pública: nada de datos de cuentas.
 * Cada respuesta describe lo que la app ya hace y usa los nombres de sus botones; si cambian, se cambian aquí.
 */
export const helpArticles: readonly HelpArticle[] = [
    { id: "reservar", category: "bookings", audience: client, frequent: true, title: "¿Cómo reservo una cita?", keywords: "reservar agendar apartar pedir turno primera",
        answer: "Elige el negocio, el servicio y la hora que te sirva.",
        steps: ["En Explorar, busca un negocio y abre un servicio.", "Toca el día y la hora.", "Toca «Confirmar cita». Si quieres, deja una nota para el negocio."],
        note: "Si te pide iniciar sesión, después vuelves al mismo servicio.", route: { href: "/explore", label: "Explorar servicios" }, related: ["confirmacion", "cancelaciones"] },
    { id: "confirmacion", category: "bookings", audience: client, frequent: true, title: "¿Cómo sé si mi cita quedó confirmada?", keywords: "saber quedar correo comprobante estado",
        answer: "Mírala en Mis citas: ahí dice «Confirmada». El correo de confirmación es aparte: si no te llega, revisa Mis citas antes de reservar otra vez.",
        route: { href: "/my-appointments", label: "Ir a Mis citas" }, related: ["ver-avisos", "descargar-calendario"] },
    { id: "cancelaciones", category: "bookings", audience: client, frequent: true, title: "¿Puedo cancelar una cita?", keywords: "cancelar cancelación anular eliminar borrar quitar",
        answer: "Sí, hasta la hora en que empieza.", steps: ["Abre la cita en Mis citas.", "Elige «Cancelar cita»."],
        route: { href: "/my-appointments", label: "Ir a Mis citas" }, related: ["cambiar-hora"] },
    { id: "cambiar-hora", category: "bookings", audience: client, title: "¿Puedo cambiar la hora de mi cita?", keywords: "mover reprogramar reagendar modificar día fecha",
        answer: "Reserva otra hora y cancela la anterior, o pídele el cambio al negocio. Si publicó su WhatsApp, lo verás en el detalle de tu cita.",
        route: { href: "/my-appointments", label: "Ir a Mis citas" }, related: ["cancelaciones", "reservar"] },
    { id: "descargar-calendario", category: "bookings", audience: both, frequent: true, title: "¿Cómo veo mis citas en Google o Apple?", keywords: "ver calendario iphone mac android sincronizar agregar",
        answer: "Para guardar una sola cita, elige Google o Apple al confirmarla o en su detalle. Esa copia no cambia si la cita cambia.",
        steps: ["Para verlas todas en tu Mac o iPhone, abre Mis citas.", "Entra en «Ver mis citas en mi calendario» y crea tu enlace.", "Conéctalo a Calendario. Se actualizará solo e incluirá las citas de tu negocio, si tienes uno."],
        note: "Ese enlace es privado: no lo compartas.", route: { href: "/my-appointments", label: "Ir a Mis citas" } },
    { id: "horas", category: "bookings", audience: both, frequent: true, title: "¿De qué país es la hora de las citas?", keywords: "huso zona horaria extranjero",
        answer: "Siempre es la hora de Costa Rica, aunque estés en otro país.", route: { href: "/explore", label: "Buscar un horario" } },
    { id: "cupos", category: "bookings", audience: client, frequent: true, title: "¿Cómo funcionan los cupos de una sesión grupal?", keywords: "clase evento lleno espacio campo",
        answer: "Cada reserva ocupa un cupo. Elegir la hora todavía no lo aparta: es tuyo cuando confirmas. Si la sesión se llena antes, elige otra hora.",
        route: { href: "/explore", label: "Explorar servicios" }, related: ["reservar"] },
    { id: "gestionar-reservas", category: "bookings", audience: business, title: "¿Cómo cambio o cancelo la cita de un cliente?", keywords: "cambiar cancelar reprogramar mover anular reservas negocio gestionar",
        answer: "Desde tu Agenda. Si tiene cuenta en Virtual Buddy, verá el cambio en sus notificaciones. Si no tiene cuenta, avísale tú.",
        steps: ["En Agenda, abre la cita.", "Toca «Reprogramar» para moverla a otra hora libre, o «Cancelar cita»."],
        route: { href: section("agenda"), label: "Ir a mi agenda" }, related: ["agendar-cita", "ver-clientes"] },
    { id: "agendar-cita", category: "bookings", audience: business, frequent: true, title: "¿Cómo agendo una cita para un cliente?", keywords: "agendar crear agregar registrar nueva cita manual negocio",
        answer: "Con el botón «Nueva cita». Está en Agenda, Reservas, Clientes e Inicio.",
        steps: ["Toca «Nueva cita», o una hora libre de tu agenda.", "Elige para quién es y el servicio.", "Elige la fecha y una de las horas libres.", "Toca «Agendar cita» y confirma el resumen."],
        note: "Agenda solo citas que ya acordaste con la persona.", route: { href: section("agenda"), label: "Ir a mi agenda" }, related: ["citas-whatsapp", "cliente-externo", "bloquean-disponibilidad"] },
    { id: "citas-whatsapp", category: "bookings", audience: business, title: "¿Puedo registrar citas que recibí por WhatsApp?", keywords: "teléfono llamada instagram facebook presencial origen anotar",
        answer: "Sí. También las que te pidan por teléfono, Instagram, Facebook o en persona. Al crear la cita, abre «Información adicional» y elige por dónde te reservó. Virtual Buddy no lee tus mensajes: la cita la registras tú.",
        route: { href: section("agenda"), label: "Ir a mi agenda" }, related: ["agendar-cita", "cliente-externo"] },
    { id: "bloquean-disponibilidad", category: "bookings", audience: business, title: "¿Las citas manuales bloquean mi disponibilidad?", keywords: "ocupar ocupan espacio hora doble choque manual",
        answer: "Sí. Ocupan la hora igual que las que reservan tus clientes, así que nadie más puede tomarla. En una sesión grupal ocupan un cupo. Tampoco puedes agendar sobre un bloqueo ni fuera de tus horas libres.",
        route: { href: section("disponibilidad"), label: "Ver mi disponibilidad" }, related: ["agendar-cita", "sin-horarios"] },

    { id: "disponibilidad", category: "availability", audience: business, title: "¿Cómo pongo mi horario de cada semana?", keywords: "poner horarios cambiar configurar editar horas días atiendo jornada abrir cerrar",
        answer: "Elige los días y las horas en los que atiendes. Se repiten todas las semanas.",
        steps: ["En Disponibilidad, toca «Configurar horario» o «Editar horario».", "Marca tus horas en la semana.", "Toca «Guardar horario»."],
        note: "Las citas que ya tienes no cambian.", route: { href: section("disponibilidad"), label: "Configurar mi disponibilidad" }, related: ["descansos", "bloqueos"] },
    { id: "descansos", category: "availability", audience: business, title: "¿Cómo dejo libre la hora de almuerzo?", keywords: "dejar almorzar descanso pausa receso comida",
        answer: "Agrega un descanso dentro de tu horario.",
        steps: ["En Disponibilidad, toca «Editar horario».", "Elige un día y toca «Agregar descanso», o usa «Agregar descanso a todos».", "Toca «Guardar horario»."],
        route: { href: section("disponibilidad"), label: "Configurar mi disponibilidad" }, related: ["disponibilidad"] },
    { id: "bloqueos", category: "availability", audience: business, title: "¿Cómo bloqueo mis vacaciones o un día libre?", keywords: "libres feriado ausencia cerrar fecha permiso bloquear tiempo",
        answer: "Bloquea las fechas en las que no podrás atender.",
        steps: ["En Disponibilidad, toca «Bloquear tiempo».", "Elige los días o las horas.", "Escribe un motivo si quieres (solo lo ves tú) y guarda."],
        note: "Un bloqueo impide citas nuevas, pero no cancela las que ya tienes.", route: { href: section("disponibilidad"), label: "Bloquear fechas" }, related: ["fechas-especiales", "gestionar-reservas"] },
    { id: "fechas-especiales", category: "availability", audience: business, title: "¿Cómo atiendo un día con otro horario?", keywords: "atender fecha especial extra excepción puntual apertura sábado",
        answer: "Agrega esa fecha con sus propias horas. Ese día se usan en lugar de tu horario de siempre.",
        steps: ["En Disponibilidad, toca «Agregar fechas».", "Elige los días y las horas.", "Toca «Guardar disponibilidad»."],
        route: { href: section("disponibilidad"), label: "Agregar una fecha" }, related: ["bloqueos"] },
    { id: "evento-grupal", category: "availability", audience: business, title: "¿Cómo creo una clase o sesión para varias personas?", keywords: "crear grupal grupo evento taller cupos capacidad",
        answer: "Crea un evento grupal y di cuántos cupos tiene.",
        steps: ["En Disponibilidad, toca «Crear evento grupal».", "Elige el servicio, el día, la hora y los cupos.", "Toca «Guardar evento»."],
        route: { href: section("disponibilidad"), label: "Crear un evento grupal" }, related: ["crear-servicio"] },
    { id: "sin-horarios", category: "availability", audience: business, title: "¿Por qué mis clientes no ven horas libres?", keywords: "no aparece vacío error reservar problema",
        answer: "Revisa estas cosas en orden:",
        steps: ["Que el servicio esté incluido en tu horario.", "Que esos días no estén bloqueados ni llenos.", "Que la fecha esté dentro de los próximos 60 días.", "Que en Suscripción diga «Recibe reservas»."],
        route: { href: section("disponibilidad"), label: "Revisar mi disponibilidad" }, related: ["disponibilidad", "plan-vencido"] },

    { id: "crear-servicio", category: "services", audience: business, title: "¿Cómo creo un servicio?", keywords: "crear agregar nuevo añadir catálogo ofrecer",
        answer: "Los servicios van dentro de un catálogo, por ejemplo «Cortes».",
        steps: ["En Servicios, crea tu primer catálogo.", "Toca «Nuevo servicio».", "Escribe el nombre y cuánto dura, y guárdalo.", "Inclúyelo en tu horario para que puedan reservarlo."],
        route: { href: section("servicios"), label: "Crear un servicio" }, related: ["precios", "disponibilidad"] },
    { id: "precios", category: "services", audience: business, title: "¿Tengo que mostrar el precio?", keywords: "cobrar costo tarifa colones dólares cambiar",
        answer: "No. Si dejas el precio vacío, no se muestra. Si lo cambias, solo se aplica a las reservas nuevas.",
        route: { href: section("servicios"), label: "Ir a mis servicios" }, related: ["crear-servicio"] },
    { id: "quitar-servicio", category: "services", audience: business, title: "¿Qué pasa si elimino un servicio?", keywords: "borrar quitar editar",
        answer: "Tus clientes ya no podrán reservarlo. Las citas pasadas se conservan. Si solo quieres cambiar el nombre, la duración o el precio, usa «Editar».",
        route: { href: section("servicios"), label: "Ir a mis servicios" } },

    { id: "ver-clientes", category: "clients", audience: business, title: "¿Dónde veo a mis clientes?", keywords: "ver lista contactos buscar personas administrar gestionar",
        answer: "En Clientes. Cada persona aparece cuando tiene su primera cita contigo, la haya reservado o la hayas agendado tú. Ahí ves si tiene cuenta, sus citas y el botón para agendarle otra.",
        route: { href: section("clientes"), label: "Ver mis clientes" }, related: ["bloquear-cliente", "cliente-externo"] },
    { id: "necesita-cuenta", category: "clients", audience: business, title: "¿El cliente necesita tener una cuenta?", keywords: "registrarse registrado usuario obligatorio",
        answer: "No, si la cita la agendas tú. Sí, si quiere reservar por su cuenta en Virtual Buddy.",
        note: "Si más adelante abre una cuenta, las citas que le agendaste antes no pasan solas a ella.", related: ["cliente-externo", "agendar-cita"] },
    { id: "cliente-externo", category: "clients", audience: business, title: "¿Cómo registro una cita para alguien que no utiliza Virtual Buddy?", keywords: "cliente externo sin cuenta agregar persona teléfono usa",
        answer: "En «Nueva cita», elige «Cliente externo» y escribe su nombre. El teléfono y el correo son opcionales. Solo tu negocio ve esos datos.",
        note: "Si ya le agendaste antes, elígelo de la lista para no repetirlo.", route: { href: section("agenda"), label: "Ir a mi agenda" }, related: ["agendar-cita", "aviso-cita-manual"] },
    { id: "bloquear-cliente", category: "clients", audience: business, title: "¿Cómo evito que alguien vuelva a reservar?", keywords: "bloquear desbloquear cliente faltó inasistencia",
        answer: "Bloquea a esa persona en tu negocio.",
        steps: ["En Clientes, busca a la persona.", "Toca «Bloquear» y escribe el motivo. Solo lo ves tú."],
        note: "Las citas que ya tiene se conservan. Puedes desbloquearla cuando quieras.", route: { href: section("clientes"), label: "Ver mis clientes" } },

    { id: "abrir-negocio", category: "business", audience: business, title: "¿Cómo empiezo con mi negocio?", keywords: "empezar crear registrar abrir activar nuevo primeros pasos solicitud comenzar",
        answer: "Envía una solicitud y el equipo de Virtual Buddy la revisa. Cuando esté activo:",
        steps: ["Crea tu primer servicio.", "Pon tu horario de cada semana.", "Agrega tu ubicación y tu WhatsApp.", "Comparte tu página con tus clientes."],
        route: { href: "/dashboard", label: "Ir a mi panel" }, related: ["crear-servicio", "disponibilidad", "compartir"] },
    { id: "compartir", category: "business", audience: business, title: "¿Cómo comparto mi negocio?", keywords: "compartir enlace link qr whatsapp instagram página pública enviar",
        answer: "Abre tu página pública y toca «Compartir». Puedes copiar el enlace, enviarlo por WhatsApp o usar el código QR.",
        note: "También tienes «Compartir mi negocio» en las acciones rápidas de tu Inicio.", route: { href: section("inicio"), label: "Ir a Inicio" }, related: ["personalizar-negocio"] },
    { id: "personalizar-negocio", category: "business", audience: business, title: "¿Cómo cambio lo que ven mis clientes?", keywords: "cambiar portada color frase ubicación dirección whatsapp personalizar página",
        answer: "En Mi negocio eliges el color, el dibujo y la frase de tu portada, tu ubicación y el WhatsApp para que te escriban.",
        route: { href: section("negocio"), label: "Ir a Mi negocio" }, related: ["compartir", "personalizar-dashboard"] },
    { id: "personalizar-dashboard", category: "business", audience: business, title: "¿Cómo personalizo mi dashboard?", keywords: "personalizar inicio panel tarjetas logo banner foto color ordenar",
        answer: "Decide qué tarjetas ves, en qué orden y con qué colores. También puedes poner tu logo.",
        steps: ["En Inicio, toca «Personalizar dashboard».", "Agrega, mueve u oculta tarjetas.", "Toca «Guardar cambios»."],
        route: { href: section("inicio"), label: "Ir a Inicio" }, related: ["personalizar-negocio"] },

    { id: "cuenta", category: "account", audience: both, frequent: true, title: "¿Puedo tener un negocio y también reservar como cliente?", keywords: "dos roles misma ambos",
        answer: "Sí, con la misma cuenta. En Panel atiendes tu negocio y en Mis citas ves las que reservaste tú.",
        route: { href: "/dashboard", label: "Ir a mi panel" }, related: ["abrir-negocio"] },
    { id: "perfil", category: "account", audience: both, title: "¿Dónde cambio mis datos o mi foto?", keywords: "cambiar datos nombre teléfono correo imagen editar perfil",
        answer: "En Mi perfil cambias tu nombre, teléfono y foto. Para la foto, pega el enlace de una imagen. El correo no se puede cambiar todavía.",
        route: { href: "/profile", label: "Ir a Mi perfil" }, related: ["contrasena"] },
    { id: "contrasena", category: "account", audience: both, title: "¿Cómo cambio mi contraseña?", keywords: "cambiar clave olvidé recuperar acceso entrar sesión password",
        answer: "Pide un enlace para crear una nueva.",
        steps: ["Cierra sesión y toca «¿Olvidaste tu contraseña?».", "Escribe tu correo.", "Abre el enlace que te llega y crea la nueva."],
        note: "Si el correo no llega, escríbenos por WhatsApp. Nunca nos envíes tu contraseña.", related: ["perfil"] },

    { id: "ver-avisos", category: "notifications", audience: both, title: "¿Dónde veo mis avisos?", keywords: "ver avisos campana notificación recibir alerta mensaje",
        answer: "En la campana de arriba. El número dice cuántos no has leído. Te avisamos cuando una cita se reserva, se confirma, cambia de hora o se cancela.",
        route: { href: "/notifications", label: "Ver mis notificaciones" }, related: ["archivar-avisos"] },
    { id: "aviso-cita-manual", category: "notifications", audience: business, title: "¿El cliente recibirá una notificación?", keywords: "avisar aviso enterarse cita agendada manual correo",
        answer: "Si tiene cuenta y dejas activado «Notificar al cliente», verá la cita en sus notificaciones. Si no tiene cuenta, no le enviamos nada: avísale tú.",
        note: "La nota interna nunca se incluye en el aviso.", related: ["agendar-cita", "necesita-cuenta"] },
    { id: "archivar-avisos", category: "notifications", audience: both, title: "¿Qué pasa si archivo una notificación?", keywords: "archivar borrar eliminar limpiar leída",
        answer: "Sale de tu lista y nada más: la cita no cambia. Para recuperarla, abre el menú de tres puntos de Notificaciones y elige «Ver archivadas».",
        route: { href: "/notifications", label: "Ver mis notificaciones" } },

    { id: "plan", category: "plan", audience: business, title: "¿Dónde veo mi plan?", keywords: "ver planes suscripción pago precio mensualidad vencimiento activar",
        answer: "En Suscripción están el estado, el precio y la fecha de vencimiento. El equipo de Virtual Buddy activa tu plan cuando confirma el pago. Reservar como cliente es gratis.",
        route: { href: section("suscripcion"), label: "Ver mi suscripción" }, related: ["plan-vencido"] },
    { id: "plan-vencido", category: "plan", audience: business, title: "¿Qué pasa si mi plan vence?", keywords: "suscripción suspendida pausa renovar vencido pagar",
        answer: "Tu negocio deja de recibir reservas nuevas. Tu historial y las citas que ya tienes se conservan. Escríbenos por WhatsApp para renovarlo.",
        route: { href: section("suscripcion"), label: "Ver mi suscripción" }, related: ["plan"] }
];

export const findHelp = (id: string) => helpArticles.find(article => article.id === id);
export const forAudience = (audience: HelpAudience | "all") => helpArticles.filter(article => audience === "all" || article.audience.includes(audience));

const normalize = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es-CR");
const words = (value: string) => normalize(value).match(/[\p{L}\p{N}]+/gu) ?? [];
/** Palabras que no dicen qué se busca. */
const filler = new Set("a al como con cual cuando de del donde el en es la las lo los me mi mis o para por puedo que quiero se si su sus tu un una unas unos y".split(" "));

/** Lo que se busca, sin palabras de relleno ni terminaciones: «mis citas» encuentra «cita» y «reservar», «reservo». */
export function helpTerms(query: string) {
    const typed = words(query), useful = typed.filter(word => !filler.has(word));
    return (useful.length ? useful : typed).map(word => word.length > 5 && /[aei]r$/.test(word) ? word.slice(0, -2) : word.length > 4 ? word.replace(/(?<=[^aeiou])es$|s$/, "") : word);
}

const matches = (text: string, term: string) => words(text).some(word => word.startsWith(term));

/** Cada palabra debe aparecer. Las del título pesan más que las claves, y estas más que la respuesta. */
export function searchHelp(query: string): HelpArticle[] {
    const terms = helpTerms(query);
    if (!terms.length) return [];
    return helpArticles.map(article => {
        const fields = [[article.title, 6], [`${article.keywords ?? ""} ${helpCategories[article.category].title}`, 3], [[article.answer, ...article.steps ?? [], article.note].join(" "), 1]] as const;
        const scores = terms.map(term => fields.reduce<number>((total, [text, weight]) => total + (matches(text, term) ? weight : 0), 0));
        return { article, score: scores.includes(0) ? 0 : scores.reduce<number>((total, score) => total + score, 0) };
    }).filter(row => row.score > 0).sort((a, b) => b.score - a.score).map(row => row.article);
}

/** Parte un texto en trozos y marca las palabras encontradas. */
export function highlightParts(text: string, terms: string[]) {
    return text.split(/([\p{L}\p{N}\p{M}]+)/u).filter(Boolean).map(part => ({ text: part, hit: terms.some(term => matches(part, term)) }));
}
