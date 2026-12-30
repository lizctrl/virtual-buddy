import Swal from "sweetalert2/dist/sweetalert2.js";
import type { SweetAlertOptions, SweetAlertResult } from "sweetalert2";
import "sweetalert2/dist/sweetalert2.css";
import { t } from "@/app/lib/i18n";
import "./swal.css";

/** Cargar con `import()`: la librería solo se descarga donde se usa. */
export { Swal };

/** Trazos de Lucide `message-circle`. SweetAlert2 recibe el icono como texto. */
export const messageIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/></svg>';
export const clockIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>';

type SwalOptions = SweetAlertOptions & {
    /** Botones uno debajo del otro, con la opción de cancelar discreta al final. */ stacked?: boolean;
    /** Texto junto al cargador. */ busyText?: string;
    /** El botón principal borra, cancela o bloquea algo. */ danger?: boolean;
};

/** El modal abierto o cerrándose. Un aviso compacto espera a que termine: SweetAlert2 solo muestra uno a la vez. */
let modal: Promise<void> | null = null;

/** `showModal()` deja inerte todo lo demás, sin importar el z-index. Si ya hay un `<dialog>` abierto, el Swal va dentro de otro, encima. */
let host: HTMLDialogElement | null = null;
function layer() {
    if (host?.isConnected) return host;
    if (!document.querySelector("dialog[open]")) return undefined;
    const top = document.createElement("dialog");
    top.className = "vb-swal-host";
    // SweetAlert2 decide si Escape cierra; el navegador no debe cerrar esta capa por su cuenta.
    top.addEventListener("cancel", event => event.preventDefault());
    top.addEventListener("close", () => { if (top.isConnected && top.querySelector(".swal2-container")) top.showModal(); });
    document.body.append(top);
    top.showModal();
    return host = top;
}
function removeLayer() {
    if (!host || host.querySelector(".swal2-container")) return;
    // Cerrarla antes de quitarla devuelve el foco a donde estaba.
    const top = host;
    host = null;
    top.close();
    top.remove();
}

/** Un mensaje y sus datos. Todo entra como texto, nunca como HTML. */
export function swalDetails(text: string, rows: [string, string | undefined][]) {
    const content = document.createElement("div"), message = document.createElement("p"), details = document.createElement("dl");
    message.textContent = text;
    if (text) content.append(message);
    details.className = "vb-swal-details";
    for (const [label, value] of rows) {
        if (!value) continue;
        const row = document.createElement("div"), term = document.createElement("dt"), data = document.createElement("dd");
        term.textContent = label;
        data.textContent = value;
        row.append(term, data);
        details.append(row);
    }
    if (details.childElementCount) content.append(details);
    return content;
}

/**
 * Único punto de entrada a SweetAlert2: aplica el estilo de Virtual Buddy y las protecciones comunes.
 * `closed` se cumple cuando el diálogo ya se fue y devolvió el foco. Pasar los datos de personas con `text` o como
 * elementos, nunca dentro de `title` o `html` en texto.
 */
export async function fireSwal<T>({ stacked = false, busyText = t("Procesando…"), danger = false, customClass, didClose, ...options }: SwalOptions) {
    let markClosed!: () => void;
    const closed = new Promise<void>(resolve => { markClosed = resolve; });
    modal = closed;
    void closed.then(() => { if (modal === closed) modal = null; });
    const idle = () => !Swal.isLoading();
    const target = layer();
    const result = await Swal.fire({
        ...(target && { target }),
        buttonsStyling: false, heightAuto: false, scrollbarPadding: false, reverseButtons: !stacked,
        allowOutsideClick: idle, allowEscapeKey: idle,
        // Escucha en la ventana: Escape y Tab siguen funcionando aunque un clic en el fondo haya quitado el foco.
        keydownListenerCapture: true,
        loaderHtml: `<span class="vb-swal-spinner" aria-hidden="true"></span><span>${busyText}</span>`,
        ...options,
        customClass: {
            container: "vb-swal-container", popup: "vb-swal", actions: stacked ? "vb-swal-stack" : "",
            confirmButton: `vb-swal-button ${danger ? "vb-swal-danger" : "vb-swal-primary"}`, denyButton: "vb-swal-button vb-swal-secondary",
            cancelButton: `vb-swal-button ${stacked ? "vb-swal-quiet" : "vb-swal-secondary"}`,
            ...(typeof customClass === "object" ? customClass : {})
        },
        // `didOpen` llega unos milisegundos después y dejaría pasar ese segundo clic.
        willOpen: () => {
            const container = Swal.getContainer();
            const opened = performance.now();
            // El segundo clic de un doble clic, o Enter sostenido, no debe responder un diálogo que acaba de aparecer.
            container?.addEventListener("click", event => {
                if (event.detail > 1 && performance.now() - opened < 500) { event.preventDefault(); event.stopImmediatePropagation(); }
            }, true);
            container?.addEventListener("keydown", event => {
                if (event.repeat && event.key === "Enter" && !(event.target instanceof HTMLTextAreaElement)) event.preventDefault();
            }, true);
        },
        didClose: () => { removeLayer(); didClose?.(); markClosed(); }
    } as SweetAlertOptions) as SweetAlertResult<T>;
    return { result, closed };
}

/** Aviso compacto: no bloquea ni toma el foco. Se cumple con true si la persona usó su botón. */
export async function fireToast({ title, icon = "success", action }: { title: string; icon?: "success" | "info"; action?: string }) {
    while (modal) await modal;
    const result = await Swal.fire({
        toast: true, position: "top-end", icon, title, buttonsStyling: false,
        // Con un botón hay que dar tiempo de alcanzarlo.
        timer: action ? 8000 : 3000, timerProgressBar: true,
        showConfirmButton: !!action, confirmButtonText: action,
        customClass: { container: "vb-swal-container", popup: "vb-swal-toast", confirmButton: "vb-swal-link" },
        didOpen: toast => {
            toast.addEventListener("mouseenter", Swal.stopTimer);
            toast.addEventListener("mouseleave", Swal.resumeTimer);
            toast.addEventListener("focusin", Swal.stopTimer);
            toast.addEventListener("focusout", Swal.resumeTimer);
        }
    });
    return result.isConfirmed;
}

/** Al salir de la pantalla se va el modal; el aviso compacto sigue, porque suele contar lo que se acaba de hacer. */
export function closeModal() { if (Swal.isVisible() && !document.querySelector(".swal2-popup.swal2-toast")) Swal.close(); }
