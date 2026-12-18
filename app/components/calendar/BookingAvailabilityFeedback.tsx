import RequestFeedback from "@/app/components/ui/RequestFeedback";

/** A missing service is different from an empty calendar or a transient read failure. */
export default function BookingAvailabilityFeedback({ error, onRetry }: {
    error: { message: string; status: number }; onRetry: () => void;
}) {
    const retryable = [0, 408, 429].includes(error.status) || error.status >= 500;
    return <section className="space-y-3">
        <h1 className="text-xl font-bold text-neutral-900">{error.status === 404 ? "Este servicio no está disponible" : "No se pudieron actualizar los horarios"}</h1>
        <RequestFeedback loading="Cargando horarios…" error={error.message} onRetry={retryable ? onRetry : undefined} />
        {!retryable && <p className="text-sm text-neutral-600">Puedes volver a Explorar para consultar otros servicios.</p>}
    </section>;
}
