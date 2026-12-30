import { ChevronLeft, ChevronRight } from "lucide-react";
import { t } from "@/app/lib/i18n";
import type { ReactNode } from "react";

export const calendarControl = "inline-flex min-h-(--app-control) min-w-(--app-control) items-center justify-center rounded-control border border-line bg-surface px-3 text-sm font-medium text-ink hover:border-neutral-300 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-40 aria-disabled:cursor-default aria-disabled:opacity-40";

export default function CalendarToolbar({ label, unit = t("mes"), onMove, onToday, children, compact = false, atStart = false }: {
    label: ReactNode; unit?: string; onMove: (offset: number) => void; onToday?: () => void; children?: ReactNode; compact?: boolean;
    /** Nothing to choose before this period. The button keeps the focus, so it is not `disabled`. */ atStart?: boolean;
}) {
    return <div className={`flex flex-wrap items-center justify-between gap-x-2 gap-y-3 text-neutral-900 ${compact ? "py-2 lg:py-1" : "py-4 sm:gap-x-4"}`}>
        <p aria-live="polite" className={`min-w-0 flex-1 basis-0 text-lg max-[22rem]:basis-full font-semibold tracking-tight first-letter:uppercase sm:flex-none sm:basis-auto ${compact ? "" : "sm:text-xl"}`}>{label}</p>
        {children && <div className="order-last w-full max-w-full sm:order-none sm:w-auto">{children}</div>}
        <div className="flex shrink-0 gap-1">
            <button type="button" className={calendarControl} aria-label={t("{unit} anterior", { unit })} aria-disabled={atStart || undefined} onClick={() => { if (!atStart) onMove(-1); }}><ChevronLeft aria-hidden="true" className="size-4" /></button>
            {onToday && <button type="button" className={calendarControl} onClick={onToday}>{t("Hoy")}</button>}
            <button type="button" className={calendarControl} aria-label={t("{unit} siguiente", { unit })} onClick={() => onMove(1)}><ChevronRight aria-hidden="true" className="size-4" /></button>
        </div>
    </div>;
}
