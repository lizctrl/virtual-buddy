import type { Metadata } from "next";
import AuthCard from "@/app/components/auth/AuthCard";
import ResetPasswordForm from "@/app/components/auth/ResetPasswordForm";

export const metadata: Metadata = { title: "Cambiar contraseña", robots: { index: false } };

export default function ResetPasswordPage() {
    return <AuthCard title="Crea una contraseña nueva" intro="El enlace funciona una sola vez.">
        <ResetPasswordForm />
    </AuthCard>;
}
