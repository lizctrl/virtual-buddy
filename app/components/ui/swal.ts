import Swal from "sweetalert2/dist/sweetalert2.js";
import type { SweetAlertOptions, SweetAlertResult } from "sweetalert2";
import "sweetalert2/dist/sweetalert2.css";
import "./swal.css";

/** Cargar con `import()`: la librería solo se descarga donde se usa. */
export { Swal };

/** Trazos de Lucide `message-circle`. SweetAlert2 recibe el icono como texto. */
export const messageIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/></svg>';
export const clockIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>';

type SwalOptions = SweetAlertOptions & {
    /** Botones uno debajo del otro, con la opción de cancelar discreta al final. */ stacked?: boolean;
    /** Texto junto al cargador. */ busyText?: string;
};

/**
 * Único punto de entrada a SweetAlert2: aplica el estilo de Virtual Buddy y las protecciones comunes.
 * `closed` se cumple cuando el diálogo ya se fue y devolvió el foco. Pasar los datos de personas con `text` o como
 * elementos, nunca dentro de `title` o `html` en texto.
 */
export async function fireSwal<T>({ stacked = false, busyText = "Procesando…", customClass, didClose, ...options }: SwalOptions) {
    let markClosed!: () => void;
    const closed = new Promise<void>(resolve => { markClosed = resolve; });
    const idle = () => !Swal.isLoading();
    const result = await Swal.fire({
        buttonsStyling: false, heightAuto: false, scrollbarPadding: false, reverseButtons: !stacked,
        allowOutsideClick: idle, allowEscapeKey: idle,
        // Escucha en la ventana: Escape y Tab siguen funcionando aunque un clic en el fondo haya quitado el foco.
        keydownListenerCapture: true,
        loaderHtml: `<span class="vb-swal-spinner" aria-hidden="true"></span><span>${busyText}</span>`,
        ...options,
        customClass: {
            container: "vb-swal-container", popup: "vb-swal", actions: stacked ? "vb-swal-stack" : "",
            confirmButton: "vb-swal-button vb-swal-primary", denyButton: "vb-swal-button vb-swal-secondary",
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
        didClose: () => { didClose?.(); markClosed(); }
    } as SweetAlertOptions) as SweetAlertResult<T>;
    return { result, closed };
}
