export const panelPrimary = "inline-flex min-h-(--app-control) items-center justify-center gap-2 rounded-control bg-brand px-3.5 py-2 text-sm font-semibold text-on-brand hover:bg-brand-strong active:bg-brand-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50";
export const panelSecondary = "inline-flex min-h-(--app-control) items-center justify-center gap-2 rounded-control border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink hover:border-neutral-300 hover:bg-neutral-50 active:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50";

/** Filtro sobre una lista. `aria-pressed` marca el elegido en menta; el contador va en `panelCount`. */
export const panelFilter = "flex min-h-(--app-control) max-w-full items-center gap-2 group/filter rounded-control border border-transparent px-3 py-1.5 text-left text-sm font-medium text-neutral-700 hover:bg-neutral-100 hover:text-ink aria-pressed:bg-brand-soft aria-pressed:font-semibold aria-pressed:text-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50";

export const panelCount = "shrink-0 rounded-full bg-neutral-100 px-2 text-xs leading-5 font-medium tabular-nums text-neutral-700 group-aria-pressed/filter:bg-surface group-aria-pressed/filter:text-brand-strong";

/** Larger buttons for the alert-style steps: "go back" first, the action last. */
const alertBase = "min-h-12 flex-1 rounded-control px-4 py-2 text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50";
export const alertButton = `${alertBase} basis-36 text-on-brand`;
export const alertSecondary = `${alertBase} basis-24 border border-field bg-surface text-ink hover:bg-neutral-50 focus-visible:outline-brand-700`;

/** Rayado suave de un día cerrado en los calendarios. */
export const closedDay = "bg-canvas bg-[repeating-linear-gradient(135deg,transparent_0_6px,var(--app-hatch)_6px_7px)]";
