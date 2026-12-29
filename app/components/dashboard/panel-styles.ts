export const panelPrimary = "inline-flex min-h-(--app-control) items-center justify-center gap-2 rounded-control bg-brand px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50";
export const panelSecondary = "inline-flex min-h-(--app-control) items-center justify-center gap-2 rounded-control border border-line bg-white px-3 py-2 text-sm font-semibold text-brand-800 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50";

/** Filter pill above a list; the caller adds the selected or idle colors. */
export const panelFilter = "flex min-h-(--app-control) max-w-full items-center gap-2 rounded-control px-3.5 py-2 text-left text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50";

/** Larger buttons for the alert-style steps: "go back" first, the action last. */
const alertBase = "min-h-12 flex-1 rounded-control px-4 py-2 text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50";
export const alertButton = `${alertBase} basis-36 text-white`;
export const alertSecondary = `${alertBase} basis-24 border border-field bg-white text-ink hover:bg-neutral-50 focus-visible:outline-brand-700`;

/** Rayado suave de un día cerrado en los calendarios. */
export const closedDay = "bg-neutral-50 bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgb(16_40_45/0.05)_6px_7px)]";
