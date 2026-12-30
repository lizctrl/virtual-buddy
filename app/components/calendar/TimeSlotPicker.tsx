import { LoaderCircle } from "lucide-react";
import { Fragment } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import Button from "@/app/components/ui/Button";
import { calendarTimeZone } from "@/app/lib/calendar";
import { dateFormat, t } from "@/app/lib/i18n";
import type { BookingSlot } from "@/app/lib/flexible-schedule";

export const slotTime = dateFormat({ hour: "numeric", minute: "2-digit", timeZone: calendarTimeZone });
const slotHour = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: calendarTimeZone });
const hourLabel = dateFormat({ hour: "numeric", timeZone: "UTC" });
/** "9:30": la hora de la izquierda ya dice si es a. m. o p. m. */
const short = (value: string) => slotTime.format(new Date(value)).replace(/\s*[ap]\.?\s*m\.?$/i, "");

export const listScroll = "[&::-webkit-scrollbar]:w-2.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:border-2 [&::-webkit-scrollbar-thumb]:border-solid [&::-webkit-scrollbar-thumb]:border-surface [&::-webkit-scrollbar-thumb]:bg-neutral-400";

/** Lo que distingue a un turno de los demás a la vista: duración o lugar solo si cambian, y cupos si es grupal. */
export function slotDetails(slots: BookingSlot[]) {
    const sameLength = slots.every(slot => slot.durationMinutes === slots[0].durationMinutes);
    const samePlace = slots.every(slot => slot.venue?.id === slots[0].venue?.id);
    return (slot: BookingSlot) => [
        !sameLength && `${slot.durationMinutes} min`,
        slot.remaining <= 0 ? t("Completa") : slot.mode === "GROUP" && t("{remaining} de {capacity} cupos", { remaining: slot.remaining, capacity: slot.capacity }),
        !samePlace && slot.venue?.name
    ].filter(text => typeof text === "string");
}

/** Una hora para elegir: una fila de 56 px que nunca cambia de alto. La elegida muestra «Confirmar cita» a la derecha; el
 *  botón es hermano del radio, así que elegir y confirmar son acciones separadas. */
function SlotOption({ slot, selected, details, submitting, onChange, onConfirm }: {
    slot: BookingSlot; selected: boolean; details: string[]; submitting: boolean; onChange: (slot: BookingSlot) => void; onConfirm: () => void;
}) {
    const start = slotTime.format(new Date(slot.startsAt)), end = slotTime.format(new Date(slot.endsAt));
    return <div className={`flex h-14 min-w-0 items-center justify-between gap-2 rounded-lg border-l-[3px] transition-colors duration-150 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-1 has-[input:focus-visible]:outline-brand-700 motion-reduce:transition-none ${selected ? "border-brand bg-brand text-on-brand" : slot.remaining <= 0 ? "border-neutral-300 bg-neutral-100 text-neutral-600" : "border-brand bg-brand-50 text-brand-900 hover:bg-brand-100"}`}>
        <label className="relative flex h-full min-w-0 flex-1 cursor-pointer flex-col justify-center pl-2 has-disabled:cursor-not-allowed @sm:pl-3">
            <input className="sr-only scroll-my-6 lg:scroll-mt-20" type="radio" name="booking-time" value={slot.startsAt} checked={selected} disabled={slot.remaining <= 0}
                aria-label={[t("{start} a {end}", { start, end }), ...details].join(", ")} onChange={() => onChange(slot)} />
            <span className="flex items-center gap-1.5 whitespace-nowrap text-base leading-6 tabular-nums">
                <span className="font-semibold">{short(slot.startsAt)}</span>
                <span className="@max-sm:hidden">– {short(slot.endsAt)}</span>
                {selected && <AppIcon name="success" className="size-4 shrink-0" />}
            </span>
            {/* En celular la hora final baja a esta línea para dejarle lugar al botón. */}
            <span className={`truncate text-xs leading-4 tabular-nums @sm:text-sm @sm:leading-5 ${details.length ? "" : "@sm:hidden"}`}>
                <span className="@sm:hidden">{t("a")} {short(slot.endsAt)}</span>
                {details.map((text, index) => <Fragment key={text}><span aria-hidden="true" className={index ? "" : "@sm:hidden"}> · </span><span>{text}</span></Fragment>)}
            </span>
        </label>
        {selected && slot.remaining > 0 && <Button variant="inverse" type="button" aria-label={submitting ? t("Confirmando cita") : t("Confirmar cita")} aria-busy={submitting} onClick={onConfirm}
            className="relative mr-2 inline-flex h-10 min-h-0! shrink-0 items-center justify-center gap-1.5 rounded-md! px-3! text-[13px]! whitespace-nowrap transition! duration-150 after:absolute after:inset-x-0 after:-inset-y-2 starting:opacity-0 disabled:cursor-wait! disabled:opacity-100! motion-reduce:transition-none! @max-[18rem]:min-w-[5.375rem] @max-[18rem]:px-2.5! @sm:text-sm!">
            {submitting ? <><LoaderCircle aria-hidden="true" className="size-4 shrink-0 animate-spin motion-reduce:animate-none" /><span className="@max-[18rem]:hidden">{t("Confirmando")}<span className="@max-sm:hidden">…</span></span></>
                : <><span>{t("Confirmar")}<span className="@max-[18rem]:hidden"> {t("cita")}</span></span><AppIcon name="forward" className="size-4 shrink-0 @max-[18rem]:hidden" /></>}
        </Button>}
    </div>;
}

/** Las horas publicadas de un día en una sola columna, en orden y agrupadas por hora como en la Agenda. En computadora la
 *  lista se desliza dentro de la tarjeta; en celular se desliza la página.
 *  Solo muestra lo que devuelve el servidor; nunca calcula turnos ni explica las horas que faltan. */
export default function TimeSlotPicker({ slots, value, onChange, onConfirm, disabled, label }: {
    slots: BookingSlot[]; value: string; onChange: (slot: BookingSlot) => void; onConfirm: () => void;
    /** Mientras se envía la reserva. */ disabled: boolean; label: string;
}) {
    const detailsOf = slotDetails(slots);
    const byHour = new Map<number, BookingSlot[]>();
    for (const slot of slots) {
        const hour = Number(slotHour.format(new Date(slot.startsAt)));
        byHour.set(hour, [...(byHour.get(hour) ?? []), slot]);
    }

    return <fieldset disabled={disabled} className="@container min-w-0">
        <legend className="sr-only">{label}</legend>
        {/* A styled scrollbar stays visible on macOS, so the list reads as scrollable. */}
        <div className={`relative rounded-xl border border-neutral-200 lg:max-h-[27rem] lg:overflow-y-auto lg:overscroll-contain ${listScroll}`}>
            {[...byHour].map(([hour, row]) => <div key={hour} className="grid grid-cols-[3.25rem_minmax(0,1fr)] border-b border-neutral-100 last:border-b-0 @sm:grid-cols-[3.75rem_minmax(0,1fr)]">
                <span aria-hidden="true" className="px-1 pt-6 @sm:px-2 text-right text-xs whitespace-nowrap text-neutral-600">{hourLabel.format(Date.UTC(2000, 0, 1, hour))}</span>
                <div className="min-w-0 space-y-1 border-l border-neutral-200 p-1">
                    {row.map(slot => <SlotOption key={`${slot.id ?? "weekly"}-${slot.startsAt}`} slot={slot} selected={value === slot.startsAt} details={detailsOf(slot)} submitting={disabled} onChange={onChange} onConfirm={onConfirm} />)}
                </div>
            </div>)}
        </div>
    </fieldset>;
}
