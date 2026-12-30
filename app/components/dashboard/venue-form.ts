import { t } from "@/app/lib/i18n";
export type VenueDraft = { name: string; address: string; information: string };

/** Mirror existing text limits; the server still checks ownership and reservations. */
export function venueDraftError(draft: VenueDraft): { field: keyof VenueDraft; message: string } | null {
    if (!draft.name.trim() || draft.name.trim().length > 100)
        return { field: "name", message: t("Escribe un nombre de 1 a 100 caracteres para el lugar.") };
    if (draft.address.trim().length > 500)
        return { field: "address", message: t("La dirección no puede superar los 500 caracteres.") };
    if (draft.information.trim().length > 500)
        return { field: "information", message: t("La información adicional no puede superar los 500 caracteres.") };
    return null;
}
