import type { BookingSlot } from "@/app/lib/flexible-schedule";
import { dayKey } from "@/app/lib/calendar";
import { listScroll, SlotOption, slotDetails } from "./TimeSlotPicker";

const shortDay = new Intl.DateTimeFormat("es-CR", { weekday: "short", timeZone: "UTC" });
const longDay = new Intl.DateTimeFormat("es-CR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** Las horas publicadas de una semana: una columna por día si caben; si no, un día debajo del otro. */
export default function BookingWeek({ week, byDay, day, value, onChange, onOpenDay, disabled, label }: {
    week: Date[]; byDay: Map<string, BookingSlot[]>; day: string; value: string; onChange: (slot: BookingSlot) => void;
    onOpenDay: (day: string) => void; disabled: boolean; label: string;
}) {
    const detailsOf = slotDetails(week.flatMap(date => byDay.get(dayKey(date)) ?? []));
    return <fieldset disabled={disabled} className="@container min-w-0">
        <legend className="sr-only">{label}</legend>
        <div className={`relative rounded-xl border border-neutral-200 @2xl:grid lg:max-h-[27rem] @2xl:grid-cols-7 lg:overflow-y-auto lg:overscroll-contain ${listScroll}`}>
            {week.map(date => {
                const key = dayKey(date), slots = byDay.get(key) ?? [], name = longDay.format(date);
                return <div key={key} role="group" aria-label={name} className={`min-w-0 border-b border-neutral-100 last:border-b-0 @2xl:border-r @2xl:border-b-0 @2xl:last:border-r-0 ${slots.length ? "" : "@max-2xl:hidden"}`}>
                    <button type="button" disabled={!slots.length} onClick={() => onOpenDay(key)} aria-label={`Ver ${name}`}
                        className="z-10 flex min-h-12 w-full items-center gap-2 rounded-t-xl bg-white px-3 font-semibold text-ink hover:bg-brand-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-700 disabled:text-neutral-500 disabled:hover:bg-white lg:sticky lg:top-0 @2xl:h-16 @2xl:flex-col @2xl:justify-center @2xl:gap-0.5 @2xl:border-b @2xl:border-neutral-200 @2xl:px-1">
                        <span className="text-xs font-medium text-neutral-600 first-letter:uppercase @max-2xl:hidden">{shortDay.format(date)}</span>
                        <span className={`grid size-8 place-items-center rounded-full @max-2xl:hidden ${key === day ? "bg-brand-700 text-white" : ""}`}>{date.getUTCDate()}</span>
                        <span className="first-letter:uppercase @2xl:hidden">{name}</span>
                    </button>
                    {slots.length > 0 && <div className="space-y-1 p-1">
                        {slots.map(slot => <SlotOption key={`${slot.id ?? "weekly"}-${slot.startsAt}`} week day={name} slot={slot} selected={value === slot.startsAt} details={detailsOf(slot)} onChange={onChange} />)}
                    </div>}
                </div>;
            })}
        </div>
    </fieldset>;
}
