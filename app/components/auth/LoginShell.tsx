import type { ReactNode } from "react";
import { CalendarCheck, ChartNoAxesColumnIncreasing, UsersRound } from "lucide-react";
import Link from "next/link";
import LanguageSwitch from "@/app/components/i18n/LanguageSwitch";
import Brand from "@/app/components/ui/Brand";
import { t } from "@/app/lib/i18n";
import LoginIllustration from "./LoginIllustration";
import styles from "./login.module.css";

/** Inicio de sesión y registro: el formulario sobre petróleo, a la derecha, y si hay ancho la ilustración a la izquierda. El panel petróleo es igual en claro y en
 *  oscuro, así que fija el tema oscuro y sus colores en `login.module.css`; los campos y avisos los toman de ahí.
 *  `steps`: la tarjeta guarda el mismo alto en todos los pasos, para que nada salte. */
export default function LoginShell({ title, intro, steps = false, children }: { title: string; intro?: string; steps?: boolean; children: ReactNode }) {
    const headline = t("Tu agenda, en control."), last = headline.lastIndexOf(" ") + 1;
    const features = [
        { icon: CalendarCheck, text: t("Organiza tus citas") }, { icon: UsersRound, text: t("Gestiona tus clientes") }, { icon: ChartNoAxesColumnIncreasing, text: t("Haz crecer tu negocio") }
    ];
    return <main className={`auth-shell ${styles.page}`}>
        <div className={styles.card}>
            <div data-theme="dark" className={styles.panel}>
                <div className={`${styles.content} ${steps ? styles.steps : ""}`}>
                    <Link href="/" className={styles.brand}><Brand /></Link>
                    <h1 className={styles.title}>{title}</h1>
                    {intro && <p className={styles.intro}>{intro}</p>}
                    <div className={styles.form}>{children}</div>
                </div>
            </div>
            <div className={styles.showcase}>
                <LoginIllustration className={styles.art} />
                <p className={styles.headline}>{headline.slice(0, last)}<span className="relative inline-block">{headline.slice(last)}
                    <svg aria-hidden="true" viewBox="0 0 132 9" preserveAspectRatio="none" className="absolute top-full left-[4%] h-[.22em] w-[80%]"><path d="M1 8C40 2 90 0 131 3C92 3 42 5 3 9Z" fill="#2FB8A6" /></svg></span></p>
                <ul className={styles.features}>{features.map(({ icon: Icon, text }) => <li key={text}><Icon aria-hidden="true" className="mx-auto mb-1.5 size-7 text-brand" strokeWidth={2} /><span className="mx-auto block min-w-min max-w-[5.8em]">{text}</span></li>)}</ul>
            </div>
            <LanguageSwitch className={styles.language} />
        </div>
    </main>;
}
