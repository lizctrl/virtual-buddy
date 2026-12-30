import type { ReactNode } from "react";
import { CalendarCheck, ChartNoAxesColumnIncreasing, UsersRound } from "lucide-react";
import Link from "next/link";
import LanguageSwitch from "@/app/components/i18n/LanguageSwitch";
import Brand from "@/app/components/ui/Brand";
import { t } from "@/app/lib/i18n";
import LoginIllustration from "./LoginIllustration";
import styles from "./login.module.css";

/** Inicio de sesión: el formulario sobre petróleo, a la derecha, y si hay ancho la ilustración a la izquierda. El panel petróleo es igual en claro y en
 *  oscuro, así que fija el tema oscuro y sus colores en `login.module.css`; los campos y avisos los toman de ahí. */
export default function LoginShell({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
    const headline = t("Tu agenda, en control."), last = headline.lastIndexOf(" ") + 1;
    const features = [
        { icon: CalendarCheck, text: t("Organiza tus citas") }, { icon: UsersRound, text: t("Gestiona tus clientes") }, { icon: ChartNoAxesColumnIncreasing, text: t("Haz crecer tu negocio") }
    ];
    return <main className={`auth-shell ${styles.page}`}>
        <div className={styles.card}>
            <div data-theme="dark" className={styles.panel}>
                <svg aria-hidden="true" viewBox="0 0 275 62" preserveAspectRatio="none" className="absolute top-0 left-0 h-[7.5%] w-[44%] -scale-x-100"><path d="M0 0C75 12 115 62 205 62C235 62 258 58 275 53V0Z" fill="#157570" /></svg>
                <svg aria-hidden="true" viewBox="0 0 630 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[7.2%] w-full -scale-x-100"><path d="M0 0C90 0 130 34 240 60H0Z" fill="#11676A" /><path d="M232 60C340 50 430 5 530 5C575 5 605 11 630 18V60Z" fill="#157570" /></svg>
                <div className={styles.content}>
                    <Link href="/" className={styles.brand}><Brand /></Link>
                    <h1 className={styles.title}>{title}</h1>
                    <p className={styles.intro}>{intro}</p>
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
