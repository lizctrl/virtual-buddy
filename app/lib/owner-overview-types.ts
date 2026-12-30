import type { BookingSource } from './appointment-client';
import type { SubscriptionView } from './commerce-types';
export interface RevenueEstimate {
 totals: { currency: string; amount: string }[];
 bookings: number; missingPrices: number;
}
export interface OwnerOverview {
 metrics: { clients: { today: number; week: number; month: number }; revenue: { today: RevenueEstimate; month: RevenueEstimate }; windows: Record<"today" | "week" | "month", { from: string; to: string }> };
 business: { id: number; name: string; pilotAccess: boolean };
 period: { from: string; to: string; timezone: string };
 counts: { today: number; upcoming: number; reservations: number; cancelled: number; /** Futuras que esperan respuesta. */ pending: number; catalogs: number; services: number; clients: number };
 todayAppointments: { id: number; service: string; client: string; dueDate: string; endsAt: string | null; status: string }[];
 appointments: { id: number; service: string; client: string; dueDate: string; endsAt: string | null; status: string }[];
 /** El primer día después de hoy que tiene citas. date es YYYY-MM-DD en Costa Rica. */
 nextDay: { date: string; total: number; appointments: OwnerOverview["todayAppointments"] } | null;
 /** Ayer y el mes calendario anterior, con las mismas reglas que las cifras actuales. */
 previous: { today: number; clients: number; revenue: RevenueEstimate };
 attention: { /** Servicios publicados sin ninguna hora configurada. */ withoutHours: { total: number; names: string[] }; /** Citas futuras dentro de un tiempo bloqueado. */ blocked: number };
 activity: { id: number; service: string; createdAt: string; status: string }[];
 subscription: SubscriptionView | null;
 canAcceptBookings: boolean;
 automation: { autonomous: number; measured: number; unknown: number; percentage: number | null };
 /** Citas del período según por dónde llegaron; null: sin indicar. */
 sources: { source: BookingSource | null; count: number }[];
 unavailable: { label: string; reason: string }[];
}
