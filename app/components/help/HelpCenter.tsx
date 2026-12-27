"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Input from "@/app/components/ui/Input";
import AppIcon from "@/app/components/ui/AppIcon";
import { panelPrimary, panelSecondary } from "@/app/components/dashboard/panel-styles";
import { filterHelp, helpSupport, type HelpTopic } from "@/app/lib/help";

export default function HelpCenter() {
    const [query, setQuery] = useState("");
    const [topic, setTopic] = useState<HelpTopic>("all");
    const search = useRef<HTMLDivElement>(null);
    const articles = filterHelp(query, topic);
    function clear() {
        setQuery(""); setTopic("all");
        search.current?.querySelector("input")?.focus();
    }
    return <section aria-labelledby="help-title" className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-line bg-white shadow-card">
        <header className="border-b border-line bg-white p-4 sm:p-6">
            <span className="mb-3 inline-flex rounded-xl bg-brand-50 p-3 text-brand-700"><AppIcon name="help" /></span>
            <h1 id="help-title" className="text-2xl font-bold text-neutral-900">Centro de ayuda</h1>
            <p className="mt-2 text-sm text-neutral-600">Encuentra cómo reservar, consultar tus citas y gestionar tu negocio.</p>
        </header>
        <div className="space-y-4 p-3 sm:p-6">
            <section aria-labelledby="help-contact-title" className="rounded-xl border border-brand-200 bg-white p-4 sm:p-5">
                <h2 id="help-contact-title" className="text-lg font-bold text-neutral-900">Contacta con Virtual Buddy</h2>
                <p className="mt-1 text-sm text-neutral-600">Para consultas sobre el uso de la aplicación, escríbenos por WhatsApp.</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                    <a href={helpSupport.whatsappUrl} target="_blank" rel="noopener noreferrer" className={`${panelPrimary} max-w-full text-center`}>
                        Escribir por WhatsApp <span className="sr-only">(abre otra pestaña)</span>
                    </a>
                    <span className="text-sm font-semibold text-neutral-700">{helpSupport.phone}</span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-neutral-600">Se abrirá WhatsApp y tú decides qué enviar. No compartas contraseñas, datos de pago ni notas sensibles de tus citas.</p>
                <p className="mt-2 text-xs leading-relaxed text-neutral-600">Puedes cancelar una cita desde Mis citas hasta su hora de inicio. Para otros cambios, consulta con el negocio.</p>
            </section>
            <div ref={search} className="rounded-xl border border-line bg-white p-4">
                <Input id="help-search" type="search" label="Buscar en la ayuda" value={query} maxLength={200}
                    onChange={event => setQuery(event.target.value)} placeholder="Por ejemplo: correo, cupos o bloqueos"
                    aria-describedby="help-search-hint" className="w-full min-w-0" />
                <p id="help-search-hint" className="mt-2 text-xs text-neutral-600">Escribe una duda general. No incluyas contraseñas ni datos de tus citas.</p>
                <div role="group" aria-label="Temas de ayuda" className="mt-4 flex flex-wrap gap-2">
                    {([["all", "Todos los temas"], ["booking", "Reservar una cita"], ["business", "Mi cuenta y mi negocio"]] as const).map(([value, label]) =>
                        <button key={value} type="button" className={`${panelSecondary} aria-pressed:bg-brand-700 aria-pressed:text-white`}
                            aria-pressed={topic === value} onClick={() => setTopic(value)}>{label}</button>)}
                </div>
            </div>
            <p role="status" aria-live="polite" aria-atomic="true" className="px-1 text-sm font-semibold text-neutral-700">
                {articles.length} {articles.length === 1 ? "respuesta encontrada" : "respuestas encontradas"}
            </p>
            {!articles.length && <div className="rounded-xl border border-dashed border-brand-200 bg-white p-5">
                <h2 className="font-bold text-neutral-900">No encontramos esa respuesta</h2>
                <p className="mt-1 text-sm text-neutral-600">Prueba con otra palabra o consulta todos los temas.</p>
                <button type="button" className={`${panelSecondary} mt-3`} onClick={clear}>Limpiar búsqueda y filtros</button>
            </div>}
            <div className="space-y-3">
                {articles.map(article => <details key={article.id} id={`help-${article.id}`} className="min-w-0 rounded-xl border border-line bg-white p-4">
                    <summary className="min-h-11 cursor-pointer content-center break-words rounded-md font-semibold text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">{article.question}</summary>
                    <p className="mt-2 break-words text-sm leading-relaxed text-neutral-600">{article.answer}</p>
                    <Link href={article.href} className={`${panelSecondary} mt-4 max-w-full text-center`}>{article.action}</Link>
                </details>)}
            </div>
        </div>
    </section>;
}
