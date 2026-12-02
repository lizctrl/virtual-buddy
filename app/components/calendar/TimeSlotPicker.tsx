import { calendarTimeZone } from "@/app/lib/calendar";
import type { BookingSlot } from "@/app/lib/flexible-schedule";

const timeLabel = new Intl.DateTimeFormat("es-CR", { hour: "numeric", minute: "2-digit", timeZone: calendarTimeZone });

export default function TimeSlotPicker({ slots, value, onChange, disabled }: {
    slots: BookingSlot[]; value: string; onChange: (slot: BookingSlot) => void; disabled: boolean;
}) {
    return <fieldset disabled={disabled}>
        <legend className="mb-2 font-semibold text-slate-900">2. Elige una hora</legend>
        <div className="grid gap-2 sm:grid-cols-2">
            {slots.map(slot => <label key={slot.id ?? slot.startsAt} className="min-w-0 cursor-pointer">
                <input className="peer sr-only" type="radio" name="booking-time" value={slot.startsAt}
                    checked={value === slot.startsAt} disabled={slot.remaining <= 0}
                    onChange={() => onChange(slot)} />
                <span className="block h-full min-h-11 rounded-xl border border-indigo-200 bg-white px-3 py-3 text-sm text-slate-800 peer-checked:border-indigo-600 peer-checked:bg-indigo-50 peer-focus-visible:outline-2 peer-focus-visible:outline-indigo-600 peer-disabled:opacity-50">
                    <span className="block font-bold">{timeLabel.format(new Date(slot.startsAt))} – {timeLabel.format(new Date(slot.endsAt))}</span>
                    <span className="block text-xs">{slot.durationMinutes} min · {slot.mode === "GROUP" ? "Sesión grupal" : "Cita individual"}</span>
                    {slot.venue && <span className="block break-words">{slot.venue.name}</span>}
                    {slot.venue?.address && <span className="block break-words text-xs text-slate-600">{slot.venue.address}</span>}
                    {slot.venue?.information && <span className="block break-words text-xs text-slate-600">{slot.venue.information}</span>}
                    <span className="mt-1 block font-semibold text-indigo-900">{slot.remaining <= 0 ? "Completa" : slot.mode === "GROUP" ? `${slot.remaining} de ${slot.capacity} cupos disponibles` : "Disponible"}</span>
                    {value === slot.startsAt && <span className="block text-xs font-bold text-indigo-900">✓ Horario seleccionado</span>}
                </span>
            </label>)}
        </div>
    </fieldset>;
}
