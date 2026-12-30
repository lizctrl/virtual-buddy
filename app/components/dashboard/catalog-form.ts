import { t } from "@/app/lib/i18n";
import { maxDuration } from "@/app/lib/calendar";

export function catalogNameError(value: string, kind: "catálogo" | "servicio") {
    if (!value.trim()) return kind === "catálogo" ? t("Escribe el nombre del catálogo.") : t("Escribe el nombre del servicio.");
    return value.trim().length > 100 ? t("El nombre admite hasta 100 caracteres.") : "";
}

export function catalogDurationError(value: string) {
    const duration = Number(value);
    return !value.trim() || !Number.isInteger(duration) || duration < 1 || duration > maxDuration
        ? t("La duración debe ser un número entero de 1 a {maxDuration} minutos.", { maxDuration }) : "";
}

/** Client validation mirrors the current contract; ownership stays in the API. */
export function serviceFormFields(values: FormData, catalogIds: readonly number[]) {
    const name = String(values.get("name") ?? "").trim();
    const catalogId = Number(values.get("catalogId"));
    const duration = String(values.get("durationMinutes") ?? "");
    const errors = {
        name: catalogNameError(name, "servicio"),
        catalogId: Number.isInteger(catalogId) && catalogIds.includes(catalogId) ? "" : t("Selecciona un catálogo de este negocio."),
        durationMinutes: catalogDurationError(duration)
    };
    return { errors, data: { name, catalogId, durationMinutes: Number(duration) } };
}
