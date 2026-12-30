import type { Metadata } from "next";
import LegalDocument, { SpanishOnlyNotice } from "@/app/components/legal/LegalDocument";
import { loadLocale } from "@/app/lib/i18n/server";
import { legalDraft } from "@/app/lib/legal";

export const metadata: Metadata = {
    title: "Política de privacidad",
    description: "Qué datos usa Virtual Buddy, para qué, quién los ve y cómo ejercer tus derechos.",
    alternates: { canonical: "/privacy" },
    ...(legalDraft && { robots: { index: false } })
};

export default async function PrivacyPage() {
    await loadLocale();
    return <><SpanishOnlyNotice /><LegalDocument document="privacy" /></>;
}
