import type { ReactNode } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import PublicShare from "@/app/components/directory/PublicShare";
import { calendarDate, calendarTimeZone } from "@/app/lib/calendar";
import type { OwnerOverview } from "@/app/lib/owner-overview-types";
import { formatServiceMoney } from "@/app/lib/service-pricing";

type Appointment = OwnerOverview["appointments"][number];
export type OwnerDestination = "appointments" | "reservations" | "statistics" | "availability" | "catalogs";

const time = new Intl.DateTimeFormat("es-CR", { hour: "numeric", minute: "2-digit", timeZone: calendarTimeZone });
const day = new Intl.DateTimeFormat("es-CR", { weekday: "short", day: "numeric", timeZone: calendarTimeZone });

function Card({ id, title, detail, action, children }: { id: string; title: string; detail?: string; action?: ReactNode; children: ReactNode }) {
    return <section aria-labelledby={id} className="min-w-0 rounded-2xl border border-line bg-white p-5 shadow-card">
        <div className="mb-2 flex min-h-11 flex-wrap items-center justify-between gap-x-3">
            <h2 id={id} className="text-lg font-semibold text-ink">{title}{detail && <span className="ml-2 text-sm font-normal text-muted">{detail}</span>}</h2>
            {action}
        </div>
        {children}
    </section>;
}

function More({ children, onClick }: { children: ReactNode; onClick: () => void }) {
    return <button type="button" onClick={onClick} className="inline-flex min-h-11 items-center gap-1 rounded-lg text-sm font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand">{children}<AppIcon name="forward" className="size-4 shrink-0" /></button>;
}

function Row({ appointment, when, detail, status = false }: { appointment: Appointment; when: string; detail: string; status?: boolean }) {
    const pending = appointment.status === "pending";
    return <li className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-t border-line py-3">
        <time dateTime={appointment.dueDate} className="w-20 shrink-0 text-sm font-semibold text-brand-700">{when}</time>
        <div className="min-w-0 flex-1 basis-28"><p className="text-sm font-semibold text-ink">{appointment.service}</p><p className="mt-0.5 text-sm text-muted">{detail}</p></div>
        {(status || pending) && <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${pending ? "bg-warning-100 text-warning-800" : "bg-success-100 text-success-800"}`}>{pending ? "Pendiente" : "Confirmada"}</span>}
    </li>;
}

/** En Inicio el importe va corto; Estadísticas conserva el formato completo. */
function shortMoney(amount: string, currency: string) {
    if (currency !== "CRC" || !/^\d+(\.0+)?$/.test(amount)) return formatServiceMoney(amount, currency);
    return `₡${amount.split(".")[0].replace(/\B(?=(\d{3})+$)/g, " ")}`;
}

/** Inicio responde tres preguntas: qué tengo hoy, qué viene después y cómo voy este mes. */
export default function OwnerToday({ businessId, data, onAction }: { businessId: number; data: OwnerOverview; onAction: (section: OwnerDestination) => void }) {
    const now = new Date();
    // Con un día lleno se muestran primero las citas que todavía no terminan.
    const open = data.todayAppointments.filter(item => new Date(item.endsAt ?? item.dueDate) > now);
    const todayRows = (data.todayAppointments.length > 5 && open.length ? open : data.todayAppointments).slice(0, 5);
    const hidden = data.counts.today - todayRows.length;
    const later = data.appointments.filter(item => calendarDate(new Date(item.dueDate)) > calendarDate(now)).slice(0, 3);
    const revenue = data.metrics.revenue.month, clients = data.metrics.clients.month;
    return <div className="min-w-0 space-y-4 [overflow-wrap:anywhere]">
        <div className="grid min-w-0 gap-4 lg:grid-cols-2">
            <Card id="today-title" title="Hoy" detail={data.counts.today ? `${data.counts.today} ${data.counts.today === 1 ? "cita" : "citas"}` : undefined}>
                {todayRows.length ? <ol>{todayRows.map(item => <Row key={item.id} appointment={item} when={time.format(new Date(item.dueDate))} detail={item.client} status />)}</ol>
                    : <p className="border-t border-line py-4 text-sm text-muted">No tienes citas para hoy.</p>}
                {hidden > 0 && <p className="border-t border-line pt-3 text-sm text-muted">Y {hidden} más en tu agenda.</p>}
            </Card>
            <Card id="later-title" title="Después" action={<More onClick={() => onAction("reservations")}>Ver todas</More>}>
                {later.length ? <ol>{later.map(item => <Row key={item.id} appointment={item} when={day.format(new Date(item.dueDate))} detail={`${time.format(new Date(item.dueDate))} · ${item.client}`} />)}</ol>
                    // La consulta trae las cinco citas más cercanas: si todas son de hoy, no afirmamos que no haya más.
                    : <p className="border-t border-line py-4 text-sm text-muted">{data.appointments.length < 5 ? "Aún no hay más citas. Comparte tu página para recibir reservas." : "Tus próximas citas son de hoy. Las siguientes están en Reservas."}</p>}
            </Card>
        </div>
        <Card id="month-title" title="Este mes" action={<More onClick={() => onAction("statistics")}>Ver estadísticas</More>}>
            <dl className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
                <div className="flex flex-col-reverse justify-end"><dt className="text-sm text-muted">{clients === 1 ? "Cliente con cita" : "Clientes con cita"}</dt><dd className="text-3xl font-semibold text-ink">{clients}</dd></div>
                <div className="flex flex-col-reverse justify-end"><dt className="text-sm text-muted">Ingresos estimados{revenue.missingPrices > 0 && <span className="mt-1 block text-warning-800">{revenue.missingPrices === 1 ? "Falta el precio de 1 cita" : `Faltan los precios de ${revenue.missingPrices} citas`}</span>}</dt>
                    <dd className="text-3xl font-semibold text-ink">{revenue.totals.length ? revenue.totals.map(total => <span key={total.currency} className="block">{shortMoney(total.amount, total.currency)}</span>) : <span className="text-base">{revenue.bookings ? "Sin precios registrados" : "Sin citas confirmadas"}</span>}</dd></div>
            </dl>
        </Card>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1"><p className="text-sm text-muted">Comparte tu página para que tus clientes reserven.</p><PublicShare kind="business" id={businessId} name={data.business.name} /></div>
    </div>;
}
