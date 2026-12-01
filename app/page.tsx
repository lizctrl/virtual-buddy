import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-700 to-indigo-950 p-4">
            <div className="w-full max-w-2xl text-center text-white">
                <h1 className="mb-4 text-5xl font-bold">
                    Virtual Buddy
                </h1>

                <p className="mb-8 text-xl text-blue-100">
                    Reserva tu próxima cita o gestiona la agenda de tu negocio.
                    Todo en un solo lugar.
                </p>

                <div className="flex flex-wrap justify-center gap-4">
                    <Link
                        href="/explore"
                        className="rounded-full bg-white px-8 py-3 font-semibold text-blue-600 transition hover:bg-blue-50"
                    >
                        Reservar una cita
                    </Link>

                    <Link
                        href="/register?intent=business"
                        className="rounded-full border-2 border-white px-8 py-3 font-semibold text-white transition hover:bg-white/10"
                    >
                        Crear mi negocio
                    </Link>
                </div>
                <Link href="/login" className="mt-6 inline-flex min-h-11 items-center font-semibold underline focus-visible:outline-2 focus-visible:outline-white">Ya tengo cuenta: iniciar sesión</Link>
            </div>
        </div>
    );
}
