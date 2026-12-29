"use client";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import { coverHex, type CoverColor } from "@/app/lib/business-cover";
import { demoTime } from "./demo-trades";
import styles from "./DayScene.module.css";

/** Una semana inventada, en el orden en que entran las reservas: día (0 = lunes), hora, cliente y servicio. */
const week: [number, number, string, keyof typeof services][] = [
    [3, 9, "Laura Mena", "Color"], [0, 8, "Andrés Mora", "Corte"], [2, 10, "Sofía Rojas", "Peinado"], [4, 14, "Diego Solís", "Barba"], [2, 14, "Mariana Vega", "Corte"],
    [1, 9, "Luis Araya", "Barba"], [4, 9, "Elena Castro", "Color"], [3, 15, "Pablo Núñez", "Corte"], [0, 13, "Rosa Quirós", "Peinado"], [2, 8, "Iván Salas", "Barba"],
    [1, 14, "Karla Brenes", "Color"], [4, 11, "Óscar León", "Corte"], [3, 11, "Paula Soto", "Peinado"], [0, 16, "Bruno Díaz", "Corte"], [2, 16, "Ana Ureña", "Color"],
    [1, 11, "Marco Gil", "Corte"], [4, 16, "Lucía Mata", "Peinado"], [3, 13, "Hugo Vargas", "Barba"], [0, 10, "Inés Rivas", "Color"], [1, 16, "Tomás Cruz", "Barba"]
];
/** [color, horas] de cada servicio. */
const services = { Corte: ["petroleo", 1], Barba: ["azul", 1], Color: ["ciruela", 2], Peinado: ["terracota", 1] } satisfies Record<string, [CoverColor, number]>;
const days = ["Lun", "Mar", "Mié", "Jue", "Vie"];
const OPEN = 8, HOURS = 10, LUNCH = 12;
/** [paso, título, texto, citas]. A cada etapa le toca una luz; la primera de las cuatro es la de la portada. */
const LIGHTS = 4;
const stages: [string, string, string, number][] = [
    ["Las reservas", "Caen las citas", "Tus clientes ven tus horas libres y eligen la suya, sin escribirte.", 7],
    ["Los avisos", "Todo confirmado", "Cada cita se confirma al instante y te llega el aviso.", 14],
    ["Tu semana", "Semana llena", "Veinte citas, y ni un solo mensaje de ida y vuelta.", 20]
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

    return <section ref={root} aria-labelledby="home-title" data-stage={stage} className={styles.root}>
        <div className={styles.pin}>
            <div aria-hidden="true" className={styles.stage}>
                {lights}
                <div className={styles.counts}>{stages.map(([step,,, count], index) => <span key={step} data-on={stage === index ? "" : undefined} data-past={stage > index ? "" : undefined}>{count}</span>)}</div>
                <div className={styles.front}>{lights}</div>
                <div className={styles.screen}>
                    <div className={styles.side}><b>vb</b>{(["calendar", "reservations", "clients", "statistics"] as const).map((icon, index) => <span key={icon} data-on={index === 0 ? "" : undefined}><AppIcon name={icon} className="size-8" /></span>)}</div>
                    <div className={styles.app}>
                        <div className={styles.head}><strong>Marzo</strong><span className={styles.range}>11 – 15</span><span className={styles.tabs}><i>Día</i><i data-on="">Semana</i><i>Mes</i></span></div>
                        <div className={styles.days}>{days.map((day, index) => <span key={day} data-on={index === 2 ? "" : undefined}>{day} <b>{index + 11}</b></span>)}</div>
                        <div className={styles.grid}>
                            {Array.from({ length: HOURS }, (_, index) => <span key={index} className={styles.hour} style={{ gridRow: index + 1 }}>{demoTime((OPEN + index) * 60).split(" ")[0]}</span>)}
                            {days.map((day, index) => <span key={day} className={styles.lunch} data-day={index} style={{ gridColumn: `var(--d${index})`, gridRow: LUNCH - OPEN + 1 }}>Almuerzo</span>)}
                            {week.map(([day, hour, name, service], index) => <p key={name} data-day={day} data-on={index < rows ? "" : undefined} className={styles.event}
                                style={{ "--c": coverHex(services[service][0]), "--i": index % 7, gridColumn: `var(--d${day})`, gridRow: `${hour - OPEN + 1} / span ${services[service][1]}` } as CSSProperties}>
                                <strong>{name}</strong><span>{service}</span><em data-on={stage >= 1 ? "" : undefined}><AppIcon name="success" className="size-5" /></em>
                            </p>)}
                        </div>
                    </div>
                    {latest && <div key={latest[2]} className={styles.toast}><span><AppIcon name="notifications" className="size-8" /></span><p><strong>Nueva cita de {latest[2]}</strong>{days[latest[0]]} {latest[0] + 11}, {demoTime(latest[1] * 60)}</p></div>}
                </div>
            </div>
            <div className={styles.intro} onFocus={() => { if (stage >= 0) window.scrollTo({ top: 0 }); }}>
                {children}
                <button type="button" onPointerDown={press} onPointerUp={release} onPointerCancel={pause} onKeyDown={key} onKeyUp={key} onBlur={release} onContextMenu={event => event.preventDefault()}
                    onClick={event => { if (event.detail === 0) fill(); }} className={styles.hold}>
                    <span aria-hidden="true" className={styles.level} /><span className="relative">{full ? "Volver a llenar" : "Mantén para llenar tu semana"}</span>
                </button>
                <p role="status" className="sr-only">{full ? "Semana llena: 20 citas de ejemplo." : ""}</p>
            </div>
            <ol aria-label="Una semana con Virtual Buddy" className={styles.stages}>
                {stages.map(([step, title, text], index) => <li key={step} data-on={stage === index ? "" : undefined}><h2>{title}</h2><p>{text}</p></li>)}
            </ol>
            <div aria-hidden="true" className={styles.track}><span className={styles.trackFill} />{stages.map(([step]) => <span key={step}>{step}</span>)}</div>
        </div>
    </section>;
}
