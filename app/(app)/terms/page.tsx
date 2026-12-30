import type { Metadata } from "next";
import LegalDocument, { SpanishOnlyNotice } from "@/app/components/legal/LegalDocument";
import { loadLocale } from "@/app/lib/i18n/server";
import { legalDraft } from "@/app/lib/legal";

export const metadata: Metadata = {
    title: "Condiciones de uso",
    description: "Reglas para reservar citas y publicar negocios en Virtual Buddy.",
    alternates: { canonical: "/terms" },
    ...(legalDraft && { robots: { index: false } })
};

export default async function TermsPage() {
    await loadLocale();
    return <><SpanishOnlyNotice /><LegalDocument document="terms" /></>;
}
