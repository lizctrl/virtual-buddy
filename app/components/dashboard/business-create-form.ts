import { t } from "@/app/lib/i18n";
import { businessLocation } from "@/app/lib/costa-rica-locations";

export function businessCreateFields(name: string, description: string, canton: FormDataEntryValue | null) {
    const errors: { name?: string; description?: string; cantonCode?: string } = {};
    const normalizedName = name.trim();
    const normalizedDescription = description.trim();
    if (!normalizedName) errors.name = t("Escribe el nombre del negocio.");
    else if (normalizedName.length > 100) errors.name = t("El nombre admite hasta 100 caracteres.");
    if (!normalizedDescription) errors.description = t("Escribe una descripción del negocio.");
    else if (normalizedDescription.length > 1000) errors.description = t("La descripción admite hasta 1000 caracteres.");
    const cantonCode = canton === null || canton === "" ? null : Number(canton);
    if (cantonCode !== null && (!Number.isInteger(cantonCode) || !businessLocation(cantonCode))) {
        errors.cantonCode = t("Selecciona un cantón válido.");
    }
    return { errors, data: { name: normalizedName, description: normalizedDescription, cantonCode } };
}
