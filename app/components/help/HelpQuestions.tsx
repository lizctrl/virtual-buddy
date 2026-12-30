import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { panelSecondary } from "@/app/components/dashboard/panel-styles";
import { t } from "@/app/lib/i18n";
import { findHelp, helpCategories, highlightParts, type HelpArticle } from "@/app/lib/help";

function Marked({ text, terms }: { text: string; terms: string[] }) {
    if (!terms.length) return text;
    return highlightParts(text, terms).map((part, index) => part.hit ? <mark key={index} className="rounded-[3px] bg-brand-soft text-inherit">{part.text}</mark> : part.text);
}

/** Preguntas en una sola superficie. `details` nativo: se abre con teclado y sin JavaScript. */
export default function HelpQuestions({ articles, terms = [], showCategory = false, onOpen }: {
    articles: readonly HelpArticle[]; terms?: string[]; showCategory?: boolean; onOpen: (id: string) => void;
}) {
    return <div className="divide-y divide-line rounded-card border border-line bg-surface px-4 shadow-card sm:px-5">
        {articles.map(article => <details key={article.id} id={`help-${article.id}`} className="help-question group min-w-0">
            <summary className="-mx-2 flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 rounded-control px-2 py-3 text-[0.9375rem] font-semibold text-ink hover:text-brand-strong focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 [overflow-wrap:anywhere]"><Marked text={article.title} terms={terms} />
                    {showCategory && <span className="mt-0.5 block text-xs font-normal text-muted">{helpCategories[article.category].title}</span>}</span>
                <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-muted transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none" />
            </summary>
            <div className="max-w-prose space-y-3 pb-5 text-sm leading-relaxed text-neutral-700 [overflow-wrap:anywhere]">
                <p><Marked text={article.answer} terms={terms} /></p>
                {article.steps && <ol className="list-decimal space-y-1 pl-5 marker:font-semibold marker:text-brand-strong">{article.steps.map(step => <li key={step} className="pl-1"><Marked text={step} terms={terms} /></li>)}</ol>}
                {article.note && <p className="text-muted"><Marked text={article.note} terms={terms} /></p>}
                {article.route && <Link href={article.route.href} className={`${panelSecondary} max-w-full`}>{article.route.label}</Link>}
                {article.related && <p className="flex flex-wrap items-center gap-x-3 text-[0.8125rem]"><span className="text-muted">{t("También te puede servir:")}</span>
                    {article.related.map(id => <button key={id} type="button" onClick={() => onOpen(id)} className="min-h-11 rounded text-left font-medium text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-brand lg:pointer-fine:min-h-7">{findHelp(id)!.title}</button>)}</p>}
            </div>
        </details>)}
    </div>;
}
