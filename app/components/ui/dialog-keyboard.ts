import type { KeyboardEvent } from "react";

/** Keep keyboard focus in the native dialog, including browser boundary cases. */
export function trapDialogFocus(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab" || event.ctrlKey || event.metaKey || event.altKey) return;
    const panel = event.currentTarget;
    const controls = [...panel.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]')]
        .filter(control => control.getClientRects().length > 0);
    const first = controls[0], last = controls.at(-1);
    const active = panel.ownerDocument.activeElement;
    if (!first) { event.preventDefault(); panel.focus(); }
    else if (event.shiftKey && (active === first || active === panel || !panel.contains(active))) {
        event.preventDefault(); last?.focus();
    } else if (!event.shiftKey && (active === last || active === panel || !panel.contains(active))) {
        event.preventDefault(); first.focus();
    }
}
