import { CoverArtIcon } from "@/app/components/directory/BusinessCover";
import WeekScreen, { week } from "@/app/components/landing/WeekScreen";
import { step } from "@/app/components/landing/motion";
import AppIcon from "@/app/components/ui/AppIcon";
import { coverHex } from "@/app/lib/business-cover";
import screen from "@/app/components/landing/DayScene.module.css";
import BookedToast from "./BookedToast";
import styles from "./AuthScene.module.css";

const days = ["Lun 11", "Mar 12", "Mié 13", "Jue 14", "Vie 15"];
const hours = ["8:00", "9:00", "10:30", "1:00", "2:30", "4:00"];

function Points({ items }: { items: string[] }) {
    return <ul className={`${styles.text} space-y-4 text-lg font-semibold`}>{items.map((item, index) => <li key={item} style={step(index)} className="flex items-center gap-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-brand-deep"><AppIcon name="success" className="size-4" /></span>{item}</li>)}</ul>;
}

/** La tableta de la portada muestra lo que la persona obtiene según «¿Qué quieres hacer primero?». Solo CSS: el formulario manda.
 *  Datos inventados y fijos; no consulta nada. */
export default function RegisterScene() {
    const color = { backgroundColor: coverHex("terracota") };
    return <div className={styles.scene}>
        <div aria-hidden="true" className={styles.stage}>
            <div className={styles.light1} />
            <div className="hidden group-has-[input[value=business]:checked]/auth:contents">
                <div className={styles.frame}><WeekScreen rows={week.length} checked entering /></div>
            </div>
            <div className="contents group-has-[input[value=business]:checked]/auth:hidden">
                <div className={styles.light3} />
                <div className={styles.frame}><div className={`${screen.screen} ${styles.booking}`}>
                    <div className={styles.cover} style={color}><CoverArtIcon art="barberia" className="size-30" /></div>
                    <div className={styles.who}><b style={color}>EA</b><span><strong>Estudio Aurora</strong>Corte clásico · 30 min</span></div>
                    <div className={styles.choice}>
                        <h3>Elige el día</h3>
                        <div className={styles.chips}>{days.map(day => <span key={day} data-on={day === "Jue 14" ? "" : undefined}>{day.split(" ")[0]}<br />{day.split(" ")[1]}</span>)}</div>
                        <h3>Elige la hora</h3>
                        <div className={`${styles.chips} ${styles.hours}`}>{hours.map(hour => <span key={hour} data-on={hour === "10:30" ? "" : undefined}>{hour}</span>)}</div>
                    </div>
                </div></div>
            </div>
        </div>
        <div className="hidden group-has-[input[value=business]:checked]/auth:contents"><Points items={["Recibe citas", "Organiza tu semana", "Haz crecer tu negocio"]} /></div>
        <div className="contents group-has-[input[value=business]:checked]/auth:hidden"><Points items={["Elige tu servicio", "Escoge día y hora", "Confirma al instante"]} /><BookedToast wait="1.1s" /></div>
    </div>;
}
