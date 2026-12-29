import type { Prisma } from "@prisma/client";
import { apiEndpoint } from "@/app/lib/api/endpoint";
import { ApiResponse } from "@/app/lib/api/responses";
import { clientKey, personName } from "@/app/lib/appointment-client";
import { getCurrentUser } from "@/app/lib/auth";
import { listFreeTime } from "@/app/lib/booking";
import { calendarDate, calendarInstant, dayKey, parseDay } from "@/app/lib/calendar";
import { ownerAuthorizationWhere } from "@/app/lib/commerce";
import { prisma } from "@/app/lib/db";
import { awayAfterDays, freeTimeDays, type CancellationRate, type OwnerInsights } from "@/app/lib/owner-insights-types";

const dayLength = 86_400_000;
const invalid = (message: string) => Response.json(ApiResponse.invalidParameter(message), { status: 400 });

async function handleGET(request: Request) {
    const user = await getCurrentUser();
    if (!user) return Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });

    const query = new URL(request.url).searchParams;
    const businessId = Number(query.get("businessId"));
    if (!Number.isInteger(businessId) || businessId < 1 || businessId > 2_147_483_647) return invalid("Selecciona un negocio.");

    const now = new Date();
    const today = parseDay(calendarDate(now))!;
    const from = query.get("from") ?? dayKey(today).slice(0, 7) + "-01";
    const to = query.get("to") ?? dayKey(new Date(+today + dayLength));
    const start = parseDay(from), end = parseDay(to);
    if (!start || !end || +end <= +start || +end - +start > 366 * dayLength) {
        return invalid("Usa un rango válido de hasta 366 días; Hasta es exclusivo.");
    }

    const business = await prisma.business.findFirst({
        where: { id: businessId, ownerId: user.id, state: true, AND: [ownerAuthorizationWhere(user.id)] }, select: { id: true }
    });
    if (!business) return Response.json(ApiResponse.notFound("Negocio no autorizado."), { status: 404 });

    const scope = { state: true, service: { catalog: { businessId } } } satisfies Prisma.AppointmentWhereInput;
    const range = (first: Date, last: Date) => ({ gte: calendarInstant(dayKey(first), "00:00"), lt: calendarInstant(dayKey(last), "00:00") });
    const period = range(start, end);

    async function cancellations(dueDate: typeof period): Promise<CancellationRate> {
        const [total, cancelled] = await Promise.all([
            prisma.appointment.count({ where: { ...scope, dueDate } }),
            prisma.appointment.count({ where: { ...scope, dueDate, status: { in: ["cancelled", "rejected"] } } })
        ]);
        return { total, cancelled, percentage: total ? Math.round(cancelled / total * 1000) / 10 : null };
    }

    async function awayClients(): Promise<OwnerInsights["awayClients"]> {
        // El dueño, las cuentas cerradas y los clientes bloqueados no son personas por recuperar.
        const person = { OR: [
            { externalClientId: { not: null } },
            { userId: { not: user!.id }, user: { state: true, moderations: { none: { businessId, status: "banned", state: true } } } }
        ] } satisfies Prisma.AppointmentWhereInput;
        const [visits, upcoming] = await Promise.all([
            prisma.appointment.groupBy({
                by: ["userId", "externalClientId"], where: { ...scope, ...person, status: "confirmed", dueDate: { lt: now } }, _max: { dueDate: true }
            }),
            prisma.appointment.groupBy({
                by: ["userId", "externalClientId"], where: { ...scope, ...person, status: { in: ["confirmed", "pending"] }, dueDate: { gte: now } }
            })
        ]);
        const returning = new Set(upcoming.map(clientKey));
        const limit = +calendarInstant(dayKey(new Date(+today - awayAfterDays * dayLength)), "00:00");
        const away = visits.filter(row => +row._max.dueDate! < limit && !returning.has(clientKey(row)))
            .sort((a, b) => +b._max.dueDate! - +a._max.dueDate! || clientKey(a).localeCompare(clientKey(b)));
        const last = await prisma.appointment.findMany({
            where: { ...scope, status: "confirmed", OR: away.slice(0, 5).map(row => ({ userId: row.userId, externalClientId: row.externalClientId, dueDate: row._max.dueDate! })) },
            orderBy: [{ dueDate: "desc" }, { userId: "asc" }, { externalClientId: "asc" }], distinct: ["userId", "externalClientId"],
            select: { userId: true, externalClientId: true, dueDate: true, service: { select: { name: true } }, user: { select: { name: true, last_name: true } }, externalClient: { select: { name: true } } }
        });
        return { total: away.length, rows: last.map(row => ({
            id: clientKey(row), name: personName(row), lastVisit: row.dueDate.toISOString(), service: row.service.name
        })) };
    }

    async function services(): Promise<OwnerInsights["services"]> {
        const rows = await prisma.appointment.groupBy({
            by: ["serviceId", "currency"], _sum: { priceAmount: true }, _count: { _all: true },
            where: { ...scope, status: "confirmed", dueDate: period, priceAmount: { not: null }, currency: { not: null } }
        });
        const names = new Map((await prisma.service.findMany({
            where: { id: { in: rows.map(row => row.serviceId) } }, select: { id: true, name: true }
        })).map(row => [row.id, row.name]));
        return [...new Set(rows.map(row => row.currency!))].sort().map(currency => {
            const own = rows.filter(row => row.currency === currency)
                .sort((a, b) => b._sum.priceAmount!.cmp(a._sum.priceAmount!) || a.serviceId - b.serviceId);
            return { currency, total: own.length, rows: own.slice(0, 5).map(row => ({
                id: row.serviceId, name: names.get(row.serviceId)!, bookings: row._count._all, amount: row._sum.priceAmount!.toString()
            })) };
        });
    }

    const length = +end - +start;
    const [freeTime, away, current, previous, earning] = await Promise.all([
        listFreeTime(businessId, freeTimeDays), awayClients(), cancellations(period),
        cancellations(range(new Date(+start - length), start)), services()
    ]);
    const data: OwnerInsights = {
        period: { from, to }, freeTime, awayClients: away,
        cancellations: { ...current, previous, previousDays: length / dayLength }, services: earning
    };
    return Response.json(ApiResponse.success("Indicadores del negocio.", data));
}

export const GET = apiEndpoint(handleGET, "owner/insights", "GET");
