/** Tells the shell that a request was answered "no session", from any screen. */
const eventName = "virtual-buddy:unauthenticated";

export function announceUnauthenticated() {
    if (typeof window !== "undefined") window.dispatchEvent(new Event(eventName));
}
export function onUnauthenticated(listener: () => void) {
    window.addEventListener(eventName, listener);
    return () => window.removeEventListener(eventName, listener);
}
