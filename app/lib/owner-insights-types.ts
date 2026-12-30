/** Un cliente cuenta como «no ha vuelto» cuando su última cita fue hace más de estos días. */
export const awayAfterDays = 60;
/** Días que se revisan para las horas libres, contando hoy. */
export const freeTimeDays = 7;

export interface CancellationRate { total: number; cancelled: number; percentage: number | null }
export interface OwnerInsights {
    period: { from: string; to: string };
    /** Tiempo que un cliente todavía puede reservar. No depende del período elegido. */
    freeTime: { date: string; minutes: number }[];
    /** No depende del período elegido. Los más recientes van primero. */
    awayClients: { total: number; rows: { id: string; name: string; lastVisit: string; service: string }[] };
    cancellations: CancellationRate & { previous: CancellationRate; previousDays: number };
    /** Solo citas confirmadas con precio guardado; cada moneda va por separado. */
    services: { currency: string; total: number; rows: { id: number; name: string; bookings: number; amount: string }[] }[];
}
