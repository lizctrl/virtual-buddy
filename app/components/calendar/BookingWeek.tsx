import type { BookingSlot } from "@/app/lib/flexible-schedule";
import { dayKey } from "@/app/lib/calendar";
import AppIcon from "@/app/components/ui/AppIcon";
import { dateFormat, t } from "@/app/lib/i18n";
import { listScroll, slotDetails, slotTime } from "./TimeSlotPicker";

const shortDay = dateFormat({ weekday: "short", timeZone: "UTC" });
const longDay = dateFormat({ weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** Las horas publicadas de una semana: una columna por día si caben; si no, un día debajo del otro.
 *  Las columnas son angostas para confirmar aquí: tocar una hora la elige y la abre en su día. */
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
                    <button type="button" disabled={!slots.length} onClick={() => onOpenDay(key)} aria-label={t("Ver {name}", { name })}
                        className="z-10 flex min-h-12 w-full items-center gap-2 rounded-t-xl bg-surface px-3 font-semibold text-ink hover:bg-brand-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-700 disabled:text-neutral-500 disabled:hover:bg-surface lg:sticky lg:top-0 @2xl:h-16 @2xl:flex-col @2xl:justify-center @2xl:gap-0.5 @2xl:border-b @2xl:border-neutral-200 @2xl:px-1">
                        <span className="text-xs font-medium text-neutral-600 first-letter:uppercase @max-2xl:hidden">{shortDay.format(date)}</span>
                        <span className={`grid size-8 place-items-center rounded-full @max-2xl:hidden ${key === day ? "bg-brand-700 text-on-brand" : ""}`}>{date.getUTCDate()}</span>
                        <span className="first-letter:uppercase @2xl:hidden">{name}</span>
                    </button>
                    {slots.length > 0 && <div className="space-y-1 p-1">
                        {slots.map(slot => {
                            const start = slotTime.format(new Date(slot.startsAt)), end = slotTime.format(new Date(slot.endsAt));
                            const details = detailsOf(slot), selected = value === slot.startsAt;
                            return <button key={`${slot.id ?? "weekly"}-${slot.startsAt}`} type="button" aria-pressed={selected} disabled={slot.remaining <= 0}
                                aria-label={[name, t("{start} a {end}", { start, end }), ...details].join(", ")} onClick={() => onChange(slot)}
                                className="flex min-h-11 w-full min-w-0 items-center justify-between gap-3 rounded-lg border-l-[3px] border-brand bg-brand-50 px-3 py-1.5 text-left text-base text-brand-900 tabular-nums transition-colors hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:border-neutral-300 disabled:bg-neutral-100 disabled:text-neutral-600 aria-pressed:bg-brand aria-pressed:text-on-brand @2xl:px-1.5 @2xl:text-sm">
                                <span className="flex min-w-0 flex-wrap items-baseline gap-x-3">
                                    <span className="font-semibold whitespace-nowrap">{start}<span className="font-normal @2xl:hidden"> – {end}</span></span>
                                    {details.map(text => <span key={text} className="min-w-0 text-sm [overflow-wrap:anywhere] @2xl:text-xs">{text}</span>)}
                                </span>
                                {selected && <AppIcon name="success" className="size-4 shrink-0 @2xl:hidden" />}
                            </button>;
                        })}
                    </div>}
                </div>;
            })}
        </div>
    </fieldset>;
}
