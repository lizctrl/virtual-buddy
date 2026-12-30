/** Navigation intent changes the first screen, never account permissions. */
export type AccountIntent = "booking" | "business";
export function serviceDestination(value: unknown) {
    return typeof value === "string" && /^\/services\/[1-9]\d*$/.test(value) ? value : null;
}
export function authNavigation(next: unknown, intent: unknown) {
    const service = serviceDestination(next);
    const purpose: AccountIntent = intent === "business" && !service ? "business" : "booking";
    const destination = service ?? (purpose === "business" ? "/dashboard" : "/explore");
    const query = new URLSearchParams({ intent: purpose });
    if (service) query.set("next", service);
    return { destination, intent: purpose, query: query.toString(), service };
}

/** Keep public service context when entering auth through the shared menu. */
export function loginHrefForPath(pathname: unknown) {
    const navigation = authNavigation(pathname, undefined);
    return navigation.service ? `/login?${navigation.query}` : "/login";
}

const privatePaths = ["/dashboard", "/admin", "/my-appointments", "/notifications", "/profile"];
export const isPrivatePath = (pathname: string) => privatePaths.some(path => pathname === path || pathname.startsWith(`${path}/`));

/** Login for a session that is missing or has just ended; the panel returns to the panel. */
export function sessionLoginHref(pathname: string, ended: boolean) {
    const business = /^\/(dashboard|admin)(\/|$)/.test(pathname);
    const base = business ? "/login?intent=business" : loginHrefForPath(pathname);
    return ended ? `${base}${base.includes("?") ? "&" : "?"}session=ended` : base;
}

/** Carries the email from sign-up to login inside this tab, never in the URL. */
const loginEmailKey = "vb:login-email";
export function rememberLoginEmail(email: string) {
    try { sessionStorage.setItem(loginEmailKey, email); } catch { /* storage may be off; the field just starts empty */ }
}
export function takeLoginEmail() {
    try {
        const email = sessionStorage.getItem(loginEmailKey);
        sessionStorage.removeItem(loginEmailKey);
        return email;
    } catch { return null; }
}
