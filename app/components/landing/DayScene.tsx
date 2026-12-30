"use client";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import { demoTime } from "./demo-trades";
import WeekScreen, { days, week } from "./WeekScreen";
import { msg, t } from "@/app/lib/i18n";
import styles from "./DayScene.module.css";

/** [paso, título, texto, citas]. A cada etapa le toca una luz; la primera de las cuatro es la de la portada. */
const LIGHTS = 4;
const stages: [string, string, string, number][] = [
    [msg("Las reservas"), msg("Caen las citas"), msg("Tus clientes ven tus horas libres y eligen la suya, sin escribirte."), 7],
    [msg("Los avisos"), msg("Todo confirmado"), msg("Cada cita se confirma al instante y te llega el aviso."), 14],
    [msg("Tu semana"), msg("Semana llena"), msg("Veinte citas, y ni un solo mensaje de ida y vuelta."), 20]
];
const START = 3, FULL = week.length, ROWS_PER_MS = 0.007, TAP_MS = 300;
/** Sin recorrido: menos movimiento, o una ventana muy baja. Igual que en DayScene.module.css. */
const STILL = "(prefers-reduced-motion: reduce), (max-aspect-ratio: 1/1) and (max-height: 543px), (max-height: 319px)";
/** Parte del recorrido que ocupa la portada antes de la primera etapa. */
const INTRO = 0.12;

/** La agenda digital en una pantalla, dentro de una escena fija: al bajar pasa el día y se llena la semana; en la portada también se llena
 *  al mantener el botón. Las imágenes son propias (ver design/brand/portada). No llama a la API ni guarda nada. */
export default function DayScene({ children }: { children: ReactNode }) {
    const [stage, setStage] = useState(-1);
    const [held, setHeld] = useState(START);
    const root = useRef<HTMLElement>(null);
    const level = useRef(START);
    const holding = useRef(false);
    const pressedAt = useRef(0);
    const kick = useRef(() => {});

    const rows = stage < 0 ? held : stages[stage][3];
    const full = held === FULL;
    /** Aviso de la última reserva de los días que también se ven en el celular; solo aparece cuando ya entró alguna nueva. */
    const latest = rows > START && rows < FULL ? week.slice(0, rows).findLast(([day]) => day >= 2) : undefined;

    useEffect(() => {
        const area = root.current;
        if (!area || (window.matchMedia?.(STILL).matches ?? true)) return;
        let frame = 0, last = 0, light = 0, shown = -1;
        const tick = (now: number) => {
            const gone = Math.min(50, now - last);
            last = now;
            const travel = area.offsetHeight - window.innerHeight;
            const progress = travel > 0 ? Math.min(1, Math.max(0, -area.getBoundingClientRect().top / travel)) : 0;
            const along = (progress - INTRO) / (1 - INTRO) * stages.length;
            const next = along < 0 ? -1 : Math.min(stages.length - 1, Math.floor(along));
            setStage(next);
            if (next >= 0) { holding.current = false; level.current = START; }
            else if (holding.current) {
                level.current = Math.min(FULL, level.current + gone * ROWS_PER_MS);
                if (level.current === FULL) holding.current = false;
            }
            setHeld(Math.floor(level.current));
            const goal = next < 0 ? (level.current - START) / (FULL - START) * (LIGHTS - 1) : next + 1;
            light += (goal - light) * (1 - Math.exp(-gone / 260));
            if (Math.abs(goal - light) < 0.004) light = goal;
            area.style.setProperty("--light", light.toFixed(3));
            area.style.setProperty("--fill", String((level.current - START) / (FULL - START)));
            area.style.setProperty("--along", String(Math.max(0, along) / stages.length));
            const settled = light === goal && !holding.current && progress === shown;
            shown = progress;
            frame = settled ? 0 : requestAnimationFrame(tick);
        };
        const start = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };
        kick.current = start;
        start();
        window.addEventListener("scroll", start, { passive: true });
        window.addEventListener("resize", start);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", start);
            window.removeEventListener("resize", start);
        };
    }, []);

    function fill() {
        pressedAt.current = performance.now();
        if (level.current >= FULL) level.current = START;
        holding.current = true;
        kick.current();
    }
    function pause() { holding.current = false; }
    /** Un toque corto deja que termine sola; soltar después de mantener, la detiene ahí. */
    function release() { if (performance.now() - pressedAt.current > TAP_MS) pause(); }
    function press(event: PointerEvent<HTMLButtonElement>) {
        if (event.button !== 0) return;
        fill();
        event.currentTarget.setPointerCapture?.(event.pointerId);
    }
    function key(event: KeyboardEvent) {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        if (event.type === "keyup") release();
        else if (!event.repeat) fill();
    }

    const lights = Array.from({ length: LIGHTS }, (_, index) => <span key={index} className={`${styles.light} ${styles[`light${index + 1}`]}`} style={{ "--k": index } as CSSProperties} />);

    return <section ref={root} aria-labelledby="home-title" data-theme="light" data-stage={stage} className={styles.root}>
        <div className={styles.pin}>
            <div aria-hidden="true" className={styles.stage}>
                {lights}
                <div className={styles.counts}>{stages.map(([step,,, count], index) => <span key={step} data-on={stage === index ? "" : undefined} data-past={stage > index ? "" : undefined}>{count}</span>)}</div>
                <div className={styles.front}>{lights}</div>
                <WeekScreen rows={rows} checked={stage >= 1}>
                    {latest && <div key={latest[2]} className={styles.toast}><span><AppIcon name="notifications" className="size-8" /></span><p><strong>{t("Nueva cita de {name}", { name: latest[2] })}</strong>{t(days[latest[0]])} {latest[0] + 11}, {demoTime(latest[1] * 60)}</p></div>}
                </WeekScreen>
            </div>
            <div className={styles.intro} onFocus={() => { if (stage >= 0) window.scrollTo({ top: 0 }); }}>
                {children}
                <button type="button" onPointerDown={press} onPointerUp={release} onPointerCancel={pause} onKeyDown={key} onKeyUp={key} onBlur={release} onContextMenu={event => event.preventDefault()}
                    onClick={event => { if (event.detail === 0) fill(); }} className={styles.hold}>
                    <span aria-hidden="true" className={styles.level} /><span className="relative">{full ? t("Volver a llenar") : t("Mantén para llenar tu semana")}</span>
                </button>
                <p role="status" className="sr-only">{full ? t("Semana llena: 20 citas de ejemplo.") : ""}</p>
            </div>
            <ol aria-label={t("Una semana con Virtual Buddy")} className={styles.stages}>
                {stages.map(([step, title, text], index) => <li key={step} data-on={stage === index ? "" : undefined}><h2>{t(title)}</h2><p>{t(text)}</p></li>)}
            </ol>
            <div aria-hidden="true" className={styles.track}><span className={styles.trackFill} />{stages.map(([step]) => <span key={step}>{t(step)}</span>)}</div>
        </div>
    </section>;
}
