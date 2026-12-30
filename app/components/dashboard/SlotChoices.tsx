import type { BookingSlot } from "@/app/lib/flexible-schedule";
import { t } from "@/app/lib/i18n";
import { clockTime } from "./agenda-events";

export const slotKey = (slot: BookingSlot) => `${slot.id ?? "weekly"}-${slot.startsAt}`;

/** Horas libres de un día para reprogramar o agendar. Solo muestra lo que devolvió el servidor. */
export default function SlotChoices({ slots, value, onChange, name, compact = false }: {
    slots: BookingSlot[]; value: BookingSlot | null; onChange: (slot: BookingSlot) => void; name: string; /** Dentro de un panel que ya se desplaza. */ compact?: boolean;
}) {
    const manyVenues = new Set(slots.map(item => item.venue?.id)).size > 1;
    return <div className={compact ? "grid grid-cols-2 gap-2 min-[380px]:grid-cols-3 sm:grid-cols-4" : "-mx-1 grid max-h-56 grid-cols-2 gap-2 overflow-y-auto p-1 min-[380px]:grid-cols-3"}>
        {slots.map(item => <label key={slotKey(item)} className="relative min-w-0 cursor-pointer">
            <input type="radio" name={name} className="peer sr-only" checked={!!value && slotKey(value) === slotKey(item)} onChange={() => onChange(item)} />
            <span className={`flex flex-col items-center justify-center rounded-lg border ${compact ? "border-line" : "border-field"} bg-surface px-1 text-center font-semibold text-ink hover:bg-brand-50 peer-checked:border-brand peer-checked:bg-brand peer-checked:text-on-brand peer-checked:hover:bg-brand-strong peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-700 ${compact ? "min-h-11 py-1 text-sm" : "min-h-12 py-2 text-base"}`}>
                {clockTime.format(new Date(item.startsAt))}
                {item.mode === "GROUP" && <span className="text-xs font-medium">{item.remaining} {item.remaining === 1 ? t("cupo") : t("cupos")}</span>}
                {manyVenues && item.venue && <span className="max-w-full text-xs font-medium break-words">{item.venue.name}</span>}
            </span>
        </label>)}
    </div>;
}
