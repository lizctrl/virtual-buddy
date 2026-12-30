import type { Metadata } from "next";
import { authNavigation } from "@/app/lib/auth-navigation";
import AuthShell from "@/app/components/auth/AuthShell";
import { t } from "@/app/lib/i18n";
import { loadLocale } from "@/app/lib/i18n/server";
import LoginForm from "@/app/components/auth/LoginForm";

export async function generateMetadata(): Promise<Metadata> {
    await loadLocale();
    return { title: t("Iniciar sesión"), alternates: { canonical: "/login" } };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
    await loadLocale();
    const { next, intent, session } = await searchParams;
    const navigation = authNavigation(next, intent);
    return <AuthShell centered title={t("¡Hola de nuevo!")} intro={t("Inicia sesión y sigue organizando tus citas.")} headline={t("Tu agenda más simple, más productiva.")}>
        {session === "ended" && <p role="status" className="mb-4 rounded-xl bg-brand-50 p-3 text-sm font-semibold text-brand-900">{t("Tu sesión terminó por seguridad. Vuelve a entrar para continuar.")}</p>}
        <LoginForm navigation={navigation} open={intent !== "business" && intent !== "booking" && !navigation.service} />
    </AuthShell>;
}
