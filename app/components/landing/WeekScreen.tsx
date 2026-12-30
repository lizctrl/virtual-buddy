import type { CSSProperties, ReactNode } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import { coverHex, type CoverColor } from "@/app/lib/business-cover";
import { demoTime } from "./demo-trades";
import { msg, t } from "@/app/lib/i18n";
import styles from "./DayScene.module.css";

/** Una semana inventada, en el orden en que entran las reservas: día (0 = lunes), hora, cliente y servicio. */
export const week: [number, number, string, keyof typeof services][] = [
    [3, 9, "Laura Mena", "Color"], [0, 8, "Andrés Mora", "Corte"], [2, 10, "Sofía Rojas", "Peinado"], [4, 14, "Diego Solís", "Barba"], [2, 14, "Mariana Vega", "Corte"],
    [1, 9, "Luis Araya", "Barba"], [4, 9, "Elena Castro", "Color"], [3, 15, "Pablo Núñez", "Corte"], [0, 13, "Rosa Quirós", "Peinado"], [2, 8, "Iván Salas", "Barba"],
    [1, 14, "Karla Brenes", "Color"], [4, 11, "Óscar León", "Corte"], [3, 11, "Paula Soto", "Peinado"], [0, 16, "Bruno Díaz", "Corte"], [2, 16, "Ana Ureña", "Color"],
    [1, 11, "Marco Gil", "Corte"], [4, 16, "Lucía Mata", "Peinado"], [3, 13, "Hugo Vargas", "Barba"], [0, 10, "Inés Rivas", "Color"], [1, 16, "Tomás Cruz", "Barba"]
];
/** [color, horas, nombre] de cada servicio. */
const services = { Corte: ["petroleo", 1, msg("Corte")], Barba: ["azul", 1, msg("Barba")], Color: ["ciruela", 2, msg("Color")], Peinado: ["terracota", 1, msg("Peinado")] } satisfies Record<string, [CoverColor, number, string]>;
export const days = [msg("Lun"), msg("Mar"), msg("Mié"), msg("Jue"), msg("Vie")];
const OPEN = 8, HOURS = 10, LUNCH = 12;

/** La agenda digital, a la medida de la pantalla de las imágenes. */
export default function WeekScreen({ rows, checked, children }: { rows: number; checked: boolean; children?: ReactNode }) {
    return <div className={styles.screen}>
        <div className={styles.side}><b>vb</b>{(["calendar", "reservations", "clients", "statistics"] as const).map((icon, index) => <span key={icon} data-on={index === 0 ? "" : undefined}><AppIcon name={icon} className="size-8" /></span>)}</div>
        <div className={styles.app}>
            <div className={styles.head}><strong>{t("Marzo")}</strong><span className={styles.range}>11 – 15</span><span className={styles.tabs}><i>{t("Día")}</i><i data-on="">{t("Semana")}</i><i>{t("Mes")}</i></span></div>
            <div className={styles.days}>{days.map((day, index) => <span key={day} data-on={index === 2 ? "" : undefined}>{t(day)} <b>{index + 11}</b></span>)}</div>
            <div className={styles.grid}>
                {Array.from({ length: HOURS }, (_, index) => <span key={index} className={styles.hour} style={{ gridRow: index + 1 }}>{demoTime((OPEN + index) * 60).split(" ")[0]}</span>)}
                {days.map((day, index) => <span key={day} className={styles.lunch} data-day={index} style={{ gridColumn: `var(--d${index})`, gridRow: LUNCH - OPEN + 1 }}>{t("Almuerzo")}</span>)}
                {week.map(([day, hour, name, service], index) => <p key={name} data-day={day} data-on={index < rows ? "" : undefined} className={styles.event}
                    style={{ "--c": coverHex(services[service][0]), "--i": index % 7, "--n": index, gridColumn: `var(--d${day})`, gridRow: `${hour - OPEN + 1} / span ${services[service][1]}` } as CSSProperties}>
                    <strong>{name}</strong><span>{t(services[service][2])}</span><em data-on={checked ? "" : undefined}><AppIcon name="success" className="size-5" /></em>
                </p>)}
            </div>
        </div>
        {children}
    </div>;
}
