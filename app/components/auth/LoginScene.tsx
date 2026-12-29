import WeekScreen, { week } from "@/app/components/landing/WeekScreen";
import BookedToast from "./BookedToast";
import styles from "./AuthScene.module.css";

/** La tableta con una semana llena y un aviso. Datos inventados y fijos; no consulta nada. */
export default function LoginScene() {
    return <div className={styles.scene}>
        <div aria-hidden="true" className={styles.stage}>
            <div className={styles.light3} />
            <div className={styles.frame}><WeekScreen rows={week.length} checked entering /></div>
        </div>
        <div className={styles.text}>
            <p className="text-balance text-3xl font-bold leading-tight tracking-tight">Tu agenda más simple, más productiva.</p>
            <span className="mt-5 block h-0.5 w-14 bg-brand-deep" />
        </div>
        <BookedToast wait="2.4s" />
    </div>;
}
