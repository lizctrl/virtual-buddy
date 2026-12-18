import { parseDay } from "@/app/lib/calendar";
import type { BookingSlot } from "@/app/lib/flexible-schedule";
import TimeSlotPicker from "./TimeSlotPicker";

const dateLabel = new Intl.DateTimeFormat("es-CR", { dateStyle: "full", timeZone: "UTC" });

/** Only displays the public slots supplied by the calendar; never generates turns. */
export default function BookingSlotList({ byDay, monthKey, value, onChange, disabled }: {
    byDay: Map<string, BookingSlot[]>; monthKey: string; value: string;
    onChange: (slot: BookingSlot) => void; disabled: boolean;
}) {
    const days = [...byDay.entries()].filter(([day, slots]) => day.startsWith(monthKey + "-") && slots.length > 0)
        .sort(([a], [b]) => a.localeCompare(b));
    return <section aria-label="Horarios del mes en lista" className="min-w-0 space-y-4 p-3 sm:p-5">
        <p className="text-sm text-neutral-600">Horarios publicados para el mes seleccionado. Elegir un horario no confirma la reserva: revisa los datos y pulsa Confirmar cita.</p>
        {days.length === 0 && <p className="rounded-xl border border-dashed border-brand-200 p-4 text-sm text-neutral-600">No hay horarios publicados en este mes. Cambia de mes o usa Hoy para volver a la fecha actual.</p>}
        {days.map(([day, slots]) => <section key={day} aria-label={dateLabel.format(parseDay(day)!)} className="min-w-0 rounded-xl border border-brand-100 p-3">
            <h2 className="mb-3 font-semibold text-neutral-900 first-letter:uppercase">{dateLabel.format(parseDay(day)!)}</h2>
            <TimeSlotPicker slots={slots} value={value} onChange={onChange} disabled={disabled} label={`Horarios del ${dateLabel.format(parseDay(day)!)}`} />
        </section>)}
    </section>;
}
