import type { Metadata } from "next";
import { authNavigation } from "@/app/lib/auth-navigation";
import AuthShell from "@/app/components/auth/AuthShell";
import LoginForm from "@/app/components/auth/LoginForm";

export const metadata: Metadata = { title: "Iniciar sesión", alternates: { canonical: "/login" } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
    const { next, intent, session } = await searchParams;
    const navigation = authNavigation(next, intent);
    return <AuthShell centered title="¡Hola de nuevo!" intro="Inicia sesión y sigue organizando tus citas." headline="Tu agenda más simple, más productiva.">
        {session === "ended" && <p role="status" className="mb-4 rounded-xl bg-brand-50 p-3 text-sm font-semibold text-brand-900">Tu sesión terminó por seguridad. Vuelve a entrar para continuar.</p>}
        <LoginForm navigation={navigation} open={intent !== "business" && intent !== "booking" && !navigation.service} />
    </AuthShell>;
}
