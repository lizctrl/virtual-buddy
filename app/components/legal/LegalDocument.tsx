import { legalDraft, legalTexts, legalVersions, type LegalBlock, type LegalDocumentKey } from "@/app/lib/legal";

function Block({ block, title }: { block: LegalBlock; title: string }) {
    if (typeof block === "string") return <p>{block}</p>;
    if ("list" in block) return <ul className="list-disc space-y-1 pl-5">{block.list.map(item => <li key={item}>{item}</li>)}</ul>;
    return (
        <div role="region" aria-label={`Tabla: ${title}`} tabIndex={0} className="overflow-x-auto rounded-xl border border-line focus-visible:outline-2 focus-visible:outline-brand-700">
            <table className="w-full min-w-[30rem] text-left text-sm">
                <thead className="bg-brand-50"><tr>{block.head.map(cell => <th key={cell} scope="col" className="p-3 font-semibold">{cell}</th>)}</tr></thead>
                <tbody>{block.rows.map(row => <tr key={row[0]} className="border-t border-line align-top">{row.map((cell, index) => <td key={index} className="p-3">{cell}</td>)}</tr>)}</tbody>
            </table>
        </div>
    );
}

export default function LegalDocument({ document, nested = false }: { document: LegalDocumentKey; nested?: boolean }) {
    const text = legalTexts[document];
    // Within /legal each text sits under the page's own h1.
    const Title = nested ? "h2" : "h1", Section = nested ? "h3" : "h2";
    return (
        <article className="mx-auto max-w-3xl space-y-8 break-words rounded-2xl border border-line bg-white p-5 leading-7 text-neutral-700 sm:p-8">
            <header className="space-y-3">
                <Title className="text-2xl font-bold text-neutral-900 sm:text-3xl">{text.title}</Title>
                <p className="text-sm text-neutral-600">Versión: {legalVersions[document]}</p>
                {legalDraft && <p role="note" className="rounded-xl border border-warning-300 bg-warning-50 p-3 text-sm text-warning-950">
                    Este texto es un borrador en revisión legal. Los datos entre corchetes están pendientes.
                </p>}
                <p>{text.intro}</p>
            </header>
            {text.sections.map(section => (
                <section key={section.title} className="space-y-3">
                    <Section className="text-lg font-semibold text-neutral-900">{section.title}</Section>
                    {section.blocks.map((block, index) => <Block key={index} block={block} title={section.title} />)}
                </section>
            ))}
        </article>
    );
}
