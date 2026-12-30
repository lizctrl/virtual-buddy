"use client";

import { useEffect, useEffectEvent, useRef, useState, type Ref } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import { confirmAction, runRequest, showSuccess } from "@/app/components/ui/alerts";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import CalendarToolbar, { calendarControl } from "@/app/components/calendar/CalendarToolbar";
import { SegmentedControl } from "@/app/components/calendar/ViewSwitcher";
import { apiDelete, apiGet, apiPost } from "@/app/lib/api/client";
import { clipRanges, coversRange, mergeRanges, subtractRanges, totalLength, type Range } from "@/app/lib/block-ranges";
import { calendarInstant, dayKey, parseDay } from "@/app/lib/calendar";
import { calendarEvents, clientName, occupiedSeats, type Appointment, type Block } from "./agenda-events";
import { attentionHours, type Openings } from "./attention-hours";
import { blockRemoved, removeBlock } from "./remove-block";
import BlockPopover, { DatesForm, isPartial, TimesForm } from "./BlockPopover";
import { dayMinutes, dayOf, dayRange, daysText, describeSelection, durationText, minuteOf, monthRange, rangeText, segmentAt, slotMinutes, wallInstant, wallOf, wallText, weekRange } from "./block-selection";
import { BlockLegend, HoursView, MonthView, YearView, visibleDays, type Booking, type DayInfo, type SavedBlock } from "./BlockViews";
import { loadAppointments } from "./load-appointments";
import { panelPrimary, panelSecondary } from "./panel-styles";
import { field } from "./schedule-controls";
import { spokenTime } from "./schedule-block-form";
import { PageFooter } from "@/app/components/layout/PageLayout";
import { useBlockDraft } from "./use-block-draft";
import { dateFormat, msg, t } from "@/app/lib/i18n";
import { cellProps, useCalendarSelection, type Cell } from "./use-calendar-selection";

type View = "year" | "month" | "week" | "day";
const views = [["year", msg("Año")], ["month", msg("Mes")], ["week", msg("Semana")], ["day", msg("Día")]] as const;
const units = { get year() { return t("año"); }, get month() { return t("mes"); }, get week() { return t("semana"); }, get day() { return t("día"); } };
const wholeText = { year: "", get month() { return t("Todo el mes"); }, get week() { return t("Toda la semana"); }, get day() { return t("Todo el día"); } };
const longPeriod = 7 * dayMinutes;
const monthTitle = dateFormat({ month: "long", year: "numeric", timeZone: "UTC" });
const dayTitle = dateFormat({ weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

type Review = { reservations: number; firstReservations: string[]; blocks: { id: number }[] };
type Loaded = { key: string; schedule?: Openings; appointments?: Appointment[]; error?: string };

/** Bloquear tiempo: elegir en el calendario, revisar abajo y guardar. Nada cambia hasta «Guardar bloqueos». */
export default function BlockEditor({ businessId, ownerId, today, day, headingRef, onShowDay, onDraftStateChange, onClose, onChange }: {
    businessId: number; ownerId: number; today: string; /** Día a la vista; lo comparten las demás pestañas. */ day: string; headingRef: Ref<HTMLHeadingElement>;
    onShowDay: (day: string) => void; onDraftStateChange: (state: { dirty: boolean; busy: boolean }) => void; onClose: () => void; /** Los bloqueos guardados cambiaron. */ onChange: () => void;
}) {
    const [view, setView] = useState<View>("month");
    const [zoom, setZoom] = useState("");
    const [reload, setReload] = useState(0);
    const [savedBlocks, setSavedBlocks] = useState<{ blocks?: Block[]; error?: string }>({});
    const [loaded, setLoaded] = useState<Loaded | null>(null);
    const { draft, canUndo, canRedo, commit, cancelClick, undo, redo, reset } = useBlockDraft();
    const [touched, setTouched] = useState<Cell | null>(null);
    const [panel, setPanel] = useState<"details" | "dates" | null>(null);
    const [reason, setReason] = useState("");
    const [busy, setBusy] = useState(false);
    const submitting = useRef(false);
    const surface = useRef<HTMLDivElement>(null);
    const anchor = useRef<HTMLElement | null>(null);

    const url = `/api/v1/schedule-block?businessId=${businessId}`;
    const now = wallInstant(new Date()), limit = Math.floor(now / slotMinutes) * slotMinutes;

    // Todos los bloqueos vigentes: la selección puede abarcar meses que no están a la vista.
    useEffect(() => {
        let active = true;
        apiGet<{ blocks: Block[] }>(`${url}&from=${today}`).then(result => {
            if (active) setSavedBlocks(result.ok ? { blocks: result.data.blocks } : { error: result.message });
        });
        return () => { active = false; };
    }, [url, today, reload]);
    const saved: SavedBlock[] = (savedBlocks.blocks ?? []).map(block => ({ id: block.id, reason: block.reason, start: wallInstant(block.startsAt), end: wallInstant(block.endsAt) }));
    const savedRanges = mergeRanges(saved);

    const days = visibleDays(view, day);
    const from = days[0] ?? "", to = days.length ? dayOf(wallOf(days.at(-1)!, dayMinutes)) : "";
    const key = from ? `${businessId}:${from}:${to}:${reload}` : "";
    useEffect(() => {
        if (!key) return;
        let active = true;
        const params = new URLSearchParams({ state: "true", dueDateFrom: calendarInstant(from, "00:00").toISOString(), dueDateTo: calendarInstant(to, "00:00").toISOString(), limit: "100", sortBy: "dueDate", sortOrder: "asc", ownerId: String(ownerId), businessId: String(businessId), business: "true" });
        Promise.all([apiGet<Openings>(`/api/v1/business-schedule?businessId=${businessId}&from=${from}&to=${to}`), loadAppointments(params)]).then(([schedule, appointments]) => {
            if (!active) return;
            if (!schedule.ok) setLoaded({ key, error: schedule.message });
            else if (!appointments.ok) setLoaded({ key, error: appointments.message });
            else setLoaded({ key, schedule: schedule.data, appointments: appointments.data });
        });
        return () => { active = false; };
    }, [key, from, to, businessId, ownerId]);
    const current = key && loaded?.key === key ? loaded : null;
    const loadError = savedBlocks.error || current?.error;
    const loading = !savedBlocks.blocks || Boolean(key) && !current;

    const bookings: Booking[] = current?.schedule ? calendarEvents(current.appointments!, current.schedule.entries)
        .map(row => ({ row, seats: row.group ? occupiedSeats(row.group.participants) : occupiedSeats([row]) })).filter(({ row, seats }) => seats > 0 || row.group && !row.group.blocked)
        .map(({ row, seats }) => ({ id: row.id, seats, title: row.group ? t("{name} · {seats} inscritos", { name: row.service?.name ?? t("Evento grupal"), seats }) : [clientName(row), row.service?.name].filter(Boolean).join(" · ") || t("Cita"), start: wallInstant(row.dueDate), end: row.endsAt ? wallInstant(row.endsAt) : wallInstant(row.dueDate) + slotMinutes })) : [];
    function infoFor(date: string): DayInfo | null {
        if (!current?.schedule) return null;
        const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
        return { open: attentionHours(date, current.schedule, [], today).map(hours => ({ start: wallOf(date, minutes(hours.start)), end: wallOf(date, minutes(hours.end!)) })),
            bookings: bookings.filter(booking => clipRanges([booking], dayRange(date)).length > 0) };
    }

    function changeView(next: View, date = day) {
        const order = views.map(([name]) => name);
        setZoom(order.indexOf(next) > order.indexOf(view) ? "zoom-in" : order.indexOf(next) < order.indexOf(view) ? "zoom-out" : "");
        setView(next);
        setTouched(null);
        setPanel(null);
        if (date !== day) onShowDay(date);
    }
    function open(cell: Cell) {
        const target = dayOf(cell.start) < today ? today : dayOf(cell.start);
        changeView(cell.kind === "month" ? "month" : "day", target);
        // La celda tocada desaparece: el foco pasa al calendario que se abrió.
        requestAnimationFrame(() => surface.current?.querySelector<HTMLElement>('[data-zoom] [tabindex="0"]')?.focus({ preventScroll: true }));
    }
    function find(cell: Cell) { return surface.current?.querySelector<HTMLElement>(`[data-kind="${cell.kind}"][data-start="${cell.start}"]`) ?? null; }
    const selection = useCalendarSelection({
        surface, draft, saved: savedRanges, limit, disabled: busy || !savedBlocks.blocks, cancelClick, onOpen: open,
        commit,
        onTouch: (cell, blocked) => { setTouched(cell); if (blocked) anchor.current = find(cell); setPanel(blocked ? "details" : null); }
    });
    const { shown } = selection;
    const summary = describeSelection(shown, savedRanges, today);

    const dirty = draft.length > 0;
    useEffect(() => { onDraftStateChange({ dirty, busy }); }, [dirty, busy, onDraftStateChange]);
    useEffect(() => {
        if (!dirty) return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    const onKey = useEffectEvent((event: KeyboardEvent) => {
        if (event.defaultPrevented || busy || document.querySelector("dialog[open], .vb-swal")) return;
        if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "z") {
            if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select")) return;
            event.preventDefault();
            setPanel(null);
            if (event.shiftKey) redo(); else undo();
        } else if (event.key === "Escape") {
            if (selection.dragging) selection.cancelDrag();
            else if (panel) setPanel(null);
            else if (draft.length) commit([]);
        }
    });
    useEffect(() => {
        const listen = (event: KeyboardEvent) => onKey(event);
        window.addEventListener("keydown", listen);
        return () => window.removeEventListener("keydown", listen);
    }, []);

    function move(offset: number) {
        const date = parseDay(day)!, year = date.getUTCFullYear(), month = date.getUTCMonth();
        const next = view === "year" ? dayKey(new Date(Date.UTC(year + offset, 0, 1))) : view === "month" ? dayKey(new Date(Date.UTC(year, month + offset, 1)))
            : dayOf(wallOf(day, offset * (view === "week" ? 7 : 1) * dayMinutes));
        setZoom("");
        setTouched(null);
        setPanel(null);
        onShowDay(next < today ? today : next);
    }
    const period: Range = view === "year" ? { start: wallOf(`${day.slice(0, 4)}-01-01`), end: wallOf(`${Number(day.slice(0, 4)) + 1}-01-01`) } : view === "month" ? monthRange(day) : view === "week" ? weekRange(day) : dayRange(day);
    const usable = { start: Math.max(period.start, wallOf(today)), end: period.end };
    const allPicked = clipRanges(shown, usable).length > 0 && coversRange(mergeRanges([...shown, ...savedRanges]), usable);
    const text = view === "year" ? day.slice(0, 4) : view === "month" ? monthTitle.format(parseDay(day)!) : view === "week" ? daysText(dayOf(period.start), dayOf(period.end - 1), today) : dayTitle.format(parseDay(day)!);
    const label = view === "month" ? <button type="button" {...cellProps("week", period)} disabled={busy} aria-pressed={allPicked} aria-label={t("{text}: seleccionar todo el mes", { text })} title={t("Seleccionar todo el mes")}
        className="-mx-2 min-h-11 rounded-lg px-2 transition-colors first-letter:uppercase hover:bg-warning-100 focus-visible:outline-2 focus-visible:outline-brand-700">{text}</button> : <span className="inline-block first-letter:uppercase">{text}</span>;

    // Lo último que se tocó: sus horas exactas, su motivo y los bloqueos que ya tenía.
    const target = touched && { start: touched.kind === "slot" ? touched.start : Math.max(touched.start, wallOf(today)), end: touched.end };
    const chosen = target && ((touched.kind === "slot" ? segmentAt(draft, target.start) : null) ?? draft.find(range => range.start <= target.start && range.end > target.start) ?? draft.find(range => range.start < target.end && range.end > target.start));
    const savedHere = target ? saved.filter(block => block.start < target.end && block.end > target.start) : [];
    const lastDay = touched?.kind === "day" || touched?.kind === "head" ? dayOf(touched.start) : null;

    function showDetails(trigger: HTMLElement, start?: number) {
        anchor.current = trigger;
        if (start !== undefined) setTouched({ kind: "slot", start, end: start + slotMinutes });
        else if (!chosen) setTouched({ kind: "slot", start: draft[0].start, end: draft[0].start + slotMinutes });
        setPanel("details");
    }
    function changeRange(next: Range) {
        if (!chosen) return;
        commit(mergeRanges([...subtractRanges(draft, [chosen]), next]));
        setTouched({ kind: "slot", start: next.start, end: next.start + slotMinutes });
        setPanel(null);
    }

    const body = { blocks: summary.pending.map(range => ({ startsAt: wallText(range.start), endsAt: wallText(range.end) })), ...(reason.trim() && { reason: reason.trim() }) };
    async function finish(result: Review) {
        const kept = result.reservations ? ` ${result.reservations === 1 ? t("La cita que tenías se conserva.") : t("Las {reservations} citas que tenías se conservan.", { reservations: result.reservations })}` : "";
        setReason("");
        setTouched(null);
        reset();
        setReload(value => value + 1);
        onChange();
        const undone = await showSuccess({ title: t("¡Tiempo bloqueado correctamente!"), text: t("Tus clientes no podrán reservar en ese tiempo.") + kept, details: [[t("Cuándo"), summary.period]], secondary: t("Deshacer") });
        if (undone) await undoSave(result.blocks.map(block => block.id));
    }
    async function run(task: () => Promise<void>) {
        if (submitting.current) return;
        submitting.current = true;
        setBusy(true);
        setPanel(null);
        try { await task(); } finally {
            submitting.current = false;
            setBusy(false);
        }
    }
    const save = () => run(async () => {
        const request = { busy: t("Guardando bloqueos…"), failed: t("No pudimos guardar los bloqueos") };
        const check = await runRequest({ ...request, busy: t("Revisando tus citas…"), request: () => apiPost<Review>(url, { ...body, dryRun: true }) });
        if (!check.ok) return;
        const { reservations, firstReservations } = check.data;
        if (!reservations && totalLength(summary.pending) < longPeriod) {
            const result = await runRequest({ ...request, request: () => apiPost<Review>(url, body) });
            if (result.ok) await finish(result.data);
            return;
        }
        const one = reservations === 1;
        const dates = firstReservations.map(date => `${daysText(dayOf(wallInstant(date)), dayOf(wallInstant(date)), today)}, ${spokenTime(minuteOf(wallInstant(date)))}`);
        const result = await confirmAction({
            ...request, icon: reservations ? "warning" : "question",
            title: !reservations ? t("¿Guardar estos bloqueos?") : one ? t("Ya tienes una cita en ese tiempo") : t("Ya tienes {reservations} citas en ese tiempo", { reservations }),
            text: !reservations ? t("Tus clientes no podrán reservar en ese tiempo. No tienes citas ahí.")
                : one ? t("No se cancela. Si no puedes atenderla, cámbiala o cancélala desde la Agenda.") : t("No se cancelan. Si no puedes atenderlas, cámbialas o cancélalas desde la Agenda."),
            details: [[t("Bloqueo"), summary.title], [t("Cuándo"), summary.period],
                [one ? t("Cita") : t("Citas"), dates.length ? [...dates, ...(reservations > dates.length ? [t("y {reservations} más", { reservations: reservations - dates.length })] : [])].join("\n") : undefined]],
            action: reservations ? t("Bloquear igual") : t("Guardar bloqueos"), cancel: t("Volver"),
            request: () => apiPost<Review>(url, { ...body, ...(reservations && { keepReservations: true }) })
        });
        if (result?.ok) await finish(result.data);
    });
    async function undoSave(ids: number[]) {
        const result = await runRequest({ busy: t("Deshaciendo el bloqueo…"), failed: t("No pudimos deshacer el bloqueo"), request: () => apiDelete(`${url}&ids=${ids.join(",")}`) });
        if (!result.ok) return;
        setReload(value => value + 1);
        onChange();
        await showSuccess(blockRemoved);
    }
    const remove = (block: SavedBlock) => run(async () => {
        const { startsAt, endsAt } = savedBlocks.blocks!.find(item => item.id === block.id)!;
        if (!await removeBlock(businessId, { id: block.id, startsAt, endsAt })) return;
        setReload(value => value + 1);
        onChange();
        await showSuccess(blockRemoved);
    });

    const shared = { today, limit, draft: shown, saved };
    const tool = `${calendarControl} gap-2 max-sm:px-2 sm:min-h-9 sm:min-w-9`;
    const link = "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-brand-800 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50 sm:min-h-9";
    return <section aria-label={t("Bloquear tiempo")} aria-busy={busy} className="min-w-0 space-y-3 p-4 sm:p-5">
        <div ref={surface} {...selection.handlers} className="min-w-0 select-none [-webkit-touch-callout:none]">
            <h3 ref={headingRef} tabIndex={-1} className="sr-only">{t("Bloquear tiempo")}</h3>
            <CalendarToolbar compact label={label} unit={units[view]} atStart={period.start <= wallOf(today)} onMove={move} onToday={() => { setZoom(""); setPanel(null); onShowDay(today); }}>
                <SegmentedControl label={t("Vista del calendario")} value={view} options={views.map(([key, text]) => [key, t(text)] as const)} onChange={changeView} />
            </CalendarToolbar>
            <div className="mb-2 flex flex-wrap items-center gap-1.5 sm:gap-2">
                {view !== "year" && <button type="button" {...cellProps("week", period)} disabled={busy} aria-pressed={allPicked} className={`${tool} aria-pressed:border-warning-400 aria-pressed:bg-warning-100 aria-pressed:text-warning-900`}>{wholeText[view]}</button>}
                <button type="button" className={tool} disabled={busy} aria-haspopup="dialog" onClick={event => { anchor.current = event.currentTarget; setPanel("dates"); }}>{t("Elegir fechas")}</button>
                <p className="hidden min-w-0 flex-1 text-xs text-neutral-600 lg:block">{view === "year" ? t("Clic para elegir un mes. Doble clic para abrirlo.") : view === "month" ? t("Clic para elegir un día. Doble clic para ver sus horas.") : t("Arrastra sobre las horas que quieres bloquear.")}</p>
                <div className="ml-auto flex gap-1">
                    <button type="button" className={tool} aria-label={t("Deshacer")} title={t("Deshacer")} disabled={!canUndo || busy} onClick={undo}><AppIcon name="undo" className="size-4" /></button>
                    <button type="button" className={tool} aria-label={t("Rehacer")} title={t("Rehacer")} disabled={!canRedo || busy} onClick={redo}><AppIcon name="redo" className="size-4" /></button>
                </div>
            </div>
            {loadError && <div className="mb-3"><RequestFeedback loading="" error={loadError} onRetry={() => { setSavedBlocks({}); setReload(value => value + 1); }} /></div>}
            <div data-zoom key={view} className={zoom} aria-busy={loading}>
                {view === "year" ? <YearView {...shared} day={day} /> : view === "month" ? <MonthView {...shared} day={day} infoFor={infoFor} />
                    : <HoursView {...shared} days={days} infoFor={infoFor} onDetails={(start, trigger) => showDetails(trigger, start)} />}
            </div>
        </div>
        <BlockLegend />
        {/* Mientras se arrastra no tapa los días de abajo. */}
        {shown.length > 0 && <PageFooter sticky className={`late-bar ${selection.dragging ? "invisible" : ""}`}
            status={<div className="flex min-w-0 flex-1 basis-64 flex-wrap items-center gap-x-4 gap-y-0.5">
                    <div role="status" className="min-w-0 text-sm break-words"><p className="font-semibold text-ink">{summary.title}</p><p className="text-neutral-600 first-letter:uppercase">{summary.period}</p></div>
                    <div className="-ml-2 flex flex-wrap">
                        {touched && lastDay && <button type="button" className={link} disabled={busy} onClick={() => selection.openDay(touched)}><AppIcon name="hours" className="size-4 shrink-0" />{t("Elegir horas")}</button>}
                        {touched?.kind === "month" && <button type="button" className={link} disabled={busy} onClick={() => open(touched)}><AppIcon name="calendar" className="size-4 shrink-0" />{t("Abrir mes")}</button>}
                        <button type="button" className={link} disabled={busy} aria-haspopup="dialog" onClick={event => showDetails(event.currentTarget)}><AppIcon name="note" className="size-4 shrink-0" />{reason.trim() ? t("Ver motivo") : t("Detalles")}</button>
                        <button type="button" className={link} disabled={busy} onClick={() => { setPanel(null); commit([]); }}><span>{t("Limpiar")}<span className="max-sm:sr-only"> {t("selección")}</span></span></button>
                    </div>
                </div>}>
                    <button type="button" className={panelSecondary} disabled={busy} onClick={onClose}>{t("Cancelar")}</button>
                    <button type="button" className={`${panelPrimary} max-sm:flex-1`} disabled={busy || !summary.pending.length} onClick={() => void save()}>{!busy && <AppIcon name="block" className="size-4 shrink-0" />}{busy ? t("Guardando…") : t("Guardar bloqueos")}</button>
        </PageFooter>}
        {panel === "dates" && <BlockPopover title={t("Elegir fechas")} anchor={anchor} onClose={() => setPanel(null)}>
            <DatesForm day={day < today ? today : day} today={today} onAdd={range => { commit(mergeRanges([...draft, range])); setTouched({ kind: "day", ...range }); setPanel(null); onShowDay(dayOf(range.start)); }} />
        </BlockPopover>}
        {panel === "details" && target && <BlockPopover title={chosen ? rangeText(chosen, today) : rangeText(target, today)} anchor={anchor} onClose={() => setPanel(null)}>
            {chosen && <>
                {isPartial(chosen) ? <TimesForm key={`${chosen.start}-${chosen.end}`} range={chosen} limit={now} onChange={changeRange} />
                    : <p className="text-neutral-600">{t("Duración:")} {(chosen.end - chosen.start) % dayMinutes ? durationText(chosen.end - chosen.start) : (chosen.end - chosen.start) === dayMinutes ? t("todo el día") : t("{count} días", { count: (chosen.end - chosen.start) / dayMinutes })}</p>}
                <label className="block font-semibold">{t("Motivo")} <span className="font-normal text-neutral-600">{t("(opcional)")}</span>
                    <input type="text" className={`${field} mt-1.5 min-h-11 font-normal placeholder:text-neutral-500`} maxLength={100} value={reason} placeholder={t("Ej. Reunión, vacaciones")} onChange={event => setReason(event.target.value)} />
                    <span className="mt-1 block text-xs font-normal text-neutral-600">{t("Solo lo ves tú. Vale para todo lo seleccionado.")}</span></label>
                <button type="button" className={`${panelSecondary} w-full`} onClick={() => { commit(subtractRanges(draft, [chosen])); setPanel(null); }}>{t("Quitar de la selección")}</button>
            </>}
            {savedHere.length > 0 && <ul aria-label={t("Bloqueos guardados")} className="space-y-2">
                {savedHere.slice(0, 5).map(block => <li key={block.id} className="space-y-2 rounded-lg bg-blocked-100 p-3 text-blocked-900">
                    <p className="flex gap-2 font-semibold"><AppIcon name="block" className="mt-0.5 size-4 shrink-0" /><span className="min-w-0 break-words">{block.reason || t("Bloqueado")}<span className="block font-normal first-letter:uppercase">{rangeText(block, today)}</span></span></p>
                    <button type="button" className={`${panelSecondary} w-full`} onClick={() => { setPanel(null); void remove(block); }}><AppIcon name="remove" className="size-4 shrink-0" />{t("Quitar bloqueo")}</button></li>)}
                {savedHere.length > 5 && <li className="text-neutral-600">{t("Hay {count} más. Abre el día para verlos.", { count: savedHere.length - 5 })}</li>}
            </ul>}
            {view !== "day" && touched && touched.kind !== "week" && !(chosen && lastDay) && <button type="button" className={`${panelSecondary} w-full`} onClick={() => open(touched)}>{touched.kind === "month" ? t("Abrir mes") : t("Abrir día")}</button>}
        </BlockPopover>}
    </section>;
}
