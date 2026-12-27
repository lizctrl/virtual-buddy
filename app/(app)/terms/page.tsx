import type { Metadata } from "next";
import LegalDocument from "@/app/components/legal/LegalDocument";
import { legalDraft } from "@/app/lib/legal";

export const metadata: Metadata = {
    title: "Condiciones de uso",
    description: "Reglas para reservar citas y publicar negocios en Virtual Buddy.",
    alternates: { canonical: "/terms" },
    ...(legalDraft && { robots: { index: false } })
};

export default function TermsPage() { return <LegalDocument document="terms" />; }
