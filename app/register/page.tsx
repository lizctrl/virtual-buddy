import type { Metadata } from "next";
import { authNavigation } from "@/app/lib/auth-navigation";
import AuthShell from "@/app/components/auth/AuthShell";
import { t } from "@/app/lib/i18n";
import { loadLocale } from "@/app/lib/i18n/server";
import RegisterForm from "@/app/components/auth/RegisterForm";

export async function generateMetadata(): Promise<Metadata> {
    await loadLocale();
    return {
        title: t("Crear cuenta"),
        description: t("Crea tu cuenta para reservar citas o administrar tu negocio en Virtual Buddy."),
        alternates: { canonical: "/register" }
    };
}

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
    await loadLocale();
    const { next, intent } = await searchParams;
    const navigation = authNavigation(next, intent);
    return <AuthShell title={t("Crea tu cuenta")} headline={t("Tu agenda, siempre en orden.")}>
        <RegisterForm navigation={navigation} open={intent !== "business" && intent !== "booking" && !navigation.service} />
    </AuthShell>;
}
