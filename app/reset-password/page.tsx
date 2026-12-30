import type { Metadata } from "next";
import { t } from "@/app/lib/i18n";
import { loadLocale } from "@/app/lib/i18n/server";
import ResetPasswordForm from "@/app/components/auth/ResetPasswordForm";

export async function generateMetadata(): Promise<Metadata> {
    await loadLocale();
    return { title: t("Cambiar contraseña"), robots: { index: false } };
}

export default function ResetPasswordPage() {
    return <ResetPasswordForm />;
}
