import { t } from "@/app/lib/i18n";
/** Existing profile editor limits. Authorization and credential changes stay server-side. */
export function profileFields(values: FormData) {
    const data = {
        name: String(values.get("name") ?? "").trim(),
        last_name: String(values.get("last_name") ?? "").trim(),
        phone: String(values.get("phone") ?? "").trim()
    };
    const errors: Partial<Record<keyof typeof data, string>> = {};
    if (!data.name) errors.name = t("Escribe tu nombre.");
    else if (data.name.length > 100) errors.name = t("El nombre admite hasta 100 caracteres.");
    if (data.last_name.length > 100) errors.last_name = t("Los apellidos admiten hasta 100 caracteres.");
    if (data.phone.length > 50) errors.phone = t("El teléfono admite hasta 50 caracteres.");
    return { data, errors };
}
