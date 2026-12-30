import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import LanguageSwitch from "@/app/components/i18n/LanguageSwitch";
import Brand from "@/app/components/ui/Brand";
import BigTitle from "@/app/components/landing/BigTitle";
import CoverBuilder from "@/app/components/landing/CoverBuilder";
import DayScene from "@/app/components/landing/DayScene";
import LiveDemo from "@/app/components/landing/LiveDemo";
import { step } from "@/app/components/landing/motion";
import { BookedSample, CalendarSample, ChatSample, ClientsSample, ExploreSample, HoursSample, SeatsSample } from "@/app/components/landing/Samples";
import sceneStyles from "@/app/components/landing/DayScene.module.css";
import styles from "@/app/components/landing/landing.module.css";
import { panelSecondary } from "@/app/components/dashboard/panel-styles";
import { msg, t } from "@/app/lib/i18n";
import { loadLocale } from "@/app/lib/i18n/server";
import { authNavigation } from "@/app/lib/auth-navigation";

export async function generateMetadata(): Promise<Metadata> {
    await loadLocale();
    return {
        title: t("Reserva tu cita y organiza tu negocio"),
        description: t("Elige un horario disponible y confirma tu cita. Si tienes un negocio, organiza servicios, horarios y sesiones grupales con Virtual Buddy."),
        alternates: { canonical: "/" }
    };
}

const businessNavigation = authNavigation(undefined, "business");
const businessRegister = `/register?${businessNavigation.query}`;
const businessLogin = `/login?${businessNavigation.query}`;
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700";

const mainButton = `${styles.button} inline-flex min-h-12 items-center rounded-control bg-brand-deep px-6 text-lg font-semibold text-on-brand hover:bg-brand-950 max-[360px]:px-4 max-[360px]:text-base ${focus}`;

const bookingSteps: [AppIconName, string, string][] = [
    ["explore", msg("Encuentra tu servicio"), msg("Busca un negocio por nombre, provincia o cantón.")],
    ["calendar", msg("Elige día y hora"), msg("Ves solo los horarios que siguen libres.")],
    ["success", msg("Confirma"), msg("Tu cita queda confirmada al instante y la ves en Mis citas.")]
];
const facts: [AppIconName, string][] = [
    ["hours", msg("Los horarios se muestran en hora de Costa Rica.")],
    ["calendar", msg("Puedes cancelar desde Mis citas hasta la hora de inicio.")],
    ["profile", msg("El negocio que te atiende ve tu contacto y tus notas: no escribas datos sensibles.")]
];

function Feature({ title, text, span, order = 0, children }: { title: string; text: string; span: string; order?: number; children: ReactNode }) {
    return <div style={step(order * 3)} className={`${styles.reveal} min-w-0 max-sm:[--i:0]! ${span}`}><article className={`${styles.card} flex h-full min-w-0 flex-col justify-between gap-6 rounded-2xl bg-surface p-5 sm:p-7`}>
        <div><h3 className="text-xl font-bold text-brand-deep">{title}</h3><p className="mt-2 text-base leading-relaxed text-neutral-700">{text}</p></div>
        {children}
    </article></div>;
}

export default async function Home() {
    await loadLocale();
    return <div className="relative min-h-screen bg-canvas text-neutral-900">
        <a href="#home-content" className={`sr-only fixed left-3 top-3 z-50 rounded-lg bg-surface p-3 font-semibold focus:not-sr-only ${focus}`}>{t("Saltar al contenido")}</a>
        <header data-theme="light" className="absolute inset-x-0 top-0 z-20 text-brand-deep">
            <div className={`${styles.edge} flex items-center justify-between gap-2 py-4`}>
                <Link href="/" aria-label={t("Virtual Buddy, inicio")} className={`inline-flex min-h-11 items-center gap-2.5 rounded text-xl font-bold tracking-tight whitespace-nowrap max-[380px]:text-base ${focus}`}><Brand /></Link>
                <nav aria-label={t("Navegación de inicio")} className="flex items-center gap-2 text-sm whitespace-nowrap max-sm:gap-0">
                    <Link href="#como-funciona" className={`inline-flex min-h-11 items-center rounded-lg px-3 font-semibold hover:bg-surface/50 max-sm:hidden ${focus}`}>{t("Cómo funciona")}</Link>
                    <Link href="/help" className={`inline-flex min-h-11 items-center rounded-lg px-3 font-semibold hover:bg-surface/50 max-sm:hidden ${focus}`}>{t("Ayuda")}</Link>
                    <LanguageSwitch compact />
                    <Link href="/login" className={panelSecondary}>{t("Iniciar sesión")}</Link>
                </nav>
            </div>
        </header>
        <main id="home-content" tabIndex={-1} className="outline-none">
            {/* Sin JavaScript la escena no avanza: que ocupe solo una pantalla. */}
            <noscript><style>{"[data-stage]{height:100svh!important}"}</style></noscript>
            <DayScene>
                {/* Sin animación de entrada: el título se lee aunque el movimiento no arranque. */}
                <div className={sceneStyles.copy}>
                    <h1 id="home-title" className="font-bold leading-[.93] tracking-[-.05em] text-brand-deep">{t("Recibe citas mientras duermes")}</h1>
                    <p className={sceneStyles.lead}>{t("Comparte tu enlace y tus clientes reservan a cualquier hora.")}</p>
                    <div className={sceneStyles.actions}>
                        <Link href={businessRegister} className={mainButton}>{t("Crear mi negocio")}</Link>
                        <Link href="/explore" className={`inline-flex min-h-11 items-center rounded font-semibold text-brand-deep underline underline-offset-4 hover:decoration-2 ${focus}`}>{t("Reservar una cita")}</Link>
                    </div>
                </div>
            </DayScene>
            <LiveDemo><Link href={businessRegister} className={mainButton}>{t("Crear mi negocio")}</Link></LiveDemo>
            <section aria-labelledby="story-title" className={`${styles.edge} py-14 sm:py-24`}>
                <BigTitle id="story-title">{t("Menos mensajes. Más citas.")}</BigTitle>
                <div className="mt-10 grid gap-12 md:grid-cols-2">
                    {([[t("Por mensajes"), t("Casi seis horas y la cita sigue sin confirmar."), <ChatSample key="chat" />], [t("Con Virtual Buddy"), t("Elige, confirma y listo. Tú sigues atendiendo."), <BookedSample key="booked" />]] as const).map(([title, text, sample]) =>
                        <div key={title} className="min-w-0"><div className="mx-auto mb-5 max-w-80 px-2"><h3 className="text-2xl font-bold text-brand-deep">{title}</h3><p className="mt-1 text-neutral-700 md:min-h-12">{text}</p></div>{sample}</div>)}
                </div>
            </section>
            <section id="como-funciona" aria-labelledby="business-title" className="scroll-mt-4 bg-(--app-band)">
                <div className={`${styles.edge} py-14 sm:py-24`}>
                    <BigTitle id="business-title">{t("Todo tu negocio, en una agenda")}</BigTitle>
                    <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
                        <Feature title={t("Clientes nuevos te encuentran")} text={t("Tu negocio aparece en Explorar, con su lugar y sus servicios.")} span="sm:col-span-2 lg:col-span-4"><ExploreSample /></Feature>
                        <Feature order={1} title={t("Tú decides cuándo atiendes")} text={t("Marca tus días y horas en un calendario.")} span="lg:col-span-2"><HoursSample /></Feature>
                        <Feature title={t("Llena tus clases sin contar cupos")} text={t("Pones el límite y la app lleva la cuenta.")} span="lg:col-span-2"><SeatsSample /></Feature>
                        <Feature order={1} title={t("Tu cita, en su calendario")} text={t("Tu cliente puede guardarla en Google o Apple.")} span="lg:col-span-2"><CalendarSample /></Feature>
                        <Feature order={2} title={t("Conoce a tus clientes")} text={t("Mira quién reserva y cómo va tu negocio.")} span="lg:col-span-2"><ClientsSample /></Feature>
                    </div>
                    <p className="mt-4 text-sm text-neutral-700">{t("Los negocios y clientes que se muestran en esta página son de ejemplo.")}</p>
                </div>
            </section>
            <section aria-labelledby="style-title"><CoverBuilder><Link href={businessRegister} className={mainButton}>{t("Crear mi negocio")}</Link></CoverBuilder></section>
            <section id="para-reservar" aria-labelledby="booking-title" className={`${styles.edge} scroll-mt-4 py-14 sm:py-20`}>
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h2 id="booking-title" className="text-3xl font-bold tracking-tight text-brand-deep">{t("¿Quieres reservar una cita?")}</h2>
                    <Link href="/explore" className={`${panelSecondary} min-h-12 px-6 text-base`}>{t("Explorar negocios")}</Link>
                </div>
                <ol className={`${styles.steps} relative mt-8 grid gap-8 md:grid-cols-3`}>
                    <span aria-hidden="true" className={`${styles.line} absolute left-8 right-[33%] top-8 border-t-2 border-dashed border-brand-300 max-md:hidden`} />
                    <span aria-hidden="true" className={`${styles.lineDown} absolute bottom-12 left-8 top-8 border-l-2 border-dashed border-brand-300 md:hidden`} />
                    {bookingSteps.map(([icon, title, text], index) => <li key={title} className="relative flex min-w-0 items-start gap-4 md:flex-col">
                        <span style={step(index)} className={`${styles.arrive} flex size-16 shrink-0 items-center justify-center rounded-full border-4 border-canvas bg-brand text-on-brand`}><AppIcon name={icon} className="size-7" /></span>
                        <div className="min-w-0"><h3 className="text-lg font-bold">{index + 1}. {t(title)}</h3><p className="mt-1 leading-relaxed text-neutral-700 md:max-w-72">{t(text)}</p></div>
                    </li>)}
                </ol>
                <ul className="mt-10 grid gap-x-8 gap-y-3 border-t border-line pt-6 md:grid-cols-3">
                    {facts.map(([icon, text]) => <li key={text} className="flex items-start gap-3 text-sm leading-relaxed text-neutral-700"><AppIcon name={icon} className="mt-0.5 size-5 shrink-0 text-brand-700" />{t(text)}</li>)}
                </ul>
                <p className="mt-3 text-sm text-neutral-700">{t("¿Tienes otra duda?")} <Link href="/help" className={`inline-flex min-h-11 items-center rounded font-semibold text-brand-700 underline ${focus}`}>{t("Visita el centro de ayuda")}</Link></p>
            </section>
            <section aria-labelledby="start-title" data-theme="light" className="relative isolate overflow-clip">
                <div aria-hidden="true" className={`${styles.room} absolute inset-0 -z-10`} />
                <div aria-hidden="true" className={`${styles.dusk} ${styles.sunset} absolute inset-0 -z-10`} />
                <div className={`${styles.edge} py-20 sm:py-36`}>
                    <BigTitle id="start-title">{t("Que tu próxima cita llegue sola")}</BigTitle>
                    <p className="mt-4 max-w-lg text-lg font-medium text-brand-deep">{t("Crea tu cuenta, solicita la activación y comparte tu enlace.")}</p>
                    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
                        <Link href={businessRegister} className={mainButton}>{t("Crear mi negocio")}</Link>
                        <Link href={businessLogin} className={`inline-flex min-h-11 items-center rounded font-semibold text-brand-deep underline underline-offset-4 hover:decoration-2 ${focus}`}>{t("Ya tengo cuenta")}</Link>
                    </div>
                </div>
            </section>
        </main>
        <footer className="border-t border-brand-100 bg-surface py-6"><div className={`${styles.edge} flex flex-wrap items-center justify-between gap-3 text-sm text-neutral-600`}><span className="font-semibold text-brand-700">Virtual Buddy</span><nav aria-label={t("Enlaces del pie")} className="flex flex-wrap gap-4"><Link href="/explore" className={`inline-flex min-h-11 items-center rounded underline ${focus}`}>{t("Explorar")}</Link><Link href="/help" className={`inline-flex min-h-11 items-center rounded underline ${focus}`}>{t("Ayuda y contacto")}</Link><Link href="/privacy" className={`inline-flex min-h-11 items-center rounded underline ${focus}`}>{t("Privacidad")}</Link><Link href="/terms" className={`inline-flex min-h-11 items-center rounded underline ${focus}`}>{t("Condiciones")}</Link></nav></div></footer>
    </div>;
}
