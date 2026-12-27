import { legalVersions } from "@/app/lib/legal";

/** Validate existing auth fields before string operations or bcrypt. */
export function authCredentials(value: unknown) {
    if (!value || typeof value !== "object") return null;
    const body = value as Record<string, unknown>;
    if (typeof body.email !== "string" || typeof body.password !== "string") return null;
    const email = body.email.toLowerCase().trim();
    if (!email || !body.password || !email.includes("@") || /\s/.test(email)) return null;
    return { email, password: body.password };
}

export function registrationInput(value: unknown) {
    const credentials = authCredentials(value);
    if (!credentials || credentials.password.length < 8 || credentials.password.length > 100) return null;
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
