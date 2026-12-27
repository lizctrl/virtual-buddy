import type { Metadata } from "next";
import LegalDocument from "@/app/components/legal/LegalDocument";
import { legalDraft } from "@/app/lib/legal";

export const metadata: Metadata = {
    title: "Política de privacidad",
    description: "Qué datos usa Virtual Buddy, para qué, quién los ve y cómo ejercer tus derechos.",
    alternates: { canonical: "/privacy" },
    ...(legalDraft && { robots: { index: false } })
};

export default function PrivacyPage() { return <LegalDocument document="privacy" />; }
