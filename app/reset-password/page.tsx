import type { Metadata } from "next";
import ResetPasswordForm from "@/app/components/auth/ResetPasswordForm";

export const metadata: Metadata = { title: "Cambiar contraseña", robots: { index: false } };

export default function ResetPasswordPage() {
    return <ResetPasswordForm />;
}
