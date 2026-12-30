import { t } from "@/app/lib/i18n";
import { loadLocale } from "@/app/lib/i18n/server";
import type { Metadata } from "next";
import HelpCenter from "@/app/components/help/HelpCenter";

export async function generateMetadata(): Promise<Metadata> {
    await loadLocale();
    return {
        title: t("Centro de ayuda"),
        description: t("Respuestas sobre reservas, citas, sesiones grupales y gestión de negocios en Virtual Buddy."),
        alternates: { canonical: "/help" }
    };
}

export default function HelpPage() { return <HelpCenter />; }
