"use client";

import { ChevronDown } from "lucide-react";
import { useRef, useState } from "react";
import Link from "next/link";
import Input from "@/app/components/ui/Input";
import PanelSection from "@/app/components/dashboard/PanelSection";
import { panelPrimary, panelSecondary } from "@/app/components/dashboard/panel-styles";
import { filterHelp, helpSupport } from "@/app/lib/help";

const groups = [
    { topic: "booking", icon: "calendar", tone: "petrol", title: "Reservar y mis citas", text: "Para quienes piden una cita." },
    { topic: "business", icon: "reservations", tone: "sand", title: "Mi cuenta y mi negocio", text: "Para quienes atienden citas." }
] as const;

export default function HelpCenter() {
    const [query, setQuery] = useState("");
    const search = useRef<HTMLDivElement>(null);
    const found = groups.map(group => ({ ...group, articles: filterHelp(query, group.topic) })).filter(group => group.articles.length);
    const count = found.reduce((total, group) => total + group.articles.length, 0);
    function clear() {
        setQuery("");
        search.current?.querySelector("input")?.focus();
    }
    return <section lang="es" aria-labelledby="help-title" className="mx-auto max-w-[90rem]">
        <header className="mb-5">
            <h1 id="help-title" className="text-2xl font-bold text-neutral-900">Ayuda</h1>
            <p className="mt-1 text-sm text-muted">Toca una pregunta para ver la respuesta.</p>
        </header>
        <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 space-y-4">
                <div ref={search}>
                    <Input id="help-search" type="search" aria-label="Buscar en la ayuda" value={query} maxLength={200}
                        onChange={event => setQuery(event.target.value)} placeholder="Buscar: cancelar, cupos, horarios…" className="min-h-12 text-base" />
                    <p role="status" aria-atomic="true" className={query.trim() ? "mt-2 text-sm font-semibold text-neutral-700" : "sr-only"}>
                        {query.trim() && count > 0 && `${count} ${count === 1 ? "respuesta" : "respuestas"}`}
                        {!count && "No encontramos esa respuesta."}
                    </p>
                </div>
                {!count && <div className="rounded-card border border-line bg-white p-5">
                    <p className="text-sm text-neutral-700">Prueba con otra palabra o escríbenos por WhatsApp.</p>
                    <button type="button" className={`${panelSecondary} mt-3`} onClick={clear}>Ver todas las preguntas</button>
                </div>}
                {found.map(group => <PanelSection key={group.topic} id={`help-${group.topic}-title`} icon={group.icon} tone={group.tone} title={group.title} text={group.text}>
                    <div className="-my-4 divide-y divide-line sm:-my-5">
                        {group.articles.map(article => <details key={article.id} id={`help-${article.id}`} className="group min-w-0">
                            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-md py-3 text-base font-semibold text-ink hover:text-brand focus-visible:outline-2 focus-visible:outline-brand-700 [&::-webkit-details-marker]:hidden">
                                <span className="min-w-0 break-words">{article.question}</span>
                                <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-brand transition-transform group-open:rotate-180 motion-reduce:transition-none" />
                            </summary>
                            <div className="pb-5">
                                <p className="max-w-prose text-base leading-relaxed break-words text-neutral-700">{article.answer}</p>
                                <Link href={article.href} className={`${panelSecondary} mt-3 max-w-full text-center`}>{article.action}</Link>
                            </div>
                        </details>)}
                    </div>
                </PanelSection>)}
            </div>
            <PanelSection id="help-contact-title" icon="message" tone="green" title="¿Sigues con dudas?" text="Escríbenos por WhatsApp.">
                <p className="text-lg font-semibold text-ink tabular-nums">{helpSupport.phone}</p>
                <a href={helpSupport.whatsappUrl} target="_blank" rel="noopener noreferrer" className={`${panelPrimary} mt-3 w-full text-center`}>
                    Escribir por WhatsApp <span className="sr-only">(abre otra pestaña)</span>
                </a>
                <p className="mt-3 text-sm text-neutral-600">No compartas contraseñas ni datos de pago.</p>
            </PanelSection>
        </div>
    </section>;
}
