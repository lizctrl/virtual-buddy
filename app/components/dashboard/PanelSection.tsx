import type { ReactNode } from "react";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";

const tones = { petrol: "bg-brand-50", sand: "bg-warning-50/60", green: "bg-success-50" };

/** Sección pastel con icono, título y una tarjeta blanca dentro. `aside` va a la derecha del título. */
export default function PanelSection({ id, icon, title, text, textId, tone, aside, className = "", children }: {
    id: string; icon: AppIconName; title: string; text: string; textId?: string; tone: keyof typeof tones; aside?: ReactNode; className?: string; children: ReactNode;
}) {
    return <section aria-labelledby={id} className={`flex min-w-0 flex-col rounded-card border border-line/70 p-3 sm:p-5 ${tones[tone]} ${className}`}>
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-white text-brand"><AppIcon name={icon} className="size-5" /></span>
            <div className="min-w-0 flex-1 basis-40">
                <h2 id={id} tabIndex={-1} className="text-lg leading-tight font-bold break-words text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700">{title}</h2>
                <p id={textId} className="text-sm text-neutral-600">{text}</p>
            </div>
            {aside}
        </div>
        <div className="min-w-0 flex-1 rounded-2xl border border-line bg-white p-4 sm:p-5">{children}</div>
    </section>;
}

/** Dice si los clientes ya ven ese dato. */
export function PublishedChip({ on, yes, no }: { on: boolean; yes: string; no: string }) {
    return <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${on ? "bg-success-100 text-success-900" : "border border-line bg-white text-neutral-700"}`}>
        {on && <AppIcon name="success" className="size-3.5 stroke-[2.5]" />}{on ? yes : no}</span>;
}

export const savedNotice = "rounded-xl bg-success-100 px-3 py-2 text-sm font-semibold text-success-900 focus-visible:outline-2 focus-visible:outline-brand-600";
export const failedNotice = "rounded-xl bg-danger-50 px-3 py-2 text-sm break-words text-danger-800 focus-visible:outline-2 focus-visible:outline-brand-600";
