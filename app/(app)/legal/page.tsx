import { t } from "@/app/lib/i18n";
import PageLayout from "@/app/components/layout/PageLayout";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import LegalDocument, { SpanishOnlyNotice } from "@/app/components/legal/LegalDocument";
import { loadLocale } from "@/app/lib/i18n/server";
import { legalDraft, legalTexts } from "@/app/lib/legal";

export async function generateMetadata(): Promise<Metadata> {
    await loadLocale();
    return {
        title: t("Privacidad y condiciones de uso"),
        description: t("La política de privacidad y las condiciones de uso de Virtual Buddy, en una sola página."),
        alternates: { canonical: "/legal" },
        ...(legalDraft && { robots: { index: false } })
    };
}

/** Los dos textos que se aceptan juntos al crear la cuenta. */
export default async function LegalPage() {
    await loadLocale();
    const documents = ["privacy", "terms"] as const;
    return <PageLayout className="space-y-10!">
        <header lang="es" className="max-w-[72rem]">
            <SpanishOnlyNotice />
            <h1 className="page-title">Privacidad y condiciones de uso</h1>
            <nav aria-label="Textos" className="mt-4 grid gap-2 sm:grid-cols-2">{documents.map(key => <Link key={key} href={`#${key}`}
                className="flex min-h-12 items-center justify-between gap-3 rounded-control border border-line bg-surface px-4 text-base font-semibold text-brand-800 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-700">{legalTexts[key].title}<ChevronDown aria-hidden="true" className="size-5 shrink-0" /></Link>)}</nav>
        </header>
        {documents.map(key => <div key={key} id={key} className="scroll-mt-20 md:scroll-mt-4"><LegalDocument document={key} nested /></div>)}
    </PageLayout>;
}
