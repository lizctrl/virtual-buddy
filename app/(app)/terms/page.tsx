import { t } from "@/app/lib/i18n";
import type { Metadata } from "next";
import LegalDocument, { SpanishOnlyNotice } from "@/app/components/legal/LegalDocument";
import { loadLocale } from "@/app/lib/i18n/server";
import { legalDraft } from "@/app/lib/legal";

export async function generateMetadata(): Promise<Metadata> {
    await loadLocale();
    return {
        title: t("Condiciones de uso"),
        description: t("Reglas para reservar citas y publicar negocios en Virtual Buddy."),
        alternates: { canonical: "/terms" },
        ...(legalDraft && { robots: { index: false } })
    };
}

export default async function TermsPage() {
    await loadLocale();
    return <><SpanishOnlyNotice /><LegalDocument document="terms" /></>;
}
