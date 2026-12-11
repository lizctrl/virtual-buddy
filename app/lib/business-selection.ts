/** A tab-local preference, never an ownership or authorization decision. */
export function restoreBusinessSelection(userId: number, businessIds: number[], current: number | null = null) {
    if (current !== null && businessIds.includes(current)) return current;
    try {
        const stored = window.sessionStorage.getItem(`virtual-buddy:business:${userId}`);
        const id = stored && /^\d+$/.test(stored) ? Number(stored) : null;
        if (id !== null && businessIds.includes(id)) return id;
    } catch {
        // Storage can be unavailable; the server's list still drives the panel.
    }
    return businessIds[0] ?? null;
}

export function rememberBusinessSelection(userId: number, businessId: number) {
    try {
        window.sessionStorage.setItem(`virtual-buddy:business:${userId}`, String(businessId));
    } catch {
        // A blocked or full storage must never prevent business management.
    }
}
