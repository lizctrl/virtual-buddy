# Recordatorios por WhatsApp

Estado al 2026-12-29: construidos y **apagados**. Nadie ve la opción y no se envía nada hasta completar esta guía.

## Cómo funcionan

- Un mensaje 24 horas antes de cada cita confirmada, solo a quien lo aceptó en Mi perfil o al terminar de reservar.
- El permiso vale para un número. Si la persona cambia de teléfono, debe aceptar otra vez. Puede desactivarlos cuando quiera.
- Quien reserva con menos de un día de anticipación no recibe recordatorio. Si la cita se mueve, puede recibir otro con la hora nueva.
- Tope de 500 mensajes por negocio al mes (`reminderMonthlyLimit`). Al llegar, se dejan de enviar hasta el mes siguiente.
- Solo negocios activos con plan vigente o en piloto.

## Qué hace la dueña

1. Crear la cuenta de WhatsApp Business Platform en Meta, con forma de pago.
2. Conseguir un número exclusivo para Virtual Buddy, distinto del personal.
3. Verificar el negocio en Meta. Una cuenta nueva puede escribir a 250 personas distintas en 24 horas; verificada, a 2.000.
4. Crear esta plantilla, categoría **Utility**, idioma **Spanish (es)**, nombre `recordatorio_cita`, variables por posición:

   > Hola, {{1}}. Te recordamos tu cita de {{2}} en {{3}}: {{4}}. Si no puedes asistir, cancélala desde Mis citas en Virtual Buddy. Para dejar de recibir estos avisos, desactívalos en Mi perfil.

   Ejemplos: Ana · Corte clásico · Acme Studio · lunes, 4 de enero, 9:00 a. m.
5. Aprobar el texto de privacidad de abajo, después de la revisión legal.

## Qué hace German

1. Revisar el código y aplicar `prisma/proposals/0008_whatsapp-reminders.sql` **antes** de desplegar: el código nuevo consulta esas tablas.
2. Configurar en el servidor `WHATSAPP_TOKEN` (token permanente de usuario del sistema), `WHATSAPP_PHONE_NUMBER_ID` y `CRON_SECRET` (valor largo y aleatorio). Nunca en el repositorio ni en el chat.
3. Programar `GET /api/v1/reminders/send` cada hora con `Authorization: Bearer <CRON_SECRET>`. En Vercel, en `vercel.json`:

   ```json
   { "crons": [{ "path": "/api/v1/reminders/send", "schedule": "0 * * * *" }] }
   ```

   Comprobar que el plan de Vercel permite tareas cada hora. Con una sola al día, muchos avisos llegarían tarde.
   Configurar `RATE_LIMIT_TRUST_PROXY=vercel`: sin eso la tarea comparte límite con todo el tráfico anónimo.
4. Al final, `WHATSAPP_REMINDERS=on` y probar con un teléfono propio. Para apagarlo, quitar ese valor.

## Si algo falla

`appointment_reminders` guarda cada intento, sin teléfono ni texto.

| Estado | Significado |
|---|---|
| `SENT` | WhatsApp aceptó el mensaje; no prueba que llegó |
| `RETRY` | Fallo temporal, de cuenta o de plantilla; hasta 3 intentos |
| `FAILED` | No se repite: número sin WhatsApp, cita cancelada o respuesta dudosa |
| `SENDING` | El proceso se cortó a la mitad; no se repite para no duplicar |

`errorCode` es el código de Meta: https://developers.facebook.com/docs/whatsapp/cloud-api/support/error-codes

Un problema de cuenta, plantilla o límite detiene toda la ronda. Si dura más de tres rondas, esas citas se quedan sin aviso.

## Costo

Unos $0,0113 por mensaje para Costa Rica según terceros; falta confirmarlo en la tarifa oficial de Meta. Con 500 mensajes, unos $5,65 por negocio al mes.

## Borrador para la política de privacidad (sin aplicar)

`app/lib/legal.ts` no se tocó. Al aprobarlo hay que cambiar también la versión, y todas las personas tendrán que aceptar de nuevo. Debe estar publicado antes de encender la función.

- **2. Qué datos guardamos**, fila nueva: «Permiso para recordatorios por WhatsApp: número, versión del texto y fechas en que lo activaste o desactivaste» · «Enviarte avisos de tus citas y demostrar tu permiso» · «No».
- **5. Proveedores**, WhatsApp (Meta): «Canal de soporte, si decides escribirnos, y envío de recordatorios, solo si los activas. Recibe tu número, tu nombre, el servicio, el negocio y la hora de la cita».
- **7. Plazos**: «Permisos y registro de recordatorios» · «[24 meses] después de la cita o de retirar el permiso».
- **8. Tus derechos**, frase nueva: «Puedes desactivar los recordatorios por WhatsApp en Mi perfil en cualquier momento».

Atención: el nombre de un servicio puede revelar información sensible, por ejemplo de salud. Preguntar en la revisión legal si conviene quitar el servicio del mensaje.

## Lo que todavía no hace

- No confirma si el mensaje se entregó o se leyó: haría falta recibir avisos de Meta.
- No procesa respuestas como «BAJA»: la persona lo desactiva en Mi perfil o bloquea el número.
- La persona dueña no ve cuántos mensajes lleva en el mes.
