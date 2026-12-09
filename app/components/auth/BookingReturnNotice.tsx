import Link from "next/link";

/** The service comes from authNavigation's validated, local-only destination. */
export default function BookingReturnNotice({ service, registration = false }: { service: string | null; registration?: boolean }) {
    if (!service) return null;
    return (
        <section aria-label="Servicio seleccionado" className="rounded-xl bg-indigo-50 p-3 text-sm text-indigo-900">
            <p>{registration
                ? "Crearás tu cuenta y volverás al servicio que elegiste. Podrás crear un negocio después."
                : "Al ingresar volverás al servicio que elegiste para completar tu reserva."}</p>
            <p className="mt-1 text-xs">Los cupos se comprueban al reservar.</p>
            <Link href={service} className="mt-2 inline-flex min-h-11 items-center rounded font-semibold underline focus-visible:outline-2 focus-visible:outline-indigo-600">
                Volver al servicio elegido
            </Link>
        </section>
    );
}
