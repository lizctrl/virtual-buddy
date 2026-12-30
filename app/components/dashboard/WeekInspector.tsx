"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import TimePicker from "@/app/components/calendar/TimePicker";
import type { Hours } from "@/app/lib/flexible-schedule";
import { panelPrimary, panelSecondary } from "./panel-styles";
import { daysOfWeek, field } from "./schedule-controls";
import { spokenHours } from "./schedule-block-form";
import type { WeekSelection } from "./WeeklyHoursGrid";
import { currentLocale, t } from "@/app/lib/i18n";
import { dayWord } from "./week-days";
import { addRange, dayNames, durationText, weekTemplates, withBreak, type describeWeek } from "./weekly-schedule-form";

const tool = "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm font-semibold text-ink transition-colors hover:bg-brand-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50 disabled:hover:bg-transparent xl:min-h-9";
const dangerTool = tool.replace("text-ink", "text-danger-700").replace("hover:bg-brand-50", "hover:bg-danger-50");
const dayToggle = "h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface text-sm font-semibold text-neutral-700 transition-colors hover:border-brand-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand disabled:opacity-40 xl:h-9";
type Days = Record<string, Hours[]>;

function Tool({ icon, danger, children, ...props }: { icon: AppIconName; danger?: boolean; children: ReactNode; disabled?: boolean; onClick: () => void; "aria-expanded"?: boolean; "aria-describedby"?: string }) {
    return <button type="button" className={danger ? dangerTool : tool} {...props}><AppIcon name={icon} className={`size-4 shrink-0 ${danger ? "" : "text-brand-700"}`} />{children}</button>;
}

/** Elige a qué días va un horario. `blocked` son los que no lo admiten. */
function DayChooser({ title, note, except, blocked = [], action, onApply, onCancel, children }: {
    title: string; note: string; except: string; blocked?: string[]; action: string; onApply: (days: string[]) => void; onCancel: () => void; children?: ReactNode;
}) {
    const [chosen, setChosen] = useState<string[]>([]);
    const days = chosen.filter(day => day !== except && !blocked.includes(day));
    return <div data-panel role="group" aria-label={title} className="my-2 scroll-mb-32 space-y-3 rounded-xl bg-brand-50 p-3">
        {children}
        <p className="text-sm font-semibold">{title}</p>
        <div className="flex gap-1">{daysOfWeek.map(([key, label]) => <button key={key} type="button" aria-label={t(label)} title={t(label)} aria-pressed={days.includes(key)} disabled={key === except || blocked.includes(key)} className={dayToggle}
            onClick={() => setChosen(days.includes(key) ? days.filter(day => day !== key) : [...days, key])}>{key === "Wednesday" && currentLocale() === "es" ? "X" : t(label)[0]}</button>)}</div>
        <p className="text-xs text-neutral-600">{note}</p>
        <div className="flex gap-2"><button type="button" className={`${panelSecondary} xl:min-h-10`} onClick={onCancel}>{t("Cancelar")}</button>
            <button type="button" className={`${panelPrimary} flex-1 xl:min-h-10`} disabled={!days.length} onClick={() => onApply(days)}>{action}</button></div>
    </div>;
}

/**
 * Lo que se puede hacer con lo elegido en el calendario: la semana, un día o un intervalo.
 * Todo cambia el borrador; solo «Guardar horario» publica. Bajo `xl` es un panel que se despliega.
 */
export default function WeekInspector({ week, days, duration, selection, time, timeError, dirty, saved, open, onOpen, onSelect, onChange, onTime, onToggleDay, onTemplate, onReset, onRemove }: {
    week: ReturnType<typeof describeWeek>; days: Days; /** Lo mínimo que debe durar cada intervalo. */ duration: number;
    selection: WeekSelection | null; /** Horas del intervalo elegido, también mientras se corrigen. */ time: Hours | null; timeError: string;
    dirty: boolean; /** Ya hay un horario guardado que se puede eliminar. */ saved: boolean; open: boolean; onOpen: (open: boolean) => void;
    onSelect: (selection: WeekSelection | null) => void; onChange: (changes: Days, selection: WeekSelection | null) => void; onTime: (time: Hours) => void;
    onToggleDay: (day: string) => void; onTemplate: (days: Days) => void; onReset: () => void; onRemove: () => void;
}) {
    const [panel, setPanel] = useState<{ kind: "copy" | "duplicate" | "template"; at: string } | null>(null);
    const [source, setSource] = useState("");
    const titleId = useId(), bodyId = useId(), noteId = useId();
    const title = useRef<HTMLHeadingElement>(null);
    const details = useRef<HTMLDivElement>(null);
    // Lo que se acaba de abrir queda a la vista, por encima de la barra de guardar.
    const opened = panel ? `${panel.kind} ${panel.at}` : "";
    useEffect(() => { if (opened) details.current?.querySelector("[data-panel]")?.scrollIntoView({ block: "nearest" }); }, [opened]);
    useEffect(() => { if (open) details.current?.scrollIntoView({ block: "nearest" }); }, [open]);
    const day = selection && week.days.find(item => item.key === selection.day)!;
    const at = !day ? "week" : time ? `${day.key} ${selection.start}` : day.key;
    const shown = panel?.at === at ? panel.kind : null;
    const toggle = (kind: "copy" | "duplicate" | "template") => setPanel(shown === kind ? null : { kind, at });
    // El control usado puede desaparecer con el cambio: el foco pasa al título del inspector.
    function act(change: () => void) {
        change();
        setPanel(null);
        requestAnimationFrame(() => title.current?.focus({ preventScroll: true }));
    }
    const name = day && dayWord(day.label);
    const openDays = week.days.filter(item => item.minutes > 0);
    const copyFrom = day?.key ?? (openDays.some(item => item.key === source) ? source : openDays[0]?.key ?? "");
    const breaks = Object.fromEntries(openDays.flatMap(item => { const next = withBreak(days[item.key], duration); return next ? [[item.key, next]] : []; }));
    const copy = shown === "copy" && <DayChooser title={day ? t("Copiar el {name} a", { name }) : t("Copiar ese horario a")} note={t("Reemplaza las horas de los días que elijas.")} except={copyFrom} action={t("Copiar")}
        onCancel={() => act(() => {})} onApply={to => act(() => onChange(Object.fromEntries(to.map(key => [key, days[copyFrom].map(hour => ({ ...hour }))])), selection))}>
        {!day && <label className="block text-sm font-semibold">{t("Horario de")}<select className={`${field} mt-1 min-h-11 xl:min-h-10`} value={copyFrom} onChange={event => setSource(event.target.value)}>
            {openDays.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label>}
    </DayChooser>;

    return <aside aria-labelledby={titleId} className="week-inspector sticky z-[15] min-w-0 rounded-xl border border-line bg-surface text-sm text-ink max-xl:shadow-bar"
        onKeyDown={event => { if (event.key === "Escape" && selection) { event.preventDefault(); act(() => onSelect(null)); } }}>
        <div className="flex min-h-12 items-center gap-2 px-4 xl:pt-2">
            <div className="min-w-0 flex-1">
                {day && <button type="button" className="-ml-1.5 inline-flex min-h-11 items-center gap-1 rounded-md px-1.5 text-xs font-semibold text-brand-800 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-700 max-xl:hidden xl:min-h-7"
                    onClick={() => act(() => onSelect(time ? { day: day.key } : null))}><AppIcon name="back" className="size-3.5" />{time ? day.label : t("Toda la semana")}</button>}
                <h3 id={titleId} ref={title} tabIndex={-1} className="truncate rounded text-base font-semibold outline-none">{!day ? t("Resumen semanal") : time ? <><span className="xl:sr-only">{day.label}, </span>{t("Intervalo")}</> : day.label}</h3>
            </div>
            <button type="button" aria-expanded={open} aria-controls={bodyId} className="-mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-semibold text-brand-800 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-700 xl:hidden" onClick={() => onOpen(!open)}>
                {open ? t("Cerrar") : day ? t("Editar") : t("Ver")}<span aria-hidden="true" className={`size-2 border-t-2 border-l-2 border-current ${open ? "-translate-y-0.5 rotate-[225deg]" : "translate-y-0.5 rotate-45"}`} /></button>
        </div>
        <div id={bodyId} ref={details} className={`scroll-mb-32 px-4 pt-1 pb-3 max-xl:max-h-[50dvh] max-xl:overflow-y-auto max-xl:overscroll-contain ${open ? "" : "max-xl:hidden"}`}>
            {day && <button type="button" className={`${tool} -mx-2 text-brand-800 xl:hidden`} onClick={() => act(() => onSelect(time ? { day: day.key } : null))}><AppIcon name="back" className="size-4" />{time ? day.label : t("Toda la semana")}</button>}
            {!day ? <>
                <dl className="grid grid-cols-2 gap-3">
                    {[[t("Horas por semana"), week.hours], [t("Días abiertos"), t("{openDays} de 7", { openDays: week.openDays })]].map(([label, value]) => <div key={label} className="flex min-w-0 flex-col-reverse justify-end">
                        <dt className="text-xs text-neutral-600">{label}</dt><dd className="text-xl font-bold tracking-tight tabular-nums">{value}</dd></div>)}
                </dl>
                <div role="img" aria-label={week.openDays === 7 ? t("Abierto todos los días") : t("Cerrado: {days}", { days: dayWord(dayNames(week.days.filter(item => !item.minutes).map(item => item.key))) })} className="mt-3 flex gap-1">
                    {week.days.map(item => <span key={item.key} aria-hidden="true" className={`grid h-7 min-w-0 flex-1 place-items-center rounded-md text-xs font-semibold ${item.minutes ? "bg-success-100 text-success-900" : "bg-neutral-100 text-neutral-500"}`}>{item.key === "Wednesday" && currentLocale() === "es" ? "X" : item.label[0]}</span>)}
                </div>
                {week.groups.length > 0 ? <ul aria-label={t("Horarios de la semana")} className="mt-3 space-y-2 border-t border-line pt-3">
                    {week.groups.map(group => <li key={group.label}><p className="font-semibold">{group.label}</p><p className="tabular-nums">{group.hours}</p>
                        {group.breaks.map(pause => <p key={pause} className="text-xs text-neutral-600 tabular-nums">{t("Descanso")} {pause}</p>)}</li>)}
                </ul> : <p className="mt-3 border-t border-line pt-3 text-neutral-600">{t("Marca tus horas en el calendario o usa una plantilla.")}</p>}
                <div role="group" aria-label={t("Herramientas")} className="mt-3 border-t border-line pt-2 [&>button]:-mx-2 [&>button]:w-[calc(100%+1rem)]">
                    <Tool icon="copy" disabled={!openDays.length} aria-expanded={shown === "copy"} onClick={() => toggle("copy")}>{t("Copiar horario")}</Tool>
                    {copy}
                    <Tool icon="break" disabled={!Object.keys(breaks).length} onClick={() => act(() => onChange(breaks, null))}>{t("Agregar descanso a todos")}</Tool>
                    <Tool icon="calendar" aria-expanded={shown === "template"} onClick={() => toggle("template")}>{t("Usar plantilla")}</Tool>
                    {shown === "template" && <div data-panel role="group" aria-label={t("Plantillas")} className="my-2 scroll-mb-32 space-y-1 rounded-xl bg-brand-50 p-2">
                        {weekTemplates.map(template => <button key={template.name} type="button" className="block min-h-11 w-full rounded-lg px-2 py-1.5 text-left hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand-700" onClick={() => act(() => onTemplate(template.days))}>
                            <span className="block font-semibold">{t(template.name)}</span><span className="block text-xs text-neutral-600">{t(template.detail)}</span></button>)}
                        <p className="px-2 py-1 text-xs text-neutral-600">{t("Reemplaza las horas marcadas. Se publica al guardar.")}</p>
                    </div>}
                    <Tool icon="undo" disabled={!dirty} onClick={() => act(onReset)}>{t("Restablecer cambios")}</Tool>
                    <Tool icon="remove" danger disabled={!saved && !openDays.length} onClick={() => { if (saved) onRemove(); else act(() => onChange(Object.fromEntries(daysOfWeek.map(([key]) => [key, []])), null)); }}>{saved ? t("Eliminar horario") : t("Limpiar horas")}</Tool>
                </div>
            </> : time ? <>
                <div className="space-y-3">
                    <TimePicker label={t("Inicio||de un intervalo")} value={time.start} invalid={Boolean(timeError)} describedBy={timeError ? noteId : undefined} onChange={start => onTime({ ...time, start })} />
                    <TimePicker label={t("Final")} allowEndOfDay value={time.end ?? ""} invalid={Boolean(timeError)} describedBy={timeError ? noteId : undefined} onChange={end => onTime({ ...time, end })} />
                </div>
                {timeError ? <p id={noteId} role="alert" className="mt-3 rounded-lg bg-danger-50 p-2.5 text-danger-800">{timeError}</p>
                    : <p className="mt-3 flex justify-between gap-3"><span className="text-neutral-600">{t("Duración")}</span><strong className="font-semibold tabular-nums">{durationText([time])}</strong></p>}
                <div role="group" aria-label={t("Acciones del intervalo")} className="mt-3 border-t border-line pt-2 [&>button]:-mx-2 [&>button]:w-[calc(100%+1rem)]">
                    <Tool icon="copy" disabled={Boolean(timeError)} aria-expanded={shown === "duplicate"} onClick={() => toggle("duplicate")}>{t("Duplicar intervalo")}</Tool>
                    {shown === "duplicate" && <DayChooser title={t("Duplicar en")} note={t("Se suma a las horas de cada día, con un solo descanso por día.")} except={day.key} action={t("Duplicar")}
                        blocked={daysOfWeek.filter(([key]) => addRange(days[key], time).length > 2).map(([key]) => key)}
                        onCancel={() => act(() => {})} onApply={to => act(() => onChange(Object.fromEntries(to.map(key => [key, addRange(days[key], time)])), selection))} />}
                    <Tool icon="remove" danger onClick={() => act(() => onChange({ [day.key]: days[day.key].filter(hour => hour.start !== selection.start) }, { day: day.key }))}>{t("Eliminar intervalo")}</Tool>
                </div>
            </> : <>
                {day.minutes ? <ul aria-label={t("Horario del {name}", { name })} className="space-y-1">
                    {days[day.key].map((hour, index) => <li key={hour.start}>
                        {index > 0 && <p className="flex min-h-9 items-center gap-2 px-3 text-xs text-neutral-600 tabular-nums"><AppIcon name="break" className="size-4 shrink-0" />{t("Descanso")} {day.breaks[index - 1]}</p>}
                        <button type="button" className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-success-300 bg-success-100 px-3 text-left font-semibold text-success-900 tabular-nums hover:bg-success-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                            aria-label={t("Editar {start}", { start: spokenHours(hour.start, hour.end) })} onClick={() => act(() => onSelect({ day: day.key, start: hour.start }))}>{spokenHours(hour.start, hour.end)}<AppIcon name="edit" className="size-4 shrink-0" /></button>
                    </li>)}
                </ul> : <p className="text-neutral-600">{t("Cerrado. Tus clientes no pueden reservar este día.")}</p>}
                <div role="group" aria-label={t("Acciones del {name}", { name })} className="mt-3 border-t border-line pt-2 [&>button]:-mx-2 [&>button]:w-[calc(100%+1rem)]">
                    {day.minutes > 0 && <>
                        {!day.breaks.length && <Tool icon="break" disabled={!breaks[day.key]} onClick={() => act(() => onChange({ [day.key]: breaks[day.key] }, selection))}>{t("Agregar descanso")}</Tool>}
                        <Tool icon="copy" aria-expanded={shown === "copy"} onClick={() => toggle("copy")}>{t("Copiar a otros días")}</Tool>
                        {copy}
                    </>}
                    <Tool icon={day.minutes ? "close" : "success"} onClick={() => act(() => onToggleDay(day.key))}>{day.minutes ? t("Cerrar este día") : t("Abrir este día")}</Tool>
                </div>
            </>}
        </div>
    </aside>;
}
