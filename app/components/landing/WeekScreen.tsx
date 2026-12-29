import type { CSSProperties, ReactNode } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import { coverHex, type CoverColor } from "@/app/lib/business-cover";
import { demoTime } from "./demo-trades";
import styles from "./DayScene.module.css";

/** Una semana inventada, en el orden en que entran las reservas: día (0 = lunes), hora, cliente y servicio. */
export const week: [number, number, string, keyof typeof services][] = [
    [3, 9, "Laura Mena", "Color"], [0, 8, "Andrés Mora", "Corte"], [2, 10, "Sofía Rojas", "Peinado"], [4, 14, "Diego Solís", "Barba"], [2, 14, "Mariana Vega", "Corte"],
    [1, 9, "Luis Araya", "Barba"], [4, 9, "Elena Castro", "Color"], [3, 15, "Pablo Núñez", "Corte"], [0, 13, "Rosa Quirós", "Peinado"], [2, 8, "Iván Salas", "Barba"],
    [1, 14, "Karla Brenes", "Color"], [4, 11, "Óscar León", "Corte"], [3, 11, "Paula Soto", "Peinado"], [0, 16, "Bruno Díaz", "Corte"], [2, 16, "Ana Ureña", "Color"],
    [1, 11, "Marco Gil", "Corte"], [4, 16, "Lucía Mata", "Peinado"], [3, 13, "Hugo Vargas", "Barba"], [0, 10, "Inés Rivas", "Color"], [1, 16, "Tomás Cruz", "Barba"]
];
/** [color, horas] de cada servicio. */
const services = { Corte: ["petroleo", 1], Barba: ["azul", 1], Color: ["ciruela", 2], Peinado: ["terracota", 1] } satisfies Record<string, [CoverColor, number]>;
export const days = ["Lun", "Mar", "Mié", "Jue", "Vie"];
const OPEN = 8, HOURS = 10, LUNCH = 12;

/** La agenda digital, a la medida de la pantalla de las imágenes. `entering`: las citas entran una tras otra al aparecer. */
export default function WeekScreen({ rows, checked, entering = false, children }: { rows: number; checked: boolean; entering?: boolean; children?: ReactNode }) {
    return <div className={`${styles.screen} ${entering ? styles.entering : ""}`}>
        <div className={styles.side}><b>vb</b>{(["calendar", "reservations", "clients", "statistics"] as const).map((icon, index) => <span key={icon} data-on={index === 0 ? "" : undefined}><AppIcon name={icon} className="size-8" /></span>)}</div>
        <div className={styles.app}>
            <div className={styles.head}><strong>Marzo</strong><span className={styles.range}>11 – 15</span><span className={styles.tabs}><i>Día</i><i data-on="">Semana</i><i>Mes</i></span></div>
            <div className={styles.days}>{days.map((day, index) => <span key={day} data-on={index === 2 ? "" : undefined}>{day} <b>{index + 11}</b></span>)}</div>
            <div className={styles.grid}>
                {Array.from({ length: HOURS }, (_, index) => <span key={index} className={styles.hour} style={{ gridRow: index + 1 }}>{demoTime((OPEN + index) * 60).split(" ")[0]}</span>)}
                {days.map((day, index) => <span key={day} className={styles.lunch} data-day={index} style={{ gridColumn: `var(--d${index})`, gridRow: LUNCH - OPEN + 1 }}>Almuerzo</span>)}
                {week.map(([day, hour, name, service], index) => <p key={name} data-day={day} data-on={index < rows ? "" : undefined} className={styles.event}
                    style={{ "--c": coverHex(services[service][0]), "--i": index % 7, "--n": index, gridColumn: `var(--d${day})`, gridRow: `${hour - OPEN + 1} / span ${services[service][1]}` } as CSSProperties}>
                    <strong>{name}</strong><span>{service}</span><em data-on={checked ? "" : undefined}><AppIcon name="success" className="size-5" /></em>
                </p>)}
            </div>
        </div>
        {children}
    </div>;
}
