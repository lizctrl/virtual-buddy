import { calendarTimeZone } from "@/app/lib/calendar";
import type { BookingSlot } from "@/app/lib/flexible-schedule";

export const slotTime = new Intl.DateTimeFormat("es-CR", { hour: "numeric", minute: "2-digit", timeZone: calendarTimeZone });
const slotHour = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: calendarTimeZone });
const parts = [{ label: "Mañana", until: 12 }, { label: "Tarde", until: 18 }, { label: "Noche", until: 24 }];

/** Horas publicadas de un solo día. Solo muestra lo que devuelve el servidor; nunca calcula turnos. */
export default function TimeSlotPicker({ slots, value, onChange, disabled, label }: {
    slots: BookingSlot[]; value: string; onChange: (slot: BookingSlot) => void; disabled: boolean; label: string;
}) {
    const sameLength = slots.every(slot => slot.durationMinutes === slots[0].durationMinutes);
    const samePlace = slots.every(slot => slot.venue?.id === slots[0].venue?.id);
    const groups = parts.map((part, index) => ({ ...part, slots: slots.filter(slot => {
        const hour = Number(slotHour.format(new Date(slot.startsAt)));
        return hour < part.until && hour >= (parts[index - 1]?.until ?? 0);
    }) })).filter(part => part.slots.length);

    return <fieldset disabled={disabled} className="relative min-w-0 space-y-4">
        <legend className="sr-only">{label}</legend>
        {groups.map(part => <div key={part.label} role="group" aria-label={part.label}>
            <p aria-hidden="true" className="mb-2 text-sm font-medium text-neutral-600">{part.label}</p>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(5.75rem,1fr))] gap-2">
                {part.slots.map(slot => {
                    const full = slot.remaining <= 0, selected = value === slot.startsAt;
                    const start = slotTime.format(new Date(slot.startsAt)), end = slotTime.format(new Date(slot.endsAt));
                    const details = [
                        !sameLength && `${slot.durationMinutes} min`,
                        full ? "Completa" : slot.mode === "GROUP" && `${slot.remaining} de ${slot.capacity} cupos`,
                        !samePlace && slot.venue?.name
                    ].filter(Boolean);
                    return <label key={`${slot.id ?? "weekly"}-${slot.startsAt}`} className="min-w-0 cursor-pointer has-disabled:cursor-not-allowed">
                        <input className="peer sr-only" type="radio" name="booking-time" value={slot.startsAt} checked={selected} disabled={full}
                            aria-label={[`${start} a ${end}`, ...details].join(", ")} onChange={() => onChange(slot)} />
                        <span className="flex h-full min-h-11 min-w-0 flex-col items-center justify-center rounded-control border border-line bg-white px-1 py-2 text-center text-sm font-semibold text-ink tabular-nums transition-colors hover:border-brand hover:bg-brand-50 peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white peer-checked:hover:bg-brand peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-700 peer-disabled:bg-neutral-100 peer-disabled:text-neutral-600">
                            <span className="whitespace-nowrap">{selected && <span aria-hidden="true">✓ </span>}{start}</span>
                            {details.map(text => <span key={String(text)} className="block max-w-full text-xs font-normal break-words">{text}</span>)}
                        </span>
                    </label>;
                })}
            </div>
        </div>)}
    </fieldset>;
}
