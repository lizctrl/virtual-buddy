import type { Metadata } from "next";
import { authNavigation } from "@/app/lib/auth-navigation";
import AuthShell from "@/app/components/auth/AuthShell";
import RegisterForm from "@/app/components/auth/RegisterForm";

export const metadata: Metadata = {
    title: "Crear cuenta",
    description: "Crea tu cuenta para reservar citas o administrar tu negocio en Virtual Buddy.",
    alternates: { canonical: "/register" }
};

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
    const { next, intent } = await searchParams;
    const navigation = authNavigation(next, intent);
    return <AuthShell title="Crea tu cuenta" headline="Tu agenda, siempre en orden.">
        <RegisterForm navigation={navigation} open={intent !== "business" && intent !== "booking" && !navigation.service} />
    </AuthShell>;
}
