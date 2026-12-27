import type { Metadata } from "next";
import Link from "next/link";
import AppIcon from "@/app/components/ui/AppIcon";
import Brand from "@/app/components/ui/Brand";
import { panelPrimary, panelSecondary } from "@/app/components/dashboard/panel-styles";
import { authNavigation } from "@/app/lib/auth-navigation";

export const metadata: Metadata = {
    title: "Reserva tu cita y organiza tu negocio",
    description: "Elige un horario disponible y confirma tu cita. Si tienes un negocio, organiza servicios, horarios y sesiones grupales con Virtual Buddy.",
    alternates: { canonical: "/" }
};

const businessNavigation = authNavigation(undefined, "business");
const businessRegister = `/register?${businessNavigation.query}`;
const businessLogin = `/login?${businessNavigation.query}`;
const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700";

export default function Home() {
    return <div className="min-h-screen bg-[#F5F9F8] text-neutral-900">
        <a href="#home-content" className={`sr-only fixed left-3 top-3 z-50 rounded-lg bg-white p-3 font-semibold focus:not-sr-only ${focus}`}>Saltar al contenido</a>
        <header className="border-b border-brand-100 bg-white">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
                <Link href="/" aria-label="Virtual Buddy, inicio" className={`inline-flex min-h-11 items-center gap-2.5 rounded text-xl font-bold tracking-tight text-brand-deep ${focus}`}><Brand /></Link>
                <nav aria-label="Navegación de inicio" className="flex flex-wrap items-center gap-2 text-sm">
                    <Link href="#como-funciona" className={`inline-flex min-h-11 items-center rounded-lg px-3 font-semibold ${focus}`}>Cómo funciona</Link>
                    <Link href="/help" className={`inline-flex min-h-11 items-center rounded-lg px-3 font-semibold ${focus}`}>Ayuda</Link>
                    <Link href="/login" className={panelSecondary}>Iniciar sesión</Link>
                </nav>
            </div>
        </header>
        <main id="home-content" tabIndex={-1} className="outline-none">
            <section aria-labelledby="home-title" className="border-b border-brand-100 bg-gradient-to-br from-brand-50 via-white to-brand-50">
                <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-20 lg:grid-cols-[1.2fr_1fr]">
                    <div className="min-w-0">
                        <p className="text-sm font-bold text-brand-700">Citas y negocios · Costa Rica</p>
                        <h1 id="home-title" className="mt-4 max-w-2xl text-4xl font-bold leading-tight tracking-tight break-words sm:text-5xl">Tu próxima cita, sin ir y venir por mensajes.</h1>
                        <p className="mt-5 max-w-xl text-lg leading-relaxed text-neutral-600">Consulta los horarios disponibles, elige el que te funciona y confirma tu reserva. Si tienes un negocio, organiza tu agenda desde el mismo lugar.</p>
                        <div className="mt-7 flex flex-wrap gap-3">
                            <Link href="/explore" className={`${panelPrimary} px-5 py-3`}>Reservar una cita</Link>
                            <Link href={businessRegister} className={`${panelSecondary} px-5 py-3`}>Crear mi negocio</Link>
                        </div>
                        <p className="mt-4 text-sm text-neutral-600">Una misma cuenta puede reservar citas y gestionar negocios.</p>
                    </div>
                    <aside aria-label="Dos formas de usar Virtual Buddy" className="min-w-0 space-y-4 rounded-2xl border border-brand-100 bg-white p-4 shadow-sm sm:p-6">
                        <div className="flex items-start gap-3">
                            <span className="shrink-0 rounded-xl bg-brand-100 p-3 text-brand-700"><AppIcon name="calendar" /></span>
                            <div className="min-w-0"><h2 className="font-bold">Quiero reservar</h2><p className="mt-1 text-sm leading-relaxed text-neutral-600">Descubre emprendimientos y consulta servicios, horarios y cupos.</p><Link href="#para-reservar" className={`mt-2 inline-flex min-h-11 items-center rounded text-sm font-semibold text-brand-700 underline ${focus}`}>Ver cómo reservar</Link></div>
                        </div>
                        <div className="flex items-start gap-3 border-t border-brand-100 pt-4">
                            <span className="shrink-0 rounded-xl bg-brand-100 p-3 text-brand-800"><AppIcon name="panel" /></span>
                            <div className="min-w-0"><h2 className="font-bold">Tengo un negocio</h2><p className="mt-1 text-sm leading-relaxed text-neutral-600">Organiza tus servicios y publica los horarios en los que puedes atender.</p><Link href="#para-negocios" className={`mt-2 inline-flex min-h-11 items-center rounded text-sm font-semibold text-brand-700 underline ${focus}`}>Ver cómo gestionar</Link></div>
                        </div>
                    </aside>
                </div>
            </section>
            <section id="como-funciona" aria-labelledby="how-title" className="mx-auto max-w-6xl scroll-mt-4 space-y-6 px-4 py-12 sm:px-6">
                <div><p className="text-sm font-bold text-brand-700">Cómo funciona</p><h2 id="how-title" className="mt-2 text-3xl font-bold">Elige tu recorrido</h2></div>
                <div className="grid gap-6 lg:grid-cols-2">
                    <section id="para-reservar" aria-labelledby="booking-title" className="flex min-w-0 scroll-mt-4 flex-col rounded-2xl border border-brand-100 bg-white p-5 sm:p-7">
                        <h3 id="booking-title" className="text-xl font-bold">Reserva en tres pasos</h3>
                        <ol className="mt-5 list-decimal space-y-4 pl-5 text-sm leading-relaxed marker:font-bold marker:text-brand-700">
                            <li><strong>Encuentra tu servicio.</strong> Busca un emprendimiento y filtra por provincia o cantón.</li>
                            <li><strong>Elige fecha y horario.</strong> Consulta la disponibilidad y los cupos de las sesiones grupales.</li>
                            <li><strong>Revisa y confirma.</strong> Inicia sesión o crea tu cuenta conservando el servicio elegido. Después consulta el estado en Mis citas.</li>
                        </ol>
                        <p className="mt-5 rounded-xl bg-brand-50 p-3 text-sm leading-relaxed text-brand-950">La cita se confirma automáticamente si el horario o cupo sigue disponible. Elegirlo todavía no lo aparta.</p>
                        <div className="mt-auto pt-5"><Link href="/explore" className={panelPrimary}>Explorar emprendimientos</Link></div>
                    </section>
                    <section id="para-negocios" aria-labelledby="business-title" className="flex min-w-0 scroll-mt-4 flex-col rounded-2xl border border-brand-100 bg-white p-5 sm:p-7">
                        <h3 id="business-title" className="text-xl font-bold">Una agenda para tu negocio</h3>
                        <ol className="mt-5 list-decimal space-y-4 pl-5 text-sm leading-relaxed marker:font-bold marker:text-brand-700">
                            <li><strong>Crea tu negocio y servicios.</strong> Organízalos en catálogos para que tus clientes puedan encontrarlos.</li>
                            <li><strong>Configura tu disponibilidad.</strong> Define horarios habituales, fechas específicas y sesiones grupales.</li>
                            <li><strong>Gestiona tu agenda.</strong> Consulta reservas y participantes, bloquea períodos y gestiona cancelaciones.</li>
                        </ol>
                        <div className="mt-auto flex flex-wrap gap-3 pt-5"><Link href={businessRegister} className={panelPrimary}>Empezar con mi negocio</Link><Link href={businessLogin} className={panelSecondary}>Ya tengo cuenta</Link></div>
                    </section>
                </div>
            </section>
            <section aria-labelledby="booking-info-title" className="mx-auto grid max-w-6xl gap-6 px-4 pb-12 sm:px-6 lg:grid-cols-2">
                <div className="min-w-0 rounded-2xl border border-brand-100 bg-brand-50 p-5 sm:p-7">
                    <h2 id="booking-info-title" className="text-xl font-bold">Antes de confirmar</h2>
                    <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-relaxed text-neutral-700">
                        <li>Los horarios se muestran en hora de Costa Rica.</li>
                        <li>La confirmación de la cita es independiente del envío del correo. Comprueba su estado en Mis citas antes de reservar otra vez.</li>
                        <li>Puedes cancelar tu cita desde Mis citas hasta la hora de inicio. Para cambiar el horario, cancélala y reserva otro.</li>
                    </ul>
                </div>
                <div className="min-w-0 rounded-2xl border border-brand-100 bg-white p-5 sm:p-7">
                    <h2 className="text-xl font-bold">Comparte solo lo necesario</h2>
                    <p className="mt-4 text-sm leading-relaxed text-neutral-600">El negocio que atiende tu reserva puede consultar tus datos de contacto y las notas que agregues a esa cita. Evita incluir contraseñas, datos de pago o información sensible en las notas.</p>
                    <p className="mt-3 text-sm leading-relaxed text-neutral-600">En el centro de ayuda encontrarás respuestas y el contacto de Virtual Buddy para consultas sobre la aplicación.</p>
                    <Link href="/help" className={`${panelSecondary} mt-5`}>Visitar el centro de ayuda</Link>
                </div>
            </section>
        </main>
        <footer className="border-t border-brand-100 bg-white py-6"><div className="mx-auto flex max-w-6xl px-4 sm:px-6 flex-wrap items-center justify-between gap-3 text-sm text-neutral-600"><span className="font-semibold text-brand-700">Virtual Buddy</span><nav aria-label="Enlaces del pie" className="flex flex-wrap gap-4"><Link href="/explore" className={`inline-flex min-h-11 items-center rounded underline ${focus}`}>Explorar</Link><Link href="/help" className={`inline-flex min-h-11 items-center rounded underline ${focus}`}>Ayuda y contacto</Link><Link href="/privacy" className={`inline-flex min-h-11 items-center rounded underline ${focus}`}>Privacidad</Link><Link href="/terms" className={`inline-flex min-h-11 items-center rounded underline ${focus}`}>Condiciones</Link></nav></div></footer>
    </div>;
}
