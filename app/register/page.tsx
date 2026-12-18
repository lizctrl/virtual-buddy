import Brand from "@/app/components/ui/Brand";
import Link from "next/link";
import type { Metadata } from "next";
import { authNavigation } from "@/app/lib/auth-navigation";
import RegisterForm
    from "@/app/components/auth/RegisterForm";

export const metadata: Metadata = {
    title: "Crear cuenta",
    description: "Crea tu cuenta para reservar citas o administrar tu negocio en Virtual Buddy.",
    alternates: { canonical: "/register" }
};

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
    const { next, intent } = await searchParams;
    const navigation = authNavigation(next, intent);
    return (
        <main
            className="
                min-h-screen
                flex
                items-center
                justify-center
                bg-[#F5F9F8]
                text-neutral-900
                p-4
            "
        >
            <div
                className="
                    w-full
                    max-w-lg
                    rounded-xl
                    bg-white
                    p-5 sm:p-8
                    border border-brand-100 shadow-sm
                "
            >
                <div className="mb-6">
                    <Link href="/" className="mb-6 inline-flex items-center gap-2 text-lg font-bold text-brand-deep"><Brand /></Link>
                    <h1 className="text-2xl font-bold">
                        Crea tu cuenta
                    </h1>

                    <p className="mt-1 text-sm text-neutral-500">
                        Una sola cuenta para reservar citas y gestionar tus negocios.
                    </p>
                </div>

                <RegisterForm navigation={navigation} />
            </div>
        </main>
    );
}