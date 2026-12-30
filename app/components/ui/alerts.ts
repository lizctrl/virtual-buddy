import { t } from "@/app/lib/i18n";
import type { ApiResult } from "@/app/lib/api/client";

/**
 * Avisos y confirmaciones de toda la aplicación. SweetAlert2 se descarga aparte y su estilo vive en `swal.ts` y `swal.css`.
 *
 * - Modal (`showSuccess`): citas, oferta, acceso y todo lo que se elimina o bloquea.
 * - Compacto (`showToast`): ajustes frecuentes que se pueden volver a cambiar.
 * - Los errores de un campo se quedan junto al campo; lo que falla en el servidor va en `runRequest` o `confirmAction`.
 *
 * Cada operación avisa una sola vez, y solo con la respuesta del servidor. `title` siempre es un texto fijo; los datos
 * de personas van en `text` o `details`, que entran como texto.
 */
type Swals = typeof import("./swal");
let ready: Promise<Swals> | null = null;
const load = () => ready ??= import("./swal").catch(error => { ready = null; throw error; });
/** Se pide al abrir la aplicación: así también puede avisar que se perdió la conexión. */
export const preloadAlerts = () => { void load().catch(() => {}); };

export interface Message { title: string; text?: string; details?: [string, string | undefined][]; /** En vez de «Entendido». */ button?: string; /** Segundo botón. */ secondary?: string }

/** Quien inició la acción. Mientras se guarda su botón se deshabilita y pierde el foco; al terminar lo recupera. */
let origin: HTMLElement | null = null;
/** `fresh` al empezar una acción: lo que inició la anterior ya no cuenta. */
function rememberOrigin(fresh = false) {
    const active = document.activeElement;
    if (fresh) origin = null;
    if (active instanceof HTMLElement && active !== document.body && !active.closest(".swal2-container")) origin = active;
}
function restoreOrigin(retry = true) {
    const lost = !document.activeElement || document.activeElement === document.body;
    if (!lost) return;
    // Quien llamó todavía no vuelve a habilitar su botón.
    if (retry && origin?.isConnected && origin.matches(":disabled")) return void window.setTimeout(restoreOrigin, 50, false);
    const target = origin?.isConnected && !origin.matches(":disabled") ? origin : document.getElementById("main-content");
    target?.focus({ preventScroll: true });
}

async function show(icon: "success" | "error" | "warning" | "info", { title, text = "", details = [], button = t("Entendido"), secondary }: Message) {
    rememberOrigin();
    const { fireSwal, Swal, swalDetails } = await load();
    const { result, closed } = await fireSwal({
        icon, title, html: swalDetails(text, details), confirmButtonText: button,
        ...(secondary && { showCancelButton: true, cancelButtonText: secondary })
    });
    await closed;
    restoreOrigin();
    return result.dismiss === Swal.DismissReason.cancel;
}
/** Se cumplen al cerrarse, con true si la persona eligió el segundo botón. */
export const showSuccess = (message: Message) => show("success", message);
export const showError = (message: Message) => show("error", message);
export const showWarning = (message: Message) => show("warning", message);
export const showInfo = (message: Message) => show("info", message);

/** Aviso compacto. Se cumple con true si usó el botón, p. ej. «Deshacer». */
export const showToast = async (title: string, options: { icon?: "success" | "info"; action?: string } = {}) => (await load()).fireToast({ title, ...options });

/** Modal de espera, sin forma de cerrarlo. Devuelve la función que lo quita. */
export async function showLoading(title: string) {
    const { fireSwal, Swal } = await load();
    let open = true;
    void fireSwal({ title, text: t("Espera un momento, no cierres esta página."), busyText: t("Procesando…"), didOpen: () => Swal.showLoading() }).then(() => { open = false; });
    return () => { if (open) Swal.close(); };
}
export const closeAlerts = () => { void ready?.then(({ closeModal }) => closeModal()).catch(() => {}); };

type Failure = Extract<ApiResult<unknown>, { ok: false }>;
/** Solo se ofrece repetir lo que puede salir bien sin cambiar nada: sin conexión o con el servidor caído. */
const retryable = ({ status }: Failure) => status === 0 || status >= 500;
/**
 * Explica por qué no se pudo guardar. Con `retry`, ofrece repetir y se cumple con true si la persona lo pide. Con la sesión vencida no muestra nada:
 * la aplicación ya lleva a iniciar sesión y lo explica ahí.
 */
export async function showFailure(title: string, result: Failure, retry = false) {
    if (result.status === 401) return false;
    if (!retry || !retryable(result)) { await showError({ title, text: result.message }); return false; }
    return showError({ title, text: result.message, secondary: t("Reintentar") });
}

/**
 * Para formularios que explican sus propios errores, como una contraseña incorrecta: solo avisa lo que no depende de lo escrito
 * (sin conexión, servidor caído o demasiados intentos). False: quien llama lo muestra junto al formulario.
 */
export async function showServiceFailure(title: string, result: Failure) {
    if (!retryable(result) && result.status !== 429) return false;
    try { await showError({ title, text: result.message }); return true; } catch { return false; }
}

/** El cargador aparece solo si tarda: en lo rápido, un parpadeo estorba más de lo que informa. */
const slow = 600;

/**
 * Envía una operación sin confirmación previa. Muestra el cargador si tarda y el error si falla; el éxito lo anuncia quien
 * llama, después de actualizar la pantalla.
 */
export async function runRequest<T>({ busy, failed, request }: { busy: string; /** «No pudimos guardar los cambios» */ failed: string; request: () => Promise<ApiResult<T>> }): Promise<ApiResult<T>> {
    rememberOrigin(true);
    for (;;) {
        let loader: Promise<() => void> | undefined;
        const timer = window.setTimeout(() => { loader = showLoading(busy); loader.catch(() => {}); }, slow);
        const result = await request().finally(() => window.clearTimeout(timer));
        // El cargador se va antes de mostrar cualquier resultado.
        if (loader) (await loader.catch(() => null))?.();
        if (result.ok || !await showFailure(failed, result, true)) return result;
    }
}

export interface Confirmation<T> extends Omit<Message, "button" | "secondary"> {
    action: string; busy: string; failed: string; cancel?: string;
    /** Rojo: borra, cancela o bloquea. */ danger?: boolean;
    /** `question` cuando solo se revisa un resumen. */ icon?: "warning" | "question";
    /** Un texto que acompaña la acción. Con `required`, el mensaje si se deja vacío. */
    reason?: { label: string; placeholder: string; help: string; required?: string };
    request: (reason: string) => Promise<ApiResult<T>>;
}

/**
 * Pregunta, ejecuta y devuelve la respuesta. Null: la persona canceló, pulsó Escape o cerró, y no se envió nada.
 * Si falla, explica el motivo; al reintentar vuelve a la pregunta con el motivo ya escrito.
 */
export async function confirmAction<T>({ title, text = "", details = [], action, busy, failed, cancel = t("Cancelar"), danger = false, icon = "warning", reason, request }: Confirmation<T>): Promise<ApiResult<T> | null> {
    rememberOrigin(true);
    const { fireSwal, Swal, swalDetails } = await load();
    let written = "";
    for (;;) {
        // SweetAlert2 puede recibir la misma acción dos veces; solo sale una solicitud.
        let pending: Promise<ApiResult<T>> | null = null;
        const { result, closed } = await fireSwal<ApiResult<T>>({
            icon, title, html: swalDetails(text, details), danger, busyText: busy, confirmButtonText: action,
            showCancelButton: true, cancelButtonText: cancel, focusCancel: danger && !reason, showLoaderOnConfirm: true,
            ...(reason && {
                input: "textarea" as const, inputLabel: reason.label, inputValue: written, inputPlaceholder: reason.placeholder,
                inputAttributes: { rows: "2", maxlength: "500", "aria-describedby": "vb-swal-reason-help" },
                inputValidator: (value: string) => reason.required && !value.trim() ? reason.required : null,
                didOpen: () => {
                    const help = document.createElement("p");
                    help.id = "vb-swal-reason-help";
                    help.className = "vb-swal-help";
                    help.textContent = reason.help;
                    Swal.getInput()?.after(help);
                }
            }),
            preConfirm: (value: unknown) => {
                written = reason ? String(value ?? "") : "";
                return pending ??= request(written.trim());
            }
        });
        if (!result.isConfirmed) { await closed; restoreOrigin(); return null; }
        const answer = result.value!;
        if (answer.ok || !await showFailure(failed, answer, true)) return answer;
    }
}

/** Cambios sin guardar. True: la persona decidió perderlos. */
export async function confirmDiscard({ title, text }: { title: string; text: string }) {
    rememberOrigin(true);
    const { fireSwal } = await load();
    const { result, closed } = await fireSwal({
        icon: "warning", title, text, danger: true, confirmButtonText: t("Descartar y salir"),
        showCancelButton: true, cancelButtonText: t("Seguir editando"), focusCancel: true
    });
    await closed;
    if (!result.isConfirmed) restoreOrigin();
    return result.isConfirmed;
}
