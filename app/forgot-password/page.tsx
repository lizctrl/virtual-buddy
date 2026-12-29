import type { Metadata } from "next";
import ForgotPasswordForm from "@/app/components/auth/ForgotPasswordForm";
import { authNavigation } from "@/app/lib/auth-navigation";

export const metadata: Metadata = { title: "Recuperar contraseña", robots: { index: false } };

export default async function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
    const { next, intent } = await searchParams;
    const navigation = authNavigation(next, intent);
    // Without a purpose, login decides by itself where the account goes.
    const open = intent !== "business" && intent !== "booking" && !navigation.service;
    return <ForgotPasswordForm loginHref={open ? "/login" : `/login?${navigation.query}`} />;
}
