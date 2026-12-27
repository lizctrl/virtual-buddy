import type { Metadata } from "next";
import AuthCard from "@/app/components/auth/AuthCard";
import ForgotPasswordForm from "@/app/components/auth/ForgotPasswordForm";
import { authNavigation } from "@/app/lib/auth-navigation";

export const metadata: Metadata = { title: "Recuperar contraseña", robots: { index: false } };

export default async function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
    const { next, intent } = await searchParams;
    return <AuthCard title="Recupera tu contraseña" intro="Escribe el correo de tu cuenta y te enviaremos un enlace para cambiarla.">
        <ForgotPasswordForm loginHref={`/login?${authNavigation(next, intent).query}`} />
    </AuthCard>;
}
