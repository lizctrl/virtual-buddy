import { currentLocale, t } from "@/app/lib/i18n";

/** Contacto público que dio la dueña del producto. El mensaje es fijo: nunca lleva datos de la cuenta. */
export const helpSupport = {
    phone: "+506 8829 3745",
    get whatsappUrl() { return `https://wa.me/50688293745?text=${encodeURIComponent(t("Hola, necesito ayuda con Virtual Buddy"))}`; }
} as const;

export type HelpAudience = "client" | "business";

/** El orden en que se muestran los temas. */
export const helpCategories = {
    bookings: { get title() { return t("Reservas y citas"); }, get text() { return t("Reservar, consultar, cambiar o cancelar una cita."); } },
    availability: { get title() { return t("Disponibilidad"); }, get text() { return t("Tus horarios, descansos y días libres."); } },
    services: { get title() { return t("Servicios"); }, get text() { return t("Crea y organiza lo que ofrece tu negocio."); } },
    clients: { get title() { return t("Clientes"); }, get text() { return t("Quién tiene citas contigo y a quién bloquear."); } },
    business: { get title() { return t("Mi negocio"); }, get text() { return t("Personaliza tu negocio y comparte tu página."); } },
    account: { get title() { return t("Mi cuenta"); }, get text() { return t("Tu perfil, tu foto y tu contraseña."); } },
    notifications: { get title() { return t("Notificaciones"); }, get text() { return t("Los avisos de tus citas y negocios."); } },
    plan: { get title() { return t("Planes y suscripción"); }, get text() { return t("El estado de tu plan y qué pasa si vence."); } }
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
    { id: "reservar", category: "bookings", audience: client, frequent: true, get title() { return t("¿Cómo reservo una cita?"); }, get keywords() { return t("reservar agendar apartar pedir turno primera"); },
        get answer() { return t("Elige el negocio, el servicio y la hora que te sirva."); },
        get steps() { return [t("En Explorar, busca un negocio y abre un servicio."), t("Toca el día y la hora."), t("Toca «Confirmar cita». Si quieres, deja una nota para el negocio.")]; },
        get note() { return t("Si te pide iniciar sesión, después vuelves al mismo servicio."); }, route: { href: "/explore", get label() { return t("Explorar servicios"); } }, related: ["confirmacion", "cancelaciones"] },
    { id: "confirmacion", category: "bookings", audience: client, frequent: true, get title() { return t("¿Cómo sé si mi cita quedó confirmada?"); }, get keywords() { return t("saber quedar correo comprobante estado"); },
        get answer() { return t("Mírala en Mis citas: ahí dice «Confirmada». El correo de confirmación es aparte: si no te llega, revisa Mis citas antes de reservar otra vez."); },
        route: { href: "/my-appointments", get label() { return t("Ir a Mis citas"); } }, related: ["ver-avisos", "descargar-calendario"] },
    { id: "cancelaciones", category: "bookings", audience: client, frequent: true, get title() { return t("¿Puedo cancelar una cita?"); }, get keywords() { return t("cancelar cancelación anular eliminar borrar quitar"); },
        get answer() { return t("Sí, hasta la hora en que empieza."); }, get steps() { return [t("Abre la cita en Mis citas."), t("Elige «Cancelar cita».")]; },
        route: { href: "/my-appointments", get label() { return t("Ir a Mis citas"); } }, related: ["cambiar-hora"] },
    { id: "cambiar-hora", category: "bookings", audience: client, get title() { return t("¿Puedo cambiar la hora de mi cita?"); }, get keywords() { return t("mover reprogramar reagendar modificar día fecha"); },
        get answer() { return t("Reserva otra hora y cancela la anterior, o pídele el cambio al negocio. Si publicó su WhatsApp, lo verás en el detalle de tu cita."); },
        route: { href: "/my-appointments", get label() { return t("Ir a Mis citas"); } }, related: ["cancelaciones", "reservar"] },
    { id: "descargar-calendario", category: "bookings", audience: both, frequent: true, get title() { return t("¿Cómo veo mis citas en Google o Apple?"); }, get keywords() { return t("ver calendario iphone mac android sincronizar agregar"); },
        get answer() { return t("Para guardar una sola cita, elige Google o Apple al confirmarla o en su detalle. Esa copia no cambia si la cita cambia."); },
        get steps() { return [t("Para verlas todas en tu Mac o iPhone, abre Mis citas."), t("Entra en «Ver mis citas en mi calendario» y crea tu enlace."), t("Conéctalo a Calendario. Se actualizará solo e incluirá las citas de tu negocio, si tienes uno.")]; },
        get note() { return t("Ese enlace es privado: no lo compartas."); }, route: { href: "/my-appointments", get label() { return t("Ir a Mis citas"); } } },
    { id: "horas", category: "bookings", audience: both, frequent: true, get title() { return t("¿De qué país es la hora de las citas?"); }, get keywords() { return t("huso zona horaria extranjero"); },
        get answer() { return t("Siempre es la hora de Costa Rica, aunque estés en otro país."); }, route: { href: "/explore", get label() { return t("Buscar un horario"); } } },
    { id: "cupos", category: "bookings", audience: client, frequent: true, get title() { return t("¿Cómo funcionan los cupos de una sesión grupal?"); }, get keywords() { return t("clase evento lleno espacio campo"); },
        get answer() { return t("Cada reserva ocupa un cupo. Elegir la hora todavía no lo aparta: es tuyo cuando confirmas. Si la sesión se llena antes, elige otra hora."); },
        route: { href: "/explore", get label() { return t("Explorar servicios"); } }, related: ["reservar"] },
    { id: "gestionar-reservas", category: "bookings", audience: business, get title() { return t("¿Cómo cambio o cancelo la cita de un cliente?"); }, get keywords() { return t("cambiar cancelar reprogramar mover anular reservas negocio gestionar"); },
        get answer() { return t("Desde tu Agenda. Si tiene cuenta en Virtual Buddy, verá el cambio en sus notificaciones. Si no tiene cuenta, avísale tú."); },
        get steps() { return [t("En Agenda, abre la cita."), t("Toca «Reprogramar» para moverla a otra hora libre, o «Cancelar cita».")]; },
        route: { href: section("agenda"), get label() { return t("Ir a mi agenda"); } }, related: ["agendar-cita", "ver-clientes"] },
    { id: "agendar-cita", category: "bookings", audience: business, frequent: true, get title() { return t("¿Cómo agendo una cita para un cliente?"); }, get keywords() { return t("agendar crear agregar registrar nueva cita manual negocio"); },
        get answer() { return t("Con el botón «Nueva cita». Está en Agenda, Reservas, Clientes e Inicio."); },
        get steps() { return [t("Toca «Nueva cita», o una hora libre de tu agenda."), t("Elige para quién es y el servicio."), t("Elige la fecha y una de las horas libres."), t("Toca «Agendar cita» y confirma el resumen.")]; },
        get note() { return t("Agenda solo citas que ya acordaste con la persona."); }, route: { href: section("agenda"), get label() { return t("Ir a mi agenda"); } }, related: ["citas-whatsapp", "cliente-externo", "bloquean-disponibilidad"] },
    { id: "citas-whatsapp", category: "bookings", audience: business, get title() { return t("¿Puedo registrar citas que recibí por WhatsApp?"); }, get keywords() { return t("teléfono llamada instagram facebook presencial origen anotar"); },
        get answer() { return t("Sí. También las que te pidan por teléfono, Instagram, Facebook o en persona. Al crear la cita, abre «Información adicional» y elige por dónde te reservó. Virtual Buddy no lee tus mensajes: la cita la registras tú."); },
        route: { href: section("agenda"), get label() { return t("Ir a mi agenda"); } }, related: ["agendar-cita", "cliente-externo"] },
    { id: "bloquean-disponibilidad", category: "bookings", audience: business, get title() { return t("¿Las citas manuales bloquean mi disponibilidad?"); }, get keywords() { return t("ocupar ocupan espacio hora doble choque manual"); },
        get answer() { return t("Sí. Ocupan la hora igual que las que reservan tus clientes, así que nadie más puede tomarla. En una sesión grupal ocupan un cupo. Tampoco puedes agendar sobre un bloqueo ni fuera de tus horas libres."); },
        route: { href: section("disponibilidad"), get label() { return t("Ver mi disponibilidad"); } }, related: ["agendar-cita", "sin-horarios"] },

    { id: "disponibilidad", category: "availability", audience: business, get title() { return t("¿Cómo pongo mi horario de cada semana?"); }, get keywords() { return t("poner horarios cambiar configurar editar horas días atiendo jornada abrir cerrar"); },
        get answer() { return t("Elige los días y las horas en los que atiendes. Se repiten todas las semanas."); },
        get steps() { return [t("En Disponibilidad, toca «Configurar horario» o «Editar horario»."), t("Marca tus horas en la semana."), t("Toca «Guardar horario».")]; },
        get note() { return t("Las citas que ya tienes no cambian."); }, route: { href: section("disponibilidad"), get label() { return t("Configurar mi disponibilidad"); } }, related: ["descansos", "bloqueos"] },
    { id: "descansos", category: "availability", audience: business, get title() { return t("¿Cómo dejo libre la hora de almuerzo?"); }, get keywords() { return t("dejar almorzar descanso pausa receso comida"); },
        get answer() { return t("Agrega un descanso dentro de tu horario."); },
        get steps() { return [t("En Disponibilidad, toca «Editar horario»."), t("Elige un día y toca «Agregar descanso», o usa «Agregar descanso a todos»."), t("Toca «Guardar horario».")]; },
        route: { href: section("disponibilidad"), get label() { return t("Configurar mi disponibilidad"); } }, related: ["disponibilidad"] },
    { id: "bloqueos", category: "availability", audience: business, get title() { return t("¿Cómo bloqueo mis vacaciones o un día libre?"); }, get keywords() { return t("libres feriado ausencia cerrar fecha permiso bloquear tiempo"); },
        get answer() { return t("Bloquea las fechas en las que no podrás atender."); },
        get steps() { return [t("En Disponibilidad, toca «Bloquear tiempo»."), t("Elige los días o las horas."), t("Escribe un motivo si quieres (solo lo ves tú) y guarda.")]; },
        get note() { return t("Un bloqueo impide citas nuevas, pero no cancela las que ya tienes."); }, route: { href: section("disponibilidad"), get label() { return t("Bloquear fechas"); } }, related: ["fechas-especiales", "gestionar-reservas"] },
    { id: "fechas-especiales", category: "availability", audience: business, get title() { return t("¿Cómo atiendo un día con otro horario?"); }, get keywords() { return t("atender fecha especial extra excepción puntual apertura sábado"); },
        get answer() { return t("Agrega esa fecha con sus propias horas. Ese día se usan en lugar de tu horario de siempre."); },
        get steps() { return [t("En Disponibilidad, toca «Agregar fechas»."), t("Elige los días y las horas."), t("Toca «Guardar disponibilidad».")]; },
        route: { href: section("disponibilidad"), get label() { return t("Agregar una fecha"); } }, related: ["bloqueos"] },
    { id: "evento-grupal", category: "availability", audience: business, get title() { return t("¿Cómo creo una clase o sesión para varias personas?"); }, get keywords() { return t("crear grupal grupo evento taller cupos capacidad"); },
        get answer() { return t("Crea un evento grupal y di cuántos cupos tiene."); },
        get steps() { return [t("En Disponibilidad, toca «Crear evento grupal»."), t("Elige el servicio, el día, la hora y los cupos."), t("Toca «Guardar evento».")]; },
        route: { href: section("disponibilidad"), get label() { return t("Crear un evento grupal"); } }, related: ["crear-servicio"] },
    { id: "sin-horarios", category: "availability", audience: business, get title() { return t("¿Por qué mis clientes no ven horas libres?"); }, get keywords() { return t("no aparece vacío error reservar problema"); },
        get answer() { return t("Revisa estas cosas en orden:"); },
        get steps() { return [t("Que el servicio esté incluido en tu horario."), t("Que esos días no estén bloqueados ni llenos."), t("Que la fecha esté dentro de los próximos 60 días."), t("Que en Suscripción diga «Recibe reservas».")]; },
        route: { href: section("disponibilidad"), get label() { return t("Revisar mi disponibilidad"); } }, related: ["disponibilidad", "plan-vencido"] },

    { id: "crear-servicio", category: "services", audience: business, get title() { return t("¿Cómo creo un servicio?"); }, get keywords() { return t("crear agregar nuevo añadir catálogo ofrecer"); },
        get answer() { return t("Los servicios van dentro de un catálogo, por ejemplo «Cortes»."); },
        get steps() { return [t("En Servicios, crea tu primer catálogo."), t("Toca «Nuevo servicio»."), t("Escribe el nombre y cuánto dura, y guárdalo."), t("Inclúyelo en tu horario para que puedan reservarlo.")]; },
        route: { href: section("servicios"), get label() { return t("Crear un servicio"); } }, related: ["precios", "disponibilidad"] },
    { id: "precios", category: "services", audience: business, get title() { return t("¿Tengo que mostrar el precio?"); }, get keywords() { return t("cobrar costo tarifa colones dólares cambiar"); },
        get answer() { return t("No. Si dejas el precio vacío, no se muestra. Si lo cambias, solo se aplica a las reservas nuevas."); },
        route: { href: section("servicios"), get label() { return t("Ir a mis servicios"); } }, related: ["crear-servicio"] },
    { id: "quitar-servicio", category: "services", audience: business, get title() { return t("¿Qué pasa si elimino un servicio?"); }, get keywords() { return t("borrar quitar editar"); },
        get answer() { return t("Tus clientes ya no podrán reservarlo. Las citas pasadas se conservan. Si solo quieres cambiar el nombre, la duración o el precio, usa «Editar»."); },
        route: { href: section("servicios"), get label() { return t("Ir a mis servicios"); } } },

    { id: "ver-clientes", category: "clients", audience: business, get title() { return t("¿Dónde veo a mis clientes?"); }, get keywords() { return t("ver lista contactos buscar personas administrar gestionar"); },
        get answer() { return t("En Clientes. Cada persona aparece cuando tiene su primera cita contigo, la haya reservado o la hayas agendado tú. Ahí ves si tiene cuenta, sus citas y el botón para agendarle otra."); },
        route: { href: section("clientes"), get label() { return t("Ver mis clientes"); } }, related: ["bloquear-cliente", "cliente-externo"] },
    { id: "necesita-cuenta", category: "clients", audience: business, get title() { return t("¿El cliente necesita tener una cuenta?"); }, get keywords() { return t("registrarse registrado usuario obligatorio"); },
        get answer() { return t("No, si la cita la agendas tú. Sí, si quiere reservar por su cuenta en Virtual Buddy."); },
        get note() { return t("Si más adelante abre una cuenta, las citas que le agendaste antes no pasan solas a ella."); }, related: ["cliente-externo", "agendar-cita"] },
    { id: "cliente-externo", category: "clients", audience: business, get title() { return t("¿Cómo registro una cita para alguien que no utiliza Virtual Buddy?"); }, get keywords() { return t("cliente externo sin cuenta agregar persona teléfono usa"); },
        get answer() { return t("En «Nueva cita», elige «Cliente externo» y escribe su nombre. El teléfono y el correo son opcionales. Solo tu negocio ve esos datos."); },
        get note() { return t("Si ya le agendaste antes, elígelo de la lista para no repetirlo."); }, route: { href: section("agenda"), get label() { return t("Ir a mi agenda"); } }, related: ["agendar-cita", "aviso-cita-manual"] },
    { id: "bloquear-cliente", category: "clients", audience: business, get title() { return t("¿Cómo evito que alguien vuelva a reservar?"); }, get keywords() { return t("bloquear desbloquear cliente faltó inasistencia"); },
        get answer() { return t("Bloquea a esa persona en tu negocio."); },
        get steps() { return [t("En Clientes, busca a la persona."), t("Toca «Bloquear» y escribe el motivo. Solo lo ves tú.")]; },
        get note() { return t("Las citas que ya tiene se conservan. Puedes desbloquearla cuando quieras."); }, route: { href: section("clientes"), get label() { return t("Ver mis clientes"); } } },

    { id: "abrir-negocio", category: "business", audience: business, get title() { return t("¿Cómo empiezo con mi negocio?"); }, get keywords() { return t("empezar crear registrar abrir activar nuevo primeros pasos solicitud comenzar"); },
        get answer() { return t("Envía una solicitud y el equipo de Virtual Buddy la revisa. Cuando esté activo:"); },
        get steps() { return [t("Crea tu primer servicio."), t("Pon tu horario de cada semana."), t("Agrega tu ubicación y tu WhatsApp."), t("Comparte tu página con tus clientes.")]; },
        route: { href: "/dashboard", get label() { return t("Ir a mi panel"); } }, related: ["crear-servicio", "disponibilidad", "compartir"] },
    { id: "compartir", category: "business", audience: business, get title() { return t("¿Cómo comparto mi negocio?"); }, get keywords() { return t("compartir enlace link qr whatsapp instagram página pública enviar"); },
        get answer() { return t("Abre tu página pública y toca «Compartir». Puedes copiar el enlace, enviarlo por WhatsApp o usar el código QR."); },
        get note() { return t("También tienes «Compartir mi negocio» en las acciones rápidas de tu Inicio."); }, route: { href: section("inicio"), get label() { return t("Ir a Inicio"); } }, related: ["personalizar-negocio"] },
    { id: "personalizar-negocio", category: "business", audience: business, get title() { return t("¿Cómo cambio lo que ven mis clientes?"); }, get keywords() { return t("cambiar portada color frase ubicación dirección whatsapp personalizar página"); },
        get answer() { return t("En Mi negocio eliges el color, el dibujo y la frase de tu portada, tu ubicación y el WhatsApp para que te escriban."); },
        route: { href: section("negocio"), get label() { return t("Ir a Mi negocio"); } }, related: ["compartir", "personalizar-dashboard"] },
    { id: "personalizar-dashboard", category: "business", audience: business, get title() { return t("¿Cómo personalizo mi dashboard?"); }, get keywords() { return t("personalizar inicio panel tarjetas logo banner foto color ordenar"); },
        get answer() { return t("Decide qué tarjetas ves, en qué orden y con qué colores. También puedes poner tu logo."); },
        get steps() { return [t("En Inicio, toca «Personalizar dashboard»."), t("Agrega, mueve u oculta tarjetas."), t("Toca «Guardar cambios».")]; },
        route: { href: section("inicio"), get label() { return t("Ir a Inicio"); } }, related: ["personalizar-negocio"] },

    { id: "cuenta", category: "account", audience: both, frequent: true, get title() { return t("¿Puedo tener un negocio y también reservar como cliente?"); }, get keywords() { return t("dos roles misma ambos"); },
        get answer() { return t("Sí, con la misma cuenta. En Panel atiendes tu negocio y en Mis citas ves las que reservaste tú."); },
        route: { href: "/dashboard", get label() { return t("Ir a mi panel"); } }, related: ["abrir-negocio"] },
    { id: "perfil", category: "account", audience: both, get title() { return t("¿Dónde cambio mis datos o mi foto?"); }, get keywords() { return t("cambiar datos nombre teléfono correo imagen editar perfil"); },
        get answer() { return t("En Mi perfil cambias tu nombre, teléfono y foto. Para la foto, pega el enlace de una imagen. El correo no se puede cambiar todavía."); },
        route: { href: "/profile", get label() { return t("Ir a Mi perfil"); } }, related: ["contrasena"] },
    { id: "contrasena", category: "account", audience: both, get title() { return t("¿Cómo cambio mi contraseña?"); }, get keywords() { return t("cambiar clave olvidé recuperar acceso entrar sesión password"); },
        get answer() { return t("Pide un enlace para crear una nueva."); },
        get steps() { return [t("Cierra sesión y toca «¿Olvidaste tu contraseña?»."), t("Escribe tu correo."), t("Abre el enlace que te llega y crea la nueva.")]; },
        get note() { return t("Si el correo no llega, escríbenos por WhatsApp. Nunca nos envíes tu contraseña."); }, related: ["perfil"] },

    { id: "ver-avisos", category: "notifications", audience: both, get title() { return t("¿Dónde veo mis avisos?"); }, get keywords() { return t("ver avisos campana notificación recibir alerta mensaje"); },
        get answer() { return t("En la campana de arriba. El número dice cuántos no has leído. Te avisamos cuando una cita se reserva, se confirma, cambia de hora o se cancela."); },
        route: { href: "/notifications", get label() { return t("Ver mis notificaciones"); } }, related: ["archivar-avisos"] },
    { id: "aviso-cita-manual", category: "notifications", audience: business, get title() { return t("¿El cliente recibirá una notificación?"); }, get keywords() { return t("avisar aviso enterarse cita agendada manual correo"); },
        get answer() { return t("Si tiene cuenta y dejas activado «Notificar al cliente», verá la cita en sus notificaciones. Si no tiene cuenta, no le enviamos nada: avísale tú."); },
        get note() { return t("La nota interna nunca se incluye en el aviso."); }, related: ["agendar-cita", "necesita-cuenta"] },
    { id: "archivar-avisos", category: "notifications", audience: both, get title() { return t("¿Qué pasa si archivo una notificación?"); }, get keywords() { return t("archivar borrar eliminar limpiar leída"); },
        get answer() { return t("Sale de tu lista y nada más: la cita no cambia. Para recuperarla, abre el menú de tres puntos de Notificaciones y elige «Ver archivadas»."); },
        route: { href: "/notifications", get label() { return t("Ver mis notificaciones"); } } },

    { id: "plan", category: "plan", audience: business, get title() { return t("¿Dónde veo mi plan?"); }, get keywords() { return t("ver planes suscripción pago precio mensualidad vencimiento activar"); },
        get answer() { return t("En Suscripción están el estado, el precio y la fecha de vencimiento. El equipo de Virtual Buddy activa tu plan cuando confirma el pago. Reservar como cliente es gratis."); },
        route: { href: section("suscripcion"), get label() { return t("Ver mi suscripción"); } }, related: ["plan-vencido"] },
    { id: "plan-vencido", category: "plan", audience: business, get title() { return t("¿Qué pasa si mi plan vence?"); }, get keywords() { return t("suscripción suspendida pausa renovar vencido pagar"); },
        get answer() { return t("Tu negocio deja de recibir reservas nuevas. Tu historial y las citas que ya tienes se conservan. Escríbenos por WhatsApp para renovarlo."); },
        route: { href: section("suscripcion"), get label() { return t("Ver mi suscripción"); } }, related: ["plan"] }
];

export const findHelp = (id: string) => helpArticles.find(article => article.id === id);
export const forAudience = (audience: HelpAudience | "all") => helpArticles.filter(article => audience === "all" || article.audience.includes(audience));

const normalize = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es-CR");
const words = (value: string) => normalize(value).match(/[\p{L}\p{N}]+/gu) ?? [];
/** Palabras que no dicen qué se busca. */
const filler = {
    en: new Set("a an and are at be by can do does for from how i if in is it me my of on or the to what when where which who why will with you your".split(" ")),
    es: new Set("a al como con cual cuando de del donde el en es la las lo los me mi mis o para por puedo que quiero se si su sus tu un una unas unos y".split(" "))
};

/** Lo que se busca, sin palabras de relleno ni terminaciones: «mis citas» encuentra «cita» y «reservar», «reservo». */
export function helpTerms(query: string) {
    const english = currentLocale() === "en", typed = words(query), useful = typed.filter(word => !filler[english ? "en" : "es"].has(word));
    if (english) return (useful.length ? useful : typed).map(word => word.length > 5 ? word.replace(/(ing|ed|es|e|s)$/, "") : word.length > 3 ? word.replace(/(?<=[^s])s$/, "") : word);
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
