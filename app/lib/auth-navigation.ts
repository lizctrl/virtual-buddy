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
