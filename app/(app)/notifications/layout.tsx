import type { Metadata } from "next";
import { t } from "@/app/lib/i18n";
import { loadLocale } from "@/app/lib/i18n/server";
import type { ReactNode } from "react";

export async function generateMetadata(): Promise<Metadata> {
    await loadLocale();
    return { title: t("Notificaciones"), robots: { index: false, follow: false } };
}

export default function Layout({ children }: { children: ReactNode }) {
    return children;
}
