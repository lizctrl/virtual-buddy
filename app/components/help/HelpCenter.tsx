"use client";

import { ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { panelFilter, panelSecondary } from "@/app/components/dashboard/panel-styles";
import { useAppAccount } from "@/app/components/layout/AppLayout";
import PageLayout from "@/app/components/layout/PageLayout";
import AppIcon, { type AppIconName } from "@/app/components/ui/AppIcon";
import { findHelp, forAudience, helpArticles, helpCategories, helpSupport, helpTerms, searchHelp, type HelpAudience, type HelpCategory } from "@/app/lib/help";
import { useUrlPlace } from "@/app/lib/url-place";
import HelpIllustration from "./HelpIllustration";
import { t } from "@/app/lib/i18n";
import HelpQuestions from "./HelpQuestions";

/** El color va solo en el icono; la tarjeta siempre es blanca. */
const tones = { petrol: "bg-brand-soft text-brand-strong", blue: "bg-group-100 text-group-900", sand: "bg-warning-100 text-warning-800", green: "bg-success-100 text-success-700" };
const looks: Record<HelpCategory, { icon: AppIconName; tone: keyof typeof tones; place: string }> = {
    bookings: { icon: "calendar", tone: "petrol", place: "reservas" }, availability: { icon: "hours", tone: "green", place: "disponibilidad" },
    services: { icon: "services", tone: "sand", place: "servicios" }, clients: { icon: "clients", tone: "blue", place: "clientes" },
    business: { icon: "business", tone: "petrol", place: "negocio" }, account: { icon: "profile", tone: "blue", place: "cuenta" },
    notifications: { icon: "notifications", tone: "green", place: "notificaciones" }, plan: { icon: "subscription", tone: "sand", place: "plan" }
};
const topicPlaces = { "": "", all: "todas", ...Object.fromEntries(Object.entries(looks).map(([id, look]) => [id, look.place])) } as Record<"" | "all" | HelpCategory, string>;
const audiences = { get all() { return t("Todos los temas"); }, get client() { return t("Como cliente"); }, get business() { return t("Como negocio"); } };

const guides: { id: string; icon: AppIconName; title: string; text: string }[] = [
    { id: "reservar", icon: "calendar", get title() { return t("Tu primera reserva"); }, get text() { return t("Tres pasos para pedir una cita"); } },
    { id: "abrir-negocio", icon: "business", get title() { return t("Abrir tu negocio"); }, get text() { return t("De la solicitud a compartirlo"); } }
];
const documents: { href: string; icon: AppIconName; title: string; text: string }[] = [
    { href: "/privacy", icon: "lock", get title() { return t("Privacidad"); }, get text() { return t("Cómo cuidamos tus datos"); } },
    { href: "/terms", icon: "note", get title() { return t("Condiciones de uso"); }, get text() { return t("Las reglas de Virtual Buddy"); } }
];
const resource = "-mx-2 flex min-h-14 w-[calc(100%+1rem)] items-center gap-3 rounded-control px-2 py-2 text-left transition-colors duration-150 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-brand";
function Resource({ icon, title, text }: { icon: AppIconName; title: string; text: string }) {
    return <><span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-control bg-brand-soft text-brand-strong"><AppIcon name={icon} className="size-[1.125rem]" /></span>
        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink">{title}</span><span className="block text-[0.8125rem] text-muted">{text}</span></span>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted" /></>;
}

const never = () => () => {};
const shortcut = () => /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K";
const heading = "rounded-sm text-xl leading-tight font-semibold text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand";

export default function HelpCenter() {
    const name = useAppAccount().user?.name.trim();
    const [query, setQuery] = useState("");
    const [topic, setTopic] = useUrlPlace<"" | "all" | HelpCategory>("tema", topicPlaces, "");
    const [audience, setAudience] = useUrlPlace<"all" | HelpAudience>("para", { all: "todos", client: "cliente", business: "negocio" }, "all");
    const input = useRef<HTMLInputElement>(null);
    const keys = useSyncExternalStore(never, shortcut, () => null);

    useEffect(() => {
        const focusSearch = (event: KeyboardEvent) => {
            if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== "k" || document.querySelector("dialog[open]")) return;
            event.preventDefault();
            input.current?.focus(); input.current?.select();
        };
        document.addEventListener("keydown", focusSearch);
        return () => document.removeEventListener("keydown", focusSearch);
    }, []);

    /** Lo que recibe el foco cuando ya está pintado: una pregunta abierta o el título de la lista. */
    const next = useRef<string | null>(null);
    useEffect(() => {
        const target = next.current && document.getElementById(next.current);
        if (!target) return;
        next.current = null;
        if (target instanceof HTMLDetailsElement) target.open = true;
        const focus = target.querySelector("summary") ?? target;
        focus.focus({ preventScroll: true });
        focus.scrollIntoView?.({ block: "center" });
    });

    const terms = helpTerms(query), searching = terms.length > 0;
    const available = forAudience(audience);
    const categories = (Object.keys(helpCategories) as HelpCategory[]).filter(id => available.some(article => article.category === id));
    // Un tema que no existe para «Como cliente» no deja la lista vacía.
    const chosen = topic && topic !== "all" && !categories.includes(topic) ? "" : topic;
    const results = searchHelp(query);
    const found = results.length === 1 ? t("1 resultado") : t("{count} resultados", { count: results.length });
    const listed = chosen === "all" ? available : chosen ? available.filter(article => article.category === chosen)
        : audience === "all" ? available.filter(article => article.frequent) : available;
    const title = chosen === "all" ? t("Todas las preguntas") : chosen ? helpCategories[chosen].title : t("Preguntas frecuentes");

    function show(id: typeof topic) {
        next.current = "help-questions-title";
        setTopic(id);
    }
    function openArticle(id: string) {
        const article = findHelp(id)!;
        next.current = `help-${id}`;
        setQuery("");
        if (audience !== "all" && !article.audience.includes(audience)) setAudience("all");
        setTopic(article.category);
    }
    function clear() {
        setQuery("");
        input.current?.focus();
    }

    return <PageLayout>
        <header className="relative overflow-hidden rounded-2xl bg-hero p-5 text-white sm:p-7">
            <div className="relative z-10 min-w-0 xl:max-w-[62%]">
                <h1 id="help-title" tabIndex={-1} className="rounded-sm text-2xl leading-tight font-semibold outline-none [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white lg:text-[1.875rem]">{name ? t("¿Cómo podemos ayudarte, {name}?", { name }) : t("¿Cómo podemos ayudarte?")}</h1>
                <p className="mt-1.5 text-sm text-white/90 sm:text-[0.9375rem]">{t("Encuentra respuestas, guías y soporte para utilizar Virtual Buddy.")}</p>
                <div role="search" className="relative mt-4">
                    <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
                    <input ref={input} id="help-search" type="search" aria-label={t("Buscar en la ayuda")} aria-keyshortcuts="Meta+K Control+K" autoComplete="off" value={query} maxLength={200} placeholder={t("Busca una pregunta o tema…")}
                        onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === "Escape" && query) { event.preventDefault(); setQuery(""); } }}
                        className="h-12 w-full min-w-0 rounded-xl bg-surface pr-12 pl-12 lg:pr-20 text-base text-ink outline-none placeholder:text-muted focus-visible:ring-3 focus-visible:ring-[#91D9CF] [&::-webkit-search-cancel-button]:hidden" />
                    {query ? <button type="button" aria-label={t("Limpiar la búsqueda")} onClick={clear} className="absolute top-0.5 right-0.5 grid size-11 place-items-center rounded-xl text-muted hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand"><AppIcon name="close" className="size-[1.125rem]" /></button>
                        : keys && <kbd aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-md border border-line px-2 py-0.5 font-sans text-xs text-muted max-lg:hidden pointer-coarse:hidden">{keys}</kbd>}
                </div>
            </div>
            <HelpIllustration className="pointer-events-none absolute top-1/2 right-8 h-[76%] -translate-y-1/2 max-xl:hidden" />
        </header>

        <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_19.5rem]">
            <div className="@container min-w-0 space-y-6">
                <p role="status" className="sr-only">{searching ? results.length ? found : t("No encontramos una respuesta para tu búsqueda.") : ""}</p>
                {searching ? <section aria-labelledby="help-results-title">
                    {results.length ? <>
                        <h2 id="help-results-title" className={`${heading} mb-3`}>{found}</h2>
                        <HelpQuestions articles={results} terms={terms} showCategory onOpen={openArticle} />
                    </> : <div className="rounded-card border border-line bg-surface p-6 text-center shadow-card">
                        <h2 id="help-results-title" className="text-base font-semibold text-ink">{t("No encontramos una respuesta para tu búsqueda")}</h2>
                        <p className="mt-1 text-sm text-muted">{t("Prueba con otras palabras o contacta con nosotros.")}</p>
                        <div className="mt-4 flex flex-wrap justify-center gap-2"><button type="button" className={panelSecondary} onClick={clear}>{t("Limpiar búsqueda")}</button>
                            <a href={helpSupport.whatsappUrl} target="_blank" rel="noopener noreferrer" className={panelSecondary}><AppIcon name="message" className="size-4 shrink-0" />{t("Escribir por WhatsApp")}<span className="sr-only"> {t("(abre otra pestaña)")}</span></a></div>
                    </div>}
                </section> : <>
                    <section aria-labelledby="help-topics-title">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                            <h2 id="help-topics-title" className={heading}>{t("Explora por tema")}</h2>
                            <div role="group" aria-label={t("Para quién es la ayuda")} className="flex max-w-full gap-1 max-sm:w-full">{(Object.keys(audiences) as (keyof typeof audiences)[]).map(id => <button key={id} type="button" aria-pressed={audience === id}
                                onClick={() => setAudience(id)} className={`${panelFilter} px-2.5! max-sm:flex-1 max-sm:justify-center max-sm:px-1! max-sm:text-center max-sm:text-[0.8125rem]`}>{audiences[id]}</button>)}</div>
                        </div>
                        <ul className="grid grid-cols-2 gap-3 @3xl:grid-cols-3">{categories.map(id => <li key={id} className="min-w-0">
                            <button type="button" aria-pressed={chosen === id} onClick={() => show(id)}
                                className="group/topic flex h-full w-full min-w-0 items-start gap-3 rounded-card border border-line bg-surface p-3 text-left shadow-card transition-colors duration-150 hover:border-brand-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-pressed:border-brand @max-md:flex-col @max-md:gap-2 @md:p-4">
                                <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-control @md:size-11 ${tones[looks[id].tone]}`}><AppIcon name={looks[id].icon} /></span>
                                <span className="min-w-0 flex-1"><span className="block text-[0.9375rem] leading-snug font-semibold text-ink">{helpCategories[id].title}</span>
                                    <span className="mt-0.5 block text-[0.8125rem] leading-snug text-muted @max-md:hidden">{helpCategories[id].text}</span></span>
                                <ChevronRight aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted transition-colors group-hover/topic:text-brand @max-md:hidden" />
                            </button></li>)}</ul>
                    </section>
                    <section aria-labelledby="help-questions-title">
                        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-4 lg:pointer-fine:min-h-8">
                            <h2 id="help-questions-title" tabIndex={-1} className={heading}>{title}</h2>
                            {chosen ? <button type="button" onClick={() => show("")} className="min-h-11 rounded text-sm font-semibold text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-brand lg:pointer-fine:min-h-8">{t("Volver a las frecuentes")}</button>
                                : listed.length < helpArticles.length && <button type="button" onClick={() => { setAudience("all"); show("all"); }} className="inline-flex min-h-11 items-center gap-1 rounded text-sm font-semibold text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-brand lg:pointer-fine:min-h-8">{t("Ver todas las preguntas")}<AppIcon name="forward" className="size-4" /></button>}
                        </div>
                        <HelpQuestions key={`${chosen}:${audience}`} articles={listed} showCategory={chosen === "all"} onOpen={openArticle} />
                    </section>
                </>}
            </div>

            <div className="grid min-w-0 items-start gap-4 md:max-xl:grid-cols-2">
                <section aria-labelledby="help-contact-title" className="rounded-card border border-line bg-surface p-4 shadow-card">
                    <h2 id="help-contact-title" className="text-base font-semibold text-ink">{t("¿Necesitas más ayuda?")}</h2>
                    <p className="text-sm text-muted">{t("Estamos aquí para ayudarte.")}</p>
                    <a href={helpSupport.whatsappUrl} target="_blank" rel="noopener noreferrer"
                        className="mt-4 flex min-h-16 items-center gap-3 rounded-card border border-success-200 bg-success-50 p-3 transition-colors duration-150 hover:border-success-300 hover:bg-success-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-control bg-success-500 text-on-brand"><AppIcon name="message" /></span>
                        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink">{t("Escríbenos por WhatsApp")}</span><span className="block text-[0.8125rem] text-neutral-700">{t("Habla con nuestro equipo de soporte")}</span><span className="sr-only"> {t("(abre otra pestaña)")}</span></span>
                        <AppIcon name="open" className="size-4 shrink-0 text-success-700" /></a>
                    <p className="mt-3 text-[0.8125rem] text-muted"><span className="tabular-nums">{helpSupport.phone}</span>{t(". No compartas contraseñas ni datos de pago.")}</p>
                </section>
                <section aria-labelledby="help-resources-title" className="rounded-card border border-line bg-surface p-4 pb-2 shadow-card">
                    <h2 id="help-resources-title" className="mb-2 text-base font-semibold text-ink">{t("Recursos útiles")}</h2>
                    <ul>{guides.map(guide => <li key={guide.id}><button type="button" className={resource} onClick={() => openArticle(guide.id)}><Resource {...guide} /></button></li>)}
                        {documents.map(({ href, ...rest }) => <li key={href}><Link href={href} className={resource}><Resource {...rest} /></Link></li>)}</ul>
                </section>
            </div>
        </div>
    </PageLayout>;
}
