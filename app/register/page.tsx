import type { Metadata } from "next";
import { authNavigation } from "@/app/lib/auth-navigation";
import AuthShell from "@/app/components/auth/AuthShell";
import RegisterForm from "@/app/components/auth/RegisterForm";
import RegisterScene from "@/app/components/auth/RegisterScene";

export const metadata: Metadata = {
    title: "Crear cuenta",
    description: "Crea tu cuenta para reservar citas o administrar tu negocio en Virtual Buddy.",
    alternates: { canonical: "/register" }
};

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
    const { next, intent } = await searchParams;
    const navigation = authNavigation(next, intent);
    return <AuthShell title="Crea tu cuenta" intro="Una sola cuenta para recibir citas y para reservarlas." scene={<RegisterScene />}>
        <RegisterForm navigation={navigation} />
    </AuthShell>;
}
