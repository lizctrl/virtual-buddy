/** Versión que la persona ve y acepta al registrarse. Cámbiala cada vez que cambie el texto. */
export const legalVersions = { privacy: "borrador-2026-12-27.4", terms: "borrador-2026-12-27.2" } as const;

export type LegalDocumentKey = keyof typeof legalVersions;

/** Mientras sea true, las páginas avisan que falta la revisión legal y no se indexan. */
export const legalDraft = true;

export type LegalBlock = string | { list: readonly string[] } | { head: readonly string[]; rows: readonly (readonly string[])[] };
export interface LegalText { title: string; intro: string; sections: readonly { title: string; blocks: readonly LegalBlock[] }[] }

// Los datos entre corchetes faltan o son propuestas pendientes de la dueña y de la revisión legal.
export const legalTexts: Record<LegalDocumentKey, LegalText> = {
    privacy: {
        title: "Política de privacidad",
        intro: "Virtual Buddy usa tus datos para crear tu cuenta, gestionar tus citas y dar soporte. No los vende ni los usa para publicidad de terceros.",
        sections: [
            { title: "1. Quién es responsable", blocks: [
                "La persona responsable de la base de datos es [nombre completo o razón social], cédula [número], con dirección en [dirección física], Costa Rica. Puedes escribir a [correo de privacidad] o por WhatsApp al +506 8829 3745."
            ] },
            { title: "2. Qué datos guardamos", blocks: [
                { head: ["Datos", "Para qué", "¿Son obligatorios?"], rows: [
                    ["Nombre, apellidos, correo y teléfono", "Crear tu cuenta, identificar tus reservas y contactarte sobre ellas", "Sí, para tener cuenta"],
                    ["Contraseña, guardada de forma cifrada irreversible", "Proteger tu ingreso", "Sí"],
                    ["Enlace de tu foto de perfil", "Mostrar tu foto", "No"],
                    ["Citas: servicio, negocio, fecha, hora, lugar, precio registrado y estado", "Gestionar la reserva y tu historial", "Sí, para reservar"],
                    ["Nota que escribes al reservar", "Dar contexto al negocio", "No"],
                    ["Datos del negocio: nombre, descripción, ubicación, servicios, horarios y lugares", "Publicarlo y permitir reservas", "Sí, para tener un negocio"],
                    ["Pagos de la suscripción del negocio: monto, moneda, método, referencia y fecha", "Activar el negocio y llevar el control de cobros", "Sí, si contratas un plan"],
                    ["Bloqueos de clientes y su motivo", "Permitir que un negocio limite reservas", "No aplica"],
                    ["Aceptación de estos textos: versión y fecha", "Demostrar qué aceptaste y cuándo", "Sí"],
                    ["Datos técnicos de conexión", "Proteger la app contra abusos y resolver fallos", "Se generan al usarla"]
                ] },
                "No pedimos números de tarjeta ni contraseñas bancarias. Si no das los datos obligatorios, no podremos crear tu cuenta o completar la reserva."
            ] },
            { title: "3. No escribas datos sensibles", blocks: [
                "No incluyas en las notas información sobre salud, religión, origen étnico, opiniones políticas o vida sexual. Nadie está obligado a dar esos datos. Si un negocio necesita información de salud, debe pedirla por un medio adecuado y bajo su propia responsabilidad."
            ] },
            { title: "4. Quién puede ver tus datos", blocks: [
                { list: [
                    "El negocio donde reservas ve tu nombre, correo, teléfono, cita y nota. También puede mostrar tu nombre, el servicio y la hora en su calendario personal, como el de Apple o Google.",
                    "Otras personas de una sesión grupal no ven tus datos.",
                    "El público ve la información que cada negocio publica, incluidos sus lugares de atención y su WhatsApp, si decide mostrarlo. No ve tus citas ni tus datos de contacto.",
                    "La administración de Virtual Buddy accede a lo necesario para dar soporte, activar negocios y resolver problemas.",
                    "Las autoridades los reciben solo cuando la ley lo exige."
                ] },
                "Cada negocio debe usar tus datos solo para atender tu cita. Si los guarda por su cuenta, también es responsable de protegerlos."
            ] },
            { title: "5. Proveedores que nos ayudan", blocks: [
                { head: ["Proveedor", "Qué hace"], rows: [
                    ["Vercel", "Aloja la aplicación"], ["Neon", "Aloja la base de datos"],
                    ["Resend", "Envía los correos de las citas y de tu cuenta"], ["WhatsApp", "Canal de soporte, solo si decides escribirnos"]
                ] },
                "Algunos proveedores guardan datos fuera de Costa Rica: [países o regiones por confirmar]. Solo pueden usarlos para prestarnos el servicio. Si tu foto está alojada en otro sitio web, ese sitio puede recibir datos técnicos de quien la vea."
            ] },
            { title: "6. Cookies", blocks: [
                "Usamos una cookie necesaria para mantener tu sesión, que dura una hora. El navegador también recuerda, mientras la pestaña esté abierta, qué negocio estabas administrando. No usamos cookies de publicidad ni de análisis."
            ] },
            { title: "7. Cuánto tiempo los guardamos", blocks: [
                { head: ["Datos", "Plazo propuesto"], rows: [
                    ["Cuenta", "Mientras esté activa y hasta [12 meses] después de cerrarla"],
                    ["Citas y sus notas", "[24 meses] después de la cita"],
                    ["Pagos y registros de administración", "[El plazo que exija la ley tributaria]"],
                    ["Datos técnicos de seguridad", "[30 días]"]
                ] },
                "Al terminar el plazo los eliminamos o les quitamos toda relación contigo. No guardamos datos que puedan afectarte por más de diez años, salvo que una ley lo ordene."
            ] },
            { title: "8. Tus derechos", blocks: [
                "Puedes pedir gratis:",
                { list: ["saber qué datos tuyos tenemos y para qué los usamos;", "corregirlos o actualizarlos;", "eliminarlos;", "retirar tu consentimiento, sin afectar lo que ya se hizo antes."] },
                "Nombre, apellidos y teléfono se corrigen en Mi perfil. Para lo demás, escribe a [correo de privacidad]. Comprobaremos tu identidad y responderemos en un máximo de cinco días hábiles.",
                "Si retiras el consentimiento necesario para tu cuenta, tendremos que cerrarla. Antes te avisaremos qué ocurre con tus citas pendientes.",
                "Si no estás conforme, puedes acudir a la Agencia de Protección de Datos de los Habitantes (Prodhab)."
            ] },
            { title: "9. Seguridad", blocks: [
                "Limitamos el acceso por cuenta y por negocio, protegemos las contraseñas y restringimos los intentos de ingreso. Ningún sistema es infalible. Si una vulneración afecta tus datos, te avisaremos a ti y a Prodhab en un máximo de cinco días hábiles."
            ] },
            { title: "10. Menores de edad", blocks: [
                "Las cuentas son para personas de 18 años o más. Una persona adulta responsable puede reservar para una persona menor, dando solo los datos necesarios."
            ] },
            { title: "11. Cambios", blocks: [
                "Publicaremos aquí cada nueva versión con su fecha. Si un cambio afecta el uso de tus datos, te avisaremos antes y pediremos tu consentimiento cuando corresponda."
            ] }
        ]
    },
    terms: {
        title: "Condiciones de uso",
        intro: "Virtual Buddy conecta a personas que reservan citas con negocios que ofrecen servicios. El servicio reservado lo presta el negocio, no Virtual Buddy.",
        sections: [
            { title: "1. Quién ofrece la plataforma", blocks: [
                "Virtual Buddy es operada por [nombre completo o razón social], cédula [número], con dirección en [dirección física], Costa Rica. Contacto: [correo] y WhatsApp +506 8829 3745, [horario de atención]."
            ] },
            { title: "2. Tu cuenta", blocks: [
                "Debes tener 18 años o más, dar datos verdaderos y cuidar tu contraseña. Avísanos si crees que alguien entró a tu cuenta. Con la misma cuenta puedes reservar y administrar negocios."
            ] },
            { title: "3. Reservas", blocks: [
                { list: [
                    "La cita queda confirmada al terminar la reserva, si el horario sigue disponible.",
                    "Elegir un horario no lo aparta: se comprueba al confirmar.",
                    "Todas las horas corresponden a Costa Rica.",
                    "El estado válido es el que aparece en Mis citas, aunque el correo no llegue.",
                    "Una sesión grupal tiene cupos limitados y cada reserva ocupa uno."
                ] }
            ] },
            { title: "4. Cancelaciones y cambios", blocks: [
                "Puedes cancelar tu cita desde Mis citas hasta su hora de inicio. Después de esa hora, o si necesitas otro horario, comunícate con el negocio o con nuestro soporte. Si el negocio cancela, verás el cambio en Mis citas.",
                "Cada negocio debe informar sus reglas de cancelación antes de la reserva. Esas reglas no pueden quitarte derechos que la ley te da."
            ] },
            { title: "5. Precios y pagos de los servicios", blocks: [
                "El negocio fija el precio y debe mostrar el monto total, con impuestos. El pago del servicio se acuerda directamente con el negocio. Virtual Buddy no cobra la cita ni recibe ese dinero."
            ] },
            { title: "6. Obligaciones del negocio", blocks: [
                "Si publicas un negocio, debes:",
                { list: [
                    "identificarte y dar información verdadera, en español y actualizada;",
                    "tener los permisos y licencias que exige tu actividad;",
                    "atender las citas confirmadas o avisar a tiempo;",
                    "respetar los derechos de las personas consumidoras y responder sus reclamos;",
                    "usar los datos de tus clientes solo para atender sus citas;",
                    "bloquear clientes solo por motivos legítimos, nunca por discriminación."
                ] }
            ] },
            { title: "7. Plan para negocios", blocks: [
                "Reservar es gratis para clientes. Los negocios pueden necesitar un plan de [precio, moneda e impuestos] por [período]. Antes de pagar verás el precio total, lo que incluye y su duración.",
                "El pago se hace por [medios de pago] y se comprueba de forma manual antes de activar el plan. No hay cobros automáticos. Si el plan vence, te avisaremos con [15 días] de anticipación y podrás [opciones al vencer].",
                "Puedes pedir la devolución durante los primeros ocho días, cuando la ley lo permita. Para otras devoluciones aplica: [regla por definir]."
            ] },
            { title: "8. Usos no permitidos", blocks: [
                "No puedes suplantar a otra persona, hacer reservas falsas, publicar contenido ilegal o engañoso, acosar a alguien ni intentar dañar la plataforma o entrar a cuentas ajenas."
            ] },
            { title: "9. Contenido que publicas", blocks: [
                "Tus textos y enlaces siguen siendo tuyos. Nos autorizas a mostrarlos en Virtual Buddy para prestar el servicio. Debes tener derecho a usarlos. Podemos retirar contenido ilegal o que incumpla estas condiciones, explicándote el motivo."
            ] },
            { title: "10. Suspensión y cierre", blocks: [
                "Podemos suspender una cuenta que incumpla estas condiciones. Te diremos el motivo y podrás responder antes, salvo que exista un riesgo urgente o una orden legal.",
                "Puedes pedir el cierre de tu cuenta cuando quieras. Las citas pendientes se resolverán antes del cierre."
            ] },
            { title: "11. Responsabilidad de cada parte", blocks: [
                "El negocio responde por la calidad, seguridad y cumplimiento del servicio que presta. Virtual Buddy responde por el funcionamiento de la plataforma y por las obligaciones que la ley le asigna.",
                "Trabajamos para que esté disponible, pero puede haber interrupciones por mantenimiento o fallas. Nada en estas condiciones elimina tus derechos ni nuestra responsabilidad legal."
            ] },
            { title: "12. Reclamos", blocks: [
                "Escríbenos a [correo] con el número de reserva y lo ocurrido. Responderemos en un máximo de [5 días hábiles]. También puedes acudir al Ministerio de Economía, Industria y Comercio (MEIC)."
            ] },
            { title: "13. Cambios y ley aplicable", blocks: [
                "Avisaremos los cambios importantes con al menos [30 días] de anticipación. Si no estás de acuerdo, podrás cerrar tu cuenta. Los cambios no afectarán planes ya pagados.",
                "Se aplican las leyes de Costa Rica. Puedes acudir a las autoridades y tribunales que te correspondan."
            ] }
        ]
    }
};
