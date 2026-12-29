import type { Metadata } from "next";
import Link from "next/link";
import LegalDocument from "@/app/components/legal/LegalDocument";
import { legalDraft, legalTexts } from "@/app/lib/legal";

export const metadata: Metadata = {
    title: "Privacidad y condiciones de uso",
    description: "La política de privacidad y las condiciones de uso de Virtual Buddy, en una sola página.",
    alternates: { canonical: "/legal" },
    ...(legalDraft && { robots: { index: false } })
};

/** Los dos textos que se aceptan juntos al crear la cuenta. */
export default function LegalPage() {
    const documents = ["privacy", "terms"] as const;
    return <div className="space-y-6">
        <header className="mx-auto max-w-3xl">
            <h1 className="text-2xl font-bold text-neutral-900 sm:text-3xl">Privacidad y condiciones de uso</h1>
            <nav aria-label="Textos" className="mt-2 flex flex-wrap gap-x-6">{documents.map(key => <Link key={key} href={`#${key}`} className="inline-flex min-h-11 items-center font-semibold text-brand-800 underline">{legalTexts[key].title}</Link>)}</nav>
        </header>
        {documents.map(key => <div key={key} id={key} className="scroll-mt-20"><LegalDocument document={key} nested /></div>)}
    </div>;
}
