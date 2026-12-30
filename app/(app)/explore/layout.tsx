import { t } from "@/app/lib/i18n";
import { loadLocale } from "@/app/lib/i18n/server";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
    await loadLocale();
    return {
        title: t("Explorar negocios"),
        description: t("Busca negocios activos en Costa Rica, mira sus servicios y reserva una cita en línea."),
        alternates: { canonical: "/explore" }
    };
}

export default function ExploreLayout({ children }: LayoutProps<"/explore">) {
    return children;
}
