import { t } from "@/app/lib/i18n";
import RequestFeedback from "@/app/components/ui/RequestFeedback";

/** A missing service is different from an empty calendar or a transient read failure. */
export default function BookingAvailabilityFeedback({ error, onRetry }: {
    error: { message: string; status: number }; onRetry: () => void;
}) {
    const retryable = [0, 408, 429].includes(error.status) || error.status >= 500;
    return <section className="space-y-3">
        <h1 className="text-xl font-bold text-neutral-900">{error.status === 404 ? t("Este servicio no está disponible") : t("No se pudieron actualizar los horarios")}</h1>
        <RequestFeedback loading={t("Cargando horarios…")} error={error.message} onRetry={retryable ? onRetry : undefined} />
        {!retryable && <p className="text-sm text-neutral-600">{t("Puedes volver a Explorar para consultar otros servicios.")}</p>}
    </section>;
}
