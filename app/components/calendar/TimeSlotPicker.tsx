import AppIcon from "@/app/components/ui/AppIcon";
import { calendarTimeZone } from "@/app/lib/calendar";
import type { BookingSlot } from "@/app/lib/flexible-schedule";

export const slotTime = new Intl.DateTimeFormat("es-CR", { hour: "numeric", minute: "2-digit", timeZone: calendarTimeZone });
const slotHour = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: calendarTimeZone });
const hourLabel = new Intl.DateTimeFormat("es-CR", { hour: "numeric", timeZone: "UTC" });
/** "9:30": la hora de la izquierda ya dice si es a. m. o p. m. */
const short = (value: string) => slotTime.format(new Date(value)).replace(/\s*[ap]\.?\s*m\.?$/i, "");

export const listScroll = "[&::-webkit-scrollbar]:w-2.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:border-2 [&::-webkit-scrollbar-thumb]:border-solid [&::-webkit-scrollbar-thumb]:border-white [&::-webkit-scrollbar-thumb]:bg-neutral-400";

/** Lo que distingue a un turno de los demás a la vista: duración o lugar solo si cambian, y cupos si es grupal. */
export function slotDetails(slots: BookingSlot[]) {
    const sameLength = slots.every(slot => slot.durationMinutes === slots[0].durationMinutes);
    const samePlace = slots.every(slot => slot.venue?.id === slots[0].venue?.id);
    return (slot: BookingSlot) => [
        !sameLength && `${slot.durationMinutes} min`,
        slot.remaining <= 0 ? "Completa" : slot.mode === "GROUP" && `${slot.remaining} de ${slot.capacity} cupos`,
        !samePlace && slot.venue?.name
    ].filter(text => typeof text === "string");
}

/** Un turno para elegir. `week` lo muestra sin la hora a la izquierda y, en columnas angostas, solo con su inicio. */
export function SlotOption({ slot, selected, details, onChange, week = false, day }: {
    slot: BookingSlot; selected: boolean; details: string[]; onChange: (slot: BookingSlot) => void; week?: boolean; day?: string;
}) {
    const start = slotTime.format(new Date(slot.startsAt)), end = slotTime.format(new Date(slot.endsAt));
    return <label className="block min-w-0 cursor-pointer has-disabled:cursor-not-allowed">
        <input className="peer sr-only scroll-my-4 max-lg:scroll-mb-64 lg:scroll-mt-20" type="radio" name="booking-time" value={slot.startsAt} checked={selected} disabled={slot.remaining <= 0}
            aria-label={[day, `${start} a ${end}`, ...details].filter(Boolean).join(", ")} onChange={() => onChange(slot)} />
        <span className={`flex min-h-11 min-w-0 items-center justify-between gap-3 rounded-md border-l-[3px] border-brand bg-brand-50 px-3 py-1.5 text-base text-brand-900 tabular-nums transition-colors hover:bg-brand-100 peer-checked:bg-brand peer-checked:text-white peer-checked:hover:bg-brand peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-brand-700 peer-disabled:border-neutral-300 peer-disabled:bg-neutral-100 peer-disabled:text-neutral-600 ${week ? "@2xl:px-1.5 @2xl:text-sm" : ""}`}>
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-3">
                <span className="whitespace-nowrap font-semibold">{week ? start : short(slot.startsAt)}<span className={`font-normal ${week ? "@2xl:hidden" : ""}`}> – {week ? end : short(slot.endsAt)}</span></span>
                {details.map(text => <span key={text} className={`min-w-0 text-sm [overflow-wrap:anywhere] ${week ? "@2xl:text-xs" : ""}`}>{text}</span>)}
            </span>
            {selected && <AppIcon name="success" className={`size-4 shrink-0 ${week ? "@2xl:hidden" : ""}`} />}
        </span>
    </label>;
}

/** Las horas publicadas de un día en una sola columna, en orden y agrupadas por hora como en la Agenda. En computadora la
 *  lista se desliza dentro de la tarjeta; en celular se desliza la página.
 *  Solo muestra lo que devuelve el servidor; nunca calcula turnos ni explica las horas que faltan. */
export default function TimeSlotPicker({ slots, value, onChange, disabled, label }: {
    slots: BookingSlot[]; value: string; onChange: (slot: BookingSlot) => void; disabled: boolean; label: string;
}) {
    const detailsOf = slotDetails(slots);
    const byHour = new Map<number, BookingSlot[]>();
    for (const slot of slots) {
        const hour = Number(slotHour.format(new Date(slot.startsAt)));
        byHour.set(hour, [...(byHour.get(hour) ?? []), slot]);
    }

    return <fieldset disabled={disabled} className="min-w-0">
        <legend className="sr-only">{label}</legend>
        {/* A styled scrollbar stays visible on macOS, so the list reads as scrollable. */}
        <div className={`relative rounded-xl border border-neutral-200 lg:max-h-[27rem] lg:overflow-y-auto lg:overscroll-contain ${listScroll}`}>
            {[...byHour].map(([hour, row]) => <div key={hour} className="grid grid-cols-[3.75rem_minmax(0,1fr)] border-b border-neutral-100 last:border-b-0">
                <span aria-hidden="true" className="px-2 pt-4 text-right text-xs whitespace-nowrap text-neutral-600">{hourLabel.format(Date.UTC(2000, 0, 1, hour))}</span>
                <div className="min-w-0 space-y-1 border-l border-neutral-200 p-1">
                    {row.map(slot => <SlotOption key={`${slot.id ?? "weekly"}-${slot.startsAt}`} slot={slot} selected={value === slot.startsAt} details={detailsOf(slot)} onChange={onChange} />)}
                </div>
            </div>)}
        </div>
    </fieldset>;
}
