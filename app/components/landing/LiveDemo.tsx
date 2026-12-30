"use client";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import { businessInitials, coverHex } from "@/app/lib/business-cover";
import { bookedTimes, demoDays, demoTime, demoTrades, freeTimes } from "./demo-trades";
import BigTitle from "./BigTitle";
import { calm } from "./motion";
import { t } from "@/app/lib/i18n";
import styles from "./landing.module.css";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700";

/** Reserva de prueba: el teléfono del cliente y el panel del dueño comparten estado. No llama a la API ni guarda nada.
 *  Se muestra sola una vez; en cuanto la persona toca o enfoca algo, manda ella. */
export default function LiveDemo({ children }: { children?: ReactNode }) {
    const [tradeIndex, setTradeIndex] = useState(0);
    const [day, setDay] = useState<number | null>(null);
    const [time, setTime] = useState<number | null>(null);
    const [done, setDone] = useState(false);
    const stage = useRef<HTMLDivElement>(null);
    const result = useRef<HTMLParagraphElement>(null);
    const timers = useRef<number[]>([]);
    const touched = useRef(false);

    const trade = demoTrades[tradeIndex];
    const color = coverHex(trade.color);
    const shownDay = demoDays[day ?? 3], shownDate = `${t(shownDay[2])} ${shownDay[1]}`;
    const taken = trade.seats ? trade.seats[0] + (done ? 1 : 0) : 0;
    const rotation = shownDay[1] % trade.booked.length;
    const rows = bookedTimes.map((at, index) => {
        const [name, detail] = trade.booked[(index + rotation) % trade.booked.length];
        return { at, name: t(name), detail: t(detail), fresh: false };
    });
    if (done && time !== null) rows.push({ at: time, fresh: true, ...(trade.seats ? { name: trade.service, detail: t("{remaining} de {capacity} cupos", { remaining: taken, capacity: trade.seats[1] }) } : { name: "Laura Mena", detail: trade.service }) });
    rows.sort((a, b) => a.at - b.at);

    function stop() { touched.current = true; timers.current.forEach(window.clearTimeout); timers.current = []; }
    function reset() { stop(); setDay(null); setTime(null); setDone(false); }
    function play(first: number) {
        if (calm()) return;
        timers.current = [
            window.setTimeout(() => setDay(3), first),
            window.setTimeout(() => setTime(freeTimes[1]), first + 800),
            window.setTimeout(() => setDone(true), first + 1800)
        ];
    }
    const autoplay = useEffectEvent(() => { if (!touched.current) play(900); });

    useEffect(() => {
        const area = stage.current;
        if (!area) return;
        const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
            if (!entries.some(entry => entry.isIntersecting)) return;
            observer?.disconnect();
            autoplay();
        }, { threshold: 0.35 });
        observer?.observe(area);
        return () => {
            observer?.disconnect();
            timers.current.forEach(window.clearTimeout);
        };
    }, []);

    function choose(index: number) { reset(); setTradeIndex(index); play(500); }
    function again() {
        reset();
        requestAnimationFrame(() => stage.current?.querySelector("button")?.focus());
    }
    function confirm() {
        stop();
        setDone(true);
        requestAnimationFrame(() => result.current?.focus());
    }

    return <section id="demostracion" data-theme="light" aria-labelledby="demo-title" className="relative isolate overflow-clip text-brand-deep">
        <div aria-hidden="true" className={`${styles.room} absolute inset-0 -z-10`} />
        <div role="group" aria-label={t("Demostración: reserva una cita de prueba")} className={`${styles.edge} pb-12 pt-14 sm:pb-16 sm:pt-20`}>
        <BigTitle id="demo-title">{t("Tu cliente reserva. Tú solo lo ves llegar.")}</BigTitle>
        <p className="mt-4 max-w-xl text-lg font-medium">{t("Toca el teléfono y reserva como un cliente. Sin citas dobles.")}</p>
        <div className="mt-6 grid w-full grid-cols-3 gap-1 rounded-2xl bg-surface/70 p-1.5 sm:inline-flex sm:w-auto">
            {demoTrades.map((item, index) => <button key={item.art} type="button" aria-pressed={index === tradeIndex} onClick={() => choose(index)}
                className={`min-h-11 cursor-pointer rounded-xl px-2 text-sm font-semibold transition-colors hover:bg-surface/80 aria-pressed:bg-brand-deep aria-pressed:text-on-brand sm:px-4 ${focus}`}>{item.label}</button>)}
        </div>

        <div ref={stage} onFocusCapture={stop} data-demo="" className="mt-8 text-ink">
            <div className="relative flex flex-col items-center lg:flex-row lg:items-end">
                {/* Cliente */}
                <div className={`${styles.device} ${styles.fromClient} relative z-10 w-full max-w-74 shrink-0 rounded-[2.9rem] p-2.5`}>
                    <div className="flex h-118 flex-col overflow-hidden rounded-[2.3rem] bg-canvas px-3.5 pb-4 pt-3">
                        <span aria-hidden="true" className="mx-auto mb-3 block h-5 w-20 shrink-0 rounded-full bg-[#15191a]" />
                        <div key={trade.art} className={`${styles.swap} shrink-0 overflow-hidden rounded-xl border border-line bg-surface`}>
                            <div className="h-14" style={{ backgroundColor: color }} />
                            <div className="flex items-start gap-2.5 px-3 pb-3">
                                <span aria-hidden="true" className="relative -mt-4 flex size-12 shrink-0 items-center justify-center rounded-xl border-3 border-surface text-sm font-bold text-white" style={{ backgroundColor: color }}>{businessInitials(trade.business)}</span>
                                <p className="min-w-0 pt-1.5 text-xs text-muted"><strong className="block text-sm text-ink">{trade.business}</strong>{trade.service} · {trade.minutes} {t("min")}</p>
                            </div>
                        </div>
                        {done && time !== null ? <div className={`${styles.swap} flex flex-1 flex-col items-center justify-center text-center`}>
                            <span className={`${styles.pulse} flex size-16 items-center justify-center rounded-full bg-success text-on-brand`}><AppIcon name="success" className="size-8" /></span>
                            <p ref={result} tabIndex={-1} className="mt-4 rounded text-lg font-bold outline-none">{t("Cita confirmada")}<span className="mt-0.5 block text-sm font-normal text-neutral-700">{shownDate}, {demoTime(time)}</span></p>
                            <button type="button" onClick={again} className={`mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-semibold text-brand-700 underline ${focus}`}>{t("Probar otra vez")}</button>
                        </div> : <>
                            <p className="mt-3.5 text-sm font-bold">{t("Elige el día")}</p>
                            <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                                {demoDays.map(([short, number, long], index) => <button key={number} type="button" aria-label={`${t(long)} ${number}`} aria-pressed={day === index} onClick={() => { stop(); setDay(index); }}
                                    className={`${styles.pick} min-h-12 cursor-pointer rounded-xl border py-1 text-center text-[0.6875rem] ${focus} ${day === index ? "border-brand-deep bg-brand-deep text-on-brand" : "border-line bg-surface text-neutral-800 hover:bg-brand-50"}`}>{t(short)}<strong className="block text-sm">{number}</strong></button>)}
                            </div>
                            <p className="mt-3 text-sm font-bold">{t("Elige la hora")}</p>
                            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                                {freeTimes.map(value => <button key={value} type="button" aria-pressed={time === value} onClick={() => { stop(); setTime(value); }}
                                    className={`${styles.pick} min-h-11 cursor-pointer rounded-xl border px-1 text-center text-xs font-semibold ${focus} ${time === value ? "border-brand-deep bg-brand-deep text-on-brand" : "border-line bg-surface text-neutral-800 hover:bg-brand-50"}`}>{demoTime(value)}{trade.seats && <span className="block font-normal">{t("Quedan {count}", { count: trade.seats[1] - trade.seats[0] })}</span>}</button>)}
                            </div>
                            <button type="button" disabled={day === null || time === null} onClick={confirm}
                                className={`${styles.pick} mt-auto min-h-11 shrink-0 cursor-pointer rounded-xl text-sm font-semibold ${focus} ${day !== null && time !== null ? "bg-brand-deep text-on-brand" : "bg-neutral-200 text-neutral-700 disabled:cursor-default"}`}>{t("Confirmar")}</button>
                        </>}
                    </div>
                </div>

                {/* Dueño */}
                <div className={`${styles.device} ${styles.fromOwner} relative -mt-6 w-full min-w-0 rounded-[1.9rem] p-2.5 sm:p-3.5 lg:-ml-10 lg:mt-0 lg:flex-1`}>
                    <div className="flex overflow-hidden rounded-[1.25rem] bg-surface">
                        <div aria-hidden="true" className="hidden w-28 shrink-0 flex-col items-center gap-3 bg-brand-deep pl-10 pt-5 text-brand-200 lg:flex">
                            <b className="mb-2 text-xl tracking-tighter text-white">vb</b>
                            {(["calendar", "reservations", "clients", "statistics"] as const).map((icon, index) => <span key={icon} className={`flex size-10 items-center justify-center rounded-xl ${index === 0 ? "bg-surface text-brand-deep" : ""}`}><AppIcon name={icon} /></span>)}
                        </div>
                        <div className="min-w-0 flex-1 p-4 pt-9 sm:p-6 sm:pt-10 lg:pt-5">
                            <p className="text-sm font-semibold text-muted">{t("Lo que ve el negocio")}</p>
                            <div className="flex items-center justify-between gap-3">
                                <p className="text-2xl font-bold tracking-tight">{shownDate}</p>
                                <p key={rows.length} className={`${styles.swap} rounded-full bg-brand-100 px-3 py-1 text-sm font-bold text-brand-deep`}>{rows.length} {trade.seats ? t("clases") : t("citas")}</p>
                            </div>
                            <ul className="mt-3 min-h-72 border-t border-line">
                                {rows.map(row => <li key={`${trade.art}-${row.fresh ? "nueva" : row.at}`} className={`flex items-center gap-3 border-b border-line py-1.5 ${row.fresh ? styles.drop : ""}`}>
                                    <span className="w-19 shrink-0 text-right text-xs font-semibold whitespace-nowrap">{demoTime(row.at)}</span>
                                    <p data-new={row.fresh ? "" : undefined} className={`flex min-h-13 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border-l-5 px-3 text-sm ${row.fresh ? "border-success bg-success-100" : "border-brand-400 bg-brand-50"}`}>
                                        <span className="min-w-0"><strong className="block">{row.name}</strong><span className="text-neutral-700">{row.detail}</span></span>
                                        {row.fresh && <span className="rounded-full bg-success px-2.5 py-0.5 text-xs font-bold text-on-brand">{t("Nueva")}</span>}
                                    </p>
                                </li>)}
                            </ul>
                        </div>
                    </div>
                    {done && time !== null && <p className={`${styles.toast} absolute bottom-7 right-7 flex items-center gap-3 rounded-2xl bg-brand-deep py-2.5 pl-2.5 pr-4 text-sm text-on-brand shadow-2xl max-sm:hidden`}><span className="flex size-9 items-center justify-center rounded-xl bg-success"><AppIcon name="notifications" /></span><span><strong className="block">{t("Nueva reserva")}</strong>{shownDate}, {demoTime(time)}</span></p>}
                </div>
            </div>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">{children}<p className="text-sm font-medium">{t("Es una demostración con datos inventados: no crea citas.")}</p></div>
        </div>
    </section>;
}
