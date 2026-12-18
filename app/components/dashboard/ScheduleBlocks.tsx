"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import DateRangePicker from "@/app/components/calendar/DateRangePicker";
import DateTimePicker from "@/app/components/calendar/DateTimePicker";
import { apiDelete, apiGet, apiPost } from "@/app/lib/api/client";
import { calendarTimeZone, formatAppointment } from "@/app/lib/calendar";
import { compactTime, type Block } from "./agenda-events";
import { panelPrimary, panelSecondary } from "./panel-styles";
import { scheduleBlockRange } from "./schedule-block-form";

const dateLabel = new Intl.DateTimeFormat("es-CR", { dateStyle: "medium", timeZone: calendarTimeZone });

function blockLabel(block: Block) {
    const start = new Date(block.startsAt);
    const end = new Date(block.endsAt);
    if (compactTime.format(start) !== "00:00" || compactTime.format(end) !== "00:00") {
        return { kind: "Por horas", range: `${formatAppointment(start)} → ${formatAppointment(end)}` };
    }

    const first = dateLabel.format(start);
    const last = dateLabel.format(new Date(+end - 1));
    return { kind: first === last ? "Día completo" : "Días completos", range: first === last ? first : `${first} – ${last}` };
}

export default function ScheduleBlocks({ businessId, onChange, refreshKey = 0 }: { businessId: number; onChange: () => void; refreshKey?: number }) {
    const endpoint = `/api/v1/schedule-block?businessId=${businessId}`;
    const [blocks, setBlocks] = useState<Block[] | null>(null);
    const [editing, setEditing] = useState(false);
    const [range, setRange] = useState({ start: "", end: "" });
    const [wholeDays, setWholeDays] = useState(true);
    const [busy, setBusy] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [error, setError] = useState("");
    const [errorAttempt, setErrorAttempt] = useState(0);
    const [notice, setNotice] = useState("");
    const [retry, setRetry] = useState(0);
    const [removal, setRemoval] = useState<Block | null>(null);
    const removalHeadingId = useId();
    const removalHeading = useRef<HTMLHeadingElement>(null);
    const removalTrigger = useRef<HTMLElement | null>(null);
    const submitting = useRef(false);
    const editor = useRef<HTMLFormElement>(null);
    const newButton = useRef<HTMLButtonElement>(null);
    const errorRef = useRef<HTMLParagraphElement>(null);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const loadErrorRef = useRef<HTMLDivElement>(null);
    const retrying = useRef(false);
    const [retryPending, setRetryPending] = useState(false);
    const focusFrame = useRef<number | null>(null);
    function moveFocus(target: () => HTMLElement | null) {
        if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current);
        focusFrame.current = requestAnimationFrame(() => { focusFrame.current = null; target()?.focus(); });
    }
    useEffect(() => () => { if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current); }, []);
    useEffect(() => {
        if (!error) return;
        if (focusFrame.current !== null) {
            cancelAnimationFrame(focusFrame.current);
            focusFrame.current = null;
        }
        errorRef.current?.focus();
    }, [error, errorAttempt]);
    function reportError(message: string) {
        setError(message);
        // El texto puede ser el mismo. Cada intento debe volver a llevar el foco al error.
        setErrorAttempt(attempt => attempt + 1);
    }
    function returnFocus() { moveFocus(() => newButton.current); }

    useEffect(() => {
        let active = true;
        apiGet<{ blocks: Block[] }>(endpoint).then(result => {
            if (!active) return;
            if (result.ok) { setBlocks(result.data.blocks); setLoadError(""); }
            else setLoadError(result.message);
            if (retrying.current) {
                retrying.current = false;
                setRetryPending(false);
                moveFocus(() => active ? result.ok ? headingRef.current : loadErrorRef.current : null);
            }
        });
        return () => { active = false; };
    }, [endpoint, retry, refreshKey]);

    function toggleEditor(open: boolean) {
        setEditing(open);
        setWholeDays(true);
        setRange({ start: "", end: "" });
        setError("");
        setNotice("");
        moveFocus(() => open ? editor.current?.querySelector<HTMLElement>("input:not([type=hidden]),button,select") ?? null : newButton.current);
    }

    async function add(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current || removal) return;
        const data = new FormData(event.currentTarget);
        const range = scheduleBlockRange(String(data.get("blockStart") ?? ""), String(data.get("blockEnd") ?? ""), wholeDays);
        if (!range.ok) { reportError(range.error); return; }
        submitting.current = true;
        setBusy(true);
        setError("");
        setNotice("");
        try {
            const result = await apiPost<{ block: Block }>(endpoint, range.data);
            if (result.ok) {
                const { block } = result.data;
                setBlocks(previous => [...(previous ?? []).filter(item => item.id !== block.id), block]
                    .sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
                setEditing(false);
                setNotice("Horario bloqueado.");
                onChange();
                returnFocus();
            } else reportError(result.message);
        } finally { submitting.current = false; setBusy(false); }
    }

    function askRemoval(block: Block) {
        if (submitting.current) return;
        removalTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setRemoval(block);
        setError("");
        setNotice("");
        moveFocus(() => removalHeading.current);
    }

    function cancelRemoval() {
        if (submitting.current) return;
        setRemoval(null);
        setError("");
        moveFocus(() => removalTrigger.current?.isConnected ? removalTrigger.current : newButton.current);
    }

    async function remove() {
        if (!removal || submitting.current) return;
        submitting.current = true;
        setBusy(true);
        setError("");
        try {
            const result = await apiDelete(`${endpoint}&id=${removal.id}`);
            if (result.ok) {
                setBlocks(previous => previous?.filter(block => block.id !== removal.id) ?? null);
                setRemoval(null);
                setNotice("Bloqueo eliminado.");
                onChange();
                returnFocus();
            } else reportError(result.message);
        } finally { submitting.current = false; setBusy(false); }
    }

    const errorMessage = error && <p ref={errorRef} tabIndex={-1} role="alert" className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{error}</p>;
    const locked = busy || removal !== null;

    return (
        <section aria-labelledby="schedule-blocks-title" className="min-w-0 rounded-xl border border-brand-100 bg-white">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-4 py-4 sm:px-5">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 id="schedule-blocks-title" ref={headingRef} tabIndex={-1} className="font-bold text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-700">Bloqueos del negocio</h3>
                        <span className="rounded-full bg-warning-50 px-2 py-0.5 text-xs font-semibold text-warning-900">Todos los servicios</span>
                    </div>
                    <p className="mt-1 text-sm text-neutral-600">Cierra horas o días. Las citas ya confirmadas siguen en la agenda.</p>
                </div>
                <button ref={newButton} type="button" className={panelSecondary} disabled={locked || !blocks} aria-expanded={editing}
                    onClick={() => toggleEditor(!editing)}>
                    <span aria-hidden="true">+</span> Nuevo bloqueo
                </button>
            </header>

            <div className="space-y-3 px-4 py-4 sm:px-5">
                {loadError && (
                    <div ref={loadErrorRef} role="alert" tabIndex={-1} aria-busy={retryPending}
                        className="flex flex-wrap items-center gap-3 rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-brand-700">
                        <p>No se pudieron cargar los bloqueos. {loadError}</p>
                        <button type="button" className={panelSecondary} aria-disabled={retryPending} onClick={() => {
                            if (retrying.current) return;
                            retrying.current = true;
                            setRetryPending(true);
                            setRetry(n => n + 1);
                        }}>{retryPending ? "Reintentando…" : "Reintentar"}</button>
                        {retryPending && <p role="status">Volviendo a cargar los bloqueos…</p>}
                    </div>
                )}
                {notice && <p role="status" className="rounded-lg bg-success-50 px-3 py-2 text-sm text-success-800">{notice}</p>}
                {!editing && !removal && errorMessage}
                {removal && <section aria-labelledby={removalHeadingId} aria-busy={busy}
                    onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); cancelRemoval(); } }}
                    className="min-w-0 space-y-3 rounded-xl border border-warning-200 bg-warning-50 p-3 sm:p-4">
                    <h4 id={removalHeadingId} ref={removalHeading} tabIndex={-1} className="font-bold text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600">¿Quitar este bloqueo?</h4>
                    <p className="break-words text-sm text-neutral-800">{blockLabel(removal).kind} · {blockLabel(removal).range} · Hora de Costa Rica</p>
                    <p className="text-sm text-neutral-700">Afecta a todos los servicios de este negocio. Los horarios configurados podrían volver a estar disponibles si no hay otros bloqueos o reservas. Las citas existentes se conservan.</p>
                    {errorMessage}
                    <div className="flex flex-wrap gap-2">
                        <button type="button" className={panelSecondary} disabled={busy} onClick={cancelRemoval}>Conservar bloqueo</button>
                        <button type="button" className={`${panelSecondary} text-danger-800`} disabled={busy} onClick={() => void remove()}>{busy ? "Quitando bloqueo…" : "Confirmar quitar bloqueo"}</button>
                    </div>
                </section>}
                {editing && (
                    <form ref={editor} onSubmit={add} aria-label="Crear bloqueo" aria-busy={busy} className="space-y-3 rounded-xl border border-brand-100 bg-brand-50/60 p-3 sm:p-4">
                        <fieldset disabled={locked}>
                            <legend className="mb-2 text-sm font-semibold text-neutral-900">Tipo de bloqueo</legend>
                            <div className="flex flex-wrap gap-2">
                                {[
                                    { value: true, label: "Días completos" },
                                    { value: false, label: "Por horas" }
                                ].map(option => (
                                    <label key={option.label} className="cursor-pointer">
                                        <input type="radio" name="block-kind" className="peer sr-only" checked={wholeDays === option.value}
                                            onChange={() => { setWholeDays(option.value); setError(""); }} />
                                        <span className="inline-flex min-h-11 items-center rounded-lg border border-neutral-200 bg-white px-3 text-sm font-medium text-neutral-700 peer-checked:border-brand-300 peer-checked:bg-brand-100 peer-checked:text-brand-900 peer-focus-visible:outline-2 peer-focus-visible:outline-brand-700">
                                            {option.label}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                        {wholeDays ? <DateRangePicker start={range.start} end={range.end} onChange={(start, end) => setRange({ start, end })} disabled={locked} /> :
                            <div className="grid min-w-0 gap-3 xl:grid-cols-2">
                                <DateTimePicker name="blockStart" label="Desde" disabled={locked} />
                                <DateTimePicker name="blockEnd" label="Hasta" disabled={locked} />
                            </div>}
                        {!removal && errorMessage}
                        <div className="flex flex-wrap gap-2">
                            <button type="submit" className={panelPrimary} disabled={locked}>{busy ? "Guardando…" : "Bloquear"}</button>
                            <button type="button" className={panelSecondary} disabled={locked} onClick={() => toggleEditor(false)}>Cancelar</button>
                        </div>
                    </form>
                )}
                {!blocks && !loadError && <p role="status" className="text-sm text-neutral-600">Cargando bloqueos…</p>}
                {blocks?.length === 0 && <p className="rounded-lg border border-dashed border-brand-200 bg-neutral-50 px-3 py-4 text-sm text-neutral-600">No hay bloqueos vigentes.</p>}
                {!!blocks?.length && (
                    <ul className="space-y-2">
                        {blocks.map(block => {
                            const { kind, range } = blockLabel(block);
                            return (
                                <li key={block.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning-100 bg-warning-50/60 px-3 py-2">
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                        <span className="rounded-full bg-warning-100 px-2 py-0.5 text-xs font-semibold text-warning-950">{kind}</span>
                                        <span className="text-sm text-neutral-800">{range}</span>
                                    </div>
                                    <button type="button" disabled={locked} onClick={() => askRemoval(block)}
                                        aria-label={`Quitar bloqueo, ${range}`}
                                        className="min-h-11 rounded-md px-2 py-1.5 text-xs font-semibold text-danger-700 hover:bg-danger-50 focus-visible:outline-2 focus-visible:outline-danger-600 disabled:opacity-50">
                                        Quitar bloqueo
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </section>
    );
}
