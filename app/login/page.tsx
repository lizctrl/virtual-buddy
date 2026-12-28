import Brand from "@/app/components/ui/Brand";
import Link from "next/link";
import type { Metadata } from "next";
import { authNavigation } from "@/app/lib/auth-navigation";
import LoginForm from "@/app/components/auth/LoginForm";

export const metadata: Metadata = { title: "Iniciar sesión", alternates: { canonical: "/login" } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
    const { next, intent, session } = await searchParams;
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
                    max-w-md auth-surface
                    rounded-xl
                    bg-white
                    p-5 sm:p-8
                    border border-brand-100 shadow-sm
                "
            >
                <div className="mb-6">
                    <Link href="/" className="mb-6 inline-flex items-center gap-2 text-lg font-bold text-brand-deep"><Brand /></Link>
                    <h1 className="text-2xl font-bold">
                        Te damos la bienvenida
                    </h1>

                    <p className="mt-1 text-sm text-neutral-500">
                        Inicia sesión para reservar o gestionar tus negocios.
                    </p>
                </div>

                {session === "ended" && <p role="status" className="mb-4 rounded-xl bg-brand-50 p-3 text-sm font-semibold text-brand-900">Tu sesión terminó por seguridad. Vuelve a entrar para continuar.</p>}
                <LoginForm navigation={navigation} />
            </div>
        </main>
    );
}