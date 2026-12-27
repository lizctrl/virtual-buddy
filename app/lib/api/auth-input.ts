import { legalVersions } from "@/app/lib/legal";

export function emailInput(value: unknown) {
    if (typeof value !== "string") return null;
    const email = value.toLowerCase().trim();
    return !email.includes("@") || /\s/.test(email) ? null : email;
}

export const validNewPassword = (value: unknown): value is string =>
    typeof value === "string" && value.length >= 8 && value.length <= 100;

/** Validate existing auth fields before string operations or bcrypt. */
export function authCredentials(value: unknown) {
    if (!value || typeof value !== "object") return null;
    const body = value as Record<string, unknown>;
    const email = emailInput(body.email);
    if (!email || typeof body.password !== "string" || !body.password) return null;
    return { email, password: body.password };
}

export function registrationInput(value: unknown) {
    const credentials = authCredentials(value);
    if (!credentials || !validNewPassword(credentials.password)) return null;
    const body = value as Record<string, unknown>;
    if (typeof body.name !== "string" || !body.name.trim() ||
        typeof body.last_name !== "string" || typeof body.phone !== "string") return null;
    return {
        ...credentials, name: body.name.trim(), last_name: body.last_name.trim(), phone: body.phone.trim()
    };
}

export const legalAcceptanceError = "Acepta la política de privacidad y las condiciones de uso vigentes. Si ya las aceptaste, recarga la página.";

/** Both current versions must be accepted: a page left open with an older text has to reload. */
export function legalAcceptancesInput(value: unknown) {
    const body = (value ?? {}) as Record<string, unknown>;
    if (body.privacyVersion !== legalVersions.privacy || body.termsVersion !== legalVersions.terms) return null;
    return Object.entries(legalVersions).map(([document, version]) => ({ document, version }));
}
