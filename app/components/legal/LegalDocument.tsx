import { ChevronDown } from "lucide-react";
import { currentLocale, t } from "@/app/lib/i18n";
import { legalDraft, legalTexts, legalVersions, type LegalBlock, type LegalDocumentKey } from "@/app/lib/legal";

const focusRing = "focus-visible:outline-2 focus-visible:outline-brand-700";

/** Lo que obliga es el texto en español: no se traduce hasta que lo revise un abogado. */
export function SpanishOnlyNotice() {
    return currentLocale() === "es" ? null : <p role="note" lang="en" className="mb-4 max-w-[72rem] rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink">{t("Este texto solo está disponible en español por ahora.")}</p>;
}

/** Los textos se muestran tal cual están en `legal.ts`; aquí solo se decide cómo se ven. */
function Block({ block, title }: { block: LegalBlock; title: string }) {
    if (typeof block === "string") return <p>{block}</p>;
    if ("list" in block) return <ul className="list-disc space-y-2 pl-5 marker:text-brand">{block.list.map(item => <li key={item} className="pl-1">{item}</li>)}</ul>;
    return (
        <div role="region" aria-label={`Tabla: ${title}`} tabIndex={0} className={`overflow-x-auto rounded-xl border border-line ${focusRing}`}>
            <table className="w-full text-left text-sm leading-6 max-sm:block">
                <thead className="bg-brand-50 text-ink max-sm:sr-only"><tr>{block.head.map(cell => <th key={cell} scope="col" className="px-4 py-3 font-semibold">{cell}</th>)}</tr></thead>
                {/* En celular cada fila es un bloque con el nombre de su columna, sin deslizar a los lados. */}
                <tbody className="max-sm:block">{block.rows.map(row => <tr key={row[0]} className="border-t border-line align-top first:border-t-0 max-sm:block max-sm:space-y-1 max-sm:p-4 sm:first:border-t">
                    {row.map((cell, index) => <td key={index} className={`max-sm:block sm:px-4 sm:py-3 ${index ? "" : "font-semibold text-ink"}`}>
                        {index > 0 && <span aria-hidden="true" className="text-neutral-600 sm:hidden">{block.head[index]}{block.head[index].endsWith("?") ? " " : ": "}</span>}{cell}
                    </td>)}
                </tr>)}</tbody>
            </table>
        </div>
    );
}

function Index({ document, className = "" }: { document: LegalDocumentKey; className?: string }) {
    return <ol className={className}>{legalTexts[document].sections.map((section, index) => <li key={section.title}>
        <a href={`#${document}-${index + 1}`} className={`flex min-h-11 items-center rounded-lg px-3 py-1.5 text-sm leading-snug font-medium text-neutral-700 hover:bg-brand-50 hover:text-brand-strong lg:pointer-fine:min-h-9 ${focusRing}`}>{section.title}</a>
    </li>)}</ol>;
}

export default function LegalDocument({ document, nested = false }: { document: LegalDocumentKey; nested?: boolean }) {
    const text = legalTexts[document];
    // Within /legal each text sits under the page's own h1.
    const Title = nested ? "h2" : "h1", Section = nested ? "h3" : "h2";
    return (
        <article lang="es" className="grid max-w-[72rem] min-w-0 items-start gap-x-6 gap-y-4 break-words text-neutral-700 lg:grid-cols-[minmax(0,1fr)_17rem]">
            <header className="min-w-0 lg:col-span-2">
                <Title className="page-title">{text.title}</Title>
                <p className="mt-2 max-w-prose text-base leading-7">{text.intro}</p>
                <p className="mt-2 text-sm text-neutral-600">Versión: {legalVersions[document]}</p>
                {legalDraft && <p role="note" className="mt-4 rounded-xl border border-warning-300 bg-warning-50 px-4 py-3 text-sm text-warning-950">
                    Este texto es un borrador en revisión legal. Los datos entre corchetes están pendientes.
                </p>}
            </header>
            <nav aria-label={`Contenido: ${text.title}`} className="min-w-0 rounded-card border border-line bg-surface lg:sticky lg:top-4 lg:col-start-2 lg:row-start-2 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:p-3">
                <details className="group lg:hidden">
                    <summary className={`flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-card px-4 font-semibold text-ink [&::-webkit-details-marker]:hidden ${focusRing}`}>
                        Ir a una sección <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-brand transition-transform group-open:rotate-180 motion-reduce:transition-none" />
                    </summary>
                    <Index document={document} className="border-t border-line p-1" />
                </details>
                <div className="hidden lg:block">
                    <p className="px-3 pt-1 pb-2 text-sm font-semibold text-ink">En esta página</p>
                    <Index document={document} />
                </div>
            </nav>
            <div className="min-w-0 divide-y divide-line rounded-card border border-line bg-surface px-4 shadow-card sm:px-7 lg:col-start-1 lg:row-start-2">
                {text.sections.map((section, index) => (
                    <section key={section.title} id={`${document}-${index + 1}`} aria-labelledby={`${document}-${index + 1}-title`} className="scroll-mt-20 space-y-3 py-6 text-base leading-7 md:scroll-mt-4">
                        <Section id={`${document}-${index + 1}-title`} className="text-lg font-semibold text-ink">{section.title}</Section>
                        {section.blocks.map((block, position) => <Block key={position} block={block} title={section.title} />)}
                    </section>
                ))}
            </div>
        </article>
    );
}
