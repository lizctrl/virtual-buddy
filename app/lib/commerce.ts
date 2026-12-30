import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { ApiResponse } from "./api/responses";
import { positiveId } from "./api/input";
import { msg } from "./i18n";
import type { AdminCommerceAction, CommerceCapabilities } from "./commerce-types";

type DB = Prisma.TransactionClient;
export class CommerceError extends Error { constructor(message: string, readonly status = 400) { super(message); } }
export async function commerceResponse(work: () => Promise<Response>) {
    try { return await work(); } catch (error) {
        if (error instanceof CommerceError) return Response.json(ApiResponse.error(error.message), { status: error.status });
        throw error;
    }
}
// Un negocio puede recibir reservas si sigue en el piloto o tiene permiso y un período pagado vigente.
// El fin es exclusivo: al llegar a esa hora, ya no se permiten nuevas reservas.
export function commerceBusinessWhere(now = new Date()): Prisma.BusinessWhereInput {
    return { OR: [{ pilotAccess: true }, { authorizations: { some: { state: true, revokedAt: null } }, subscriptions: { some: { state: true, status: "ACTIVE", periodStart: { lte: now }, periodEnd: { gt: now } } } }] };
}
export function authorizationGrantWhere(userId?: number): Prisma.OwnerAuthorizationWhereInput { return { state: true, revokedAt: null, ...(userId === undefined ? {} : { userId }) }; }
// Consultar el historial y aceptar reservas son permisos distintos.
// Este filtro permite al dueño autorizado ver sus datos aunque su suscripción haya vencido.
export function ownerAuthorizationWhere(userId?: number): Prisma.BusinessWhereInput { return { state: true, ...(userId === undefined ? {} : { ownerId: userId }), OR: [{ pilotAccess: true }, { authorizations: { some: authorizationGrantWhere(userId) } }] }; }
// Leemos el permiso de la base en cada consulta; no basta con mostrar u ocultar el menú.
export async function requireSuperAdmin(userId: number, db: DB = prisma) {
    const grant = await db.platformRoleGrant.findFirst({ where: { userId, role: "SUPER_ADMIN", state: true, revokedAt: null } });
    if (!grant || !await db.user.findFirst({ where: { id: userId, state: true }, select: { id: true } })) throw new CommerceError("Acceso exclusivo de administración.", 403);
}
export async function requireCommercialBusiness(userId: number, businessId: number, db: DB = prisma) {
    const business = await db.business.findFirst({ where: { id: businessId, ownerId: userId, state: true, AND: [commerceBusinessWhere()], OR: [{ pilotAccess: true }, { authorizations: { some: authorizationGrantWhere(userId) } }] } });
    if (!business) throw new CommerceError("Este negocio no tiene autorización y suscripción vigentes.", 403);
    return business;
}
export async function commerceCapabilities(userId: number): Promise<CommerceCapabilities> {
    const [admin, businesses] = await Promise.all([
        prisma.platformRoleGrant.findFirst({ where: { userId, role: "SUPER_ADMIN", state: true, revokedAt: null }, select: { id: true } }),
        prisma.business.findMany({ where: { ownerId: userId, state: true, OR: [{ pilotAccess: true }, { authorizations: { some: authorizationGrantWhere(userId) } }] }, select: { id: true } })
    ]);
    return { superAdmin: !!admin, owner: businesses.length > 0, authorizedBusinessIds: businesses.map(row => row.id) };
}
function text(value: unknown, name: string, max = 100): string {
    if (typeof value !== "string" || !value.trim() || value.trim().length > max) throw new CommerceError(`Revisa ${name}.`);
    return value.trim();
}
function id(value: unknown): number { if (!positiveId(value)) throw new CommerceError("Identificador inválido."); return value; }
function instant(value: unknown) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(+new Date(value))) throw new CommerceError("Fecha inválida. Incluye zona horaria.");
    const day = new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
    if (day.toISOString().slice(0, 10) !== value.slice(0, 10)) throw new CommerceError("Fecha inválida.");
    return new Date(value);
}
// Decimal evita los errores de redondeo que puede tener un número normal al manejar dinero.
function money(value: unknown) { if (typeof value !== "string" || !/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/.test(value) || new Prisma.Decimal(value).lte(0)) throw new CommerceError("El importe debe ser positivo con hasta dos decimales."); return new Prisma.Decimal(value); }
function currency(value: unknown) { if (typeof value !== "string" || !/^[A-Z]{3}$/.test(value)) throw new CommerceError("Usa una moneda ISO de tres letras."); return value; }
export function serializeCommerce<T>(value: T): unknown { return JSON.parse(JSON.stringify(value)); }
export async function applyCommerceAction(actorId: number, input: AdminCommerceAction) {
    // La base procesa estos cambios de uno en uno para evitar aplicar un pago dos veces.
    // Al cambiar un negocio, también usamos el bloqueo de sus reservas para evitar cruces entre ambas acciones.
    return prisma.$transaction(async db => {
        await db.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(67203, 1)`;
        await requireSuperAdmin(actorId, db);
        let targetId = 0; let result: unknown; let before: unknown = null;
        const action = input?.action;
        if (action === "plan") {
            if (!Number.isInteger(input.intervalMonths) || input.intervalMonths < 1 || input.intervalMonths > 12) throw new CommerceError("El período admite de 1 a 12 meses.");
            const plan = await db.plan.create({ data: { name: text(input.name, "nombre"), amount: money(input.amount), currency: currency(input.currency), intervalMonths: input.intervalMonths } }); result = plan; targetId = plan.id;
        } else if (action === "payment") {
            if ((input.requestId === undefined) === (input.businessId === undefined)) throw new CommerceError("Selecciona una solicitud o un negocio.");
            const data = { requestId: input.requestId === undefined ? null : id(input.requestId), businessId: input.businessId === undefined ? null : id(input.businessId), amount: money(input.amount), currency: currency(input.currency), method: text(input.method, "método", 50), reference: text(input.reference, "referencia", 150), paidAt: instant(input.paidAt), idempotencyKey: text(input.idempotencyKey, "clave de operación", 100) };
            if (data.paidAt > new Date()) throw new CommerceError("El pago no puede tener fecha futura.");
            const existing = await db.manualPayment.findUnique({ where: { idempotencyKey: data.idempotencyKey } });
            // Si se reenvía el mismo pago, devolvemos el anterior. Una clave repetida con otros datos se rechaza.
            if (existing) {
                if (existing.requestId !== data.requestId || existing.businessId !== data.businessId || !existing.amount.eq(data.amount) || existing.currency !== data.currency || existing.method !== data.method || existing.reference !== data.reference || +existing.paidAt !== +data.paidAt) throw new CommerceError("La clave ya corresponde a otro pago.", 409);
                return serializeCommerce(existing);
            }
            if (data.requestId && !await db.ownerActivationRequest.findFirst({ where: { id: data.requestId, state: true, status: "PENDING" } })) throw new CommerceError("Solicitud no disponible.", 404);
            if (data.businessId && !await db.business.findFirst({ where: { id: data.businessId, state: true } })) throw new CommerceError("Negocio no disponible.", 404);
            const payment = await db.manualPayment.create({ data: { ...data, recordedBy: actorId } }); result = payment; targetId = payment.id;
        // Registrar un pago no significa comprobarlo: TI debe verificarlo en una acción separada.
        } else if (action === "verifyPayment") {
            const payment = await db.manualPayment.findFirst({ where: { id: id(input.paymentId), state: true } });
            if (!payment) throw new CommerceError("Pago no encontrado.", 404);
            if (payment.status === "VERIFIED") return serializeCommerce(payment);
            before = payment;
            if (payment.status !== "PENDING") throw new CommerceError("El pago no se puede verificar.", 409);
            result = await db.manualPayment.update({ where: { id: payment.id }, data: { status: "VERIFIED", verifiedAt: new Date(), verifiedBy: actorId } }); targetId = payment.id;
        } else if (action === "activate") {
            if ((input.requestId === undefined) === (input.businessId === undefined)) throw new CommerceError("Selecciona una solicitud o un negocio.");
            const payment = await db.manualPayment.findFirst({ where: { id: id(input.paymentId), state: true, status: "VERIFIED", appliedAt: null } });
            const plan = await db.plan.findFirst({ where: { id: id(input.planId), state: true } });
            const start = instant(input.periodStart), end = instant(input.periodEnd);
            // Sumamos meses de calendario, no bloques de 30 días. Si el mes es más corto, usamos su último día.
            const expectedEnd = new Date(start);
            const day = start.getUTCDate(); expectedEnd.setUTCDate(1);
            expectedEnd.setUTCMonth(expectedEnd.getUTCMonth() + (plan?.intervalMonths ?? 0));
            const lastDay = new Date(Date.UTC(expectedEnd.getUTCFullYear(), expectedEnd.getUTCMonth() + 1, 0)).getUTCDate();
            expectedEnd.setUTCDate(Math.min(day, lastDay));
            if (!payment || !plan || !payment.amount.eq(plan.amount) || payment.currency !== plan.currency || end <= new Date() || end <= start || +end !== +expectedEnd) throw new CommerceError("Verifica pago, plan, moneda y período completo.", 409);
            let businessId: number; let ownerId: number; let effectiveStart = start;
            if (input.requestId !== undefined) {
                const request = await db.ownerActivationRequest.findFirst({ where: { id: id(input.requestId), state: true, status: "PENDING" } });
                if (!request || payment.requestId !== request.id || payment.businessId !== null) throw new CommerceError("El pago no corresponde a esta solicitud.", 409);
                before = request; ownerId = request.userId;
                if (!await db.user.findFirst({ where: { id: ownerId, state: true } })) throw new CommerceError("La cuenta no está activa.", 409);
                await db.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(67202, ${ownerId}::int)`;
                const business = await db.business.create({ data: { name: request.name, description: request.description, cantonCode: request.cantonCode, ownerId, pilotAccess: false, createdAt: new Date() } }); businessId = business.id;
                await db.ownerActivationRequest.update({ where: { id: request.id }, data: { status: "APPROVED", businessId, reviewedAt: new Date(), reviewedBy: actorId } });
            } else {
                const business = await db.business.findFirst({ where: { id: id(input.businessId), state: true } });
                if (!business?.ownerId || payment.businessId !== business.id || payment.requestId !== null) throw new CommerceError("El pago no corresponde a este negocio.", 409);
                businessId = business.id; ownerId = business.ownerId;
                await db.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(67202, ${ownerId}::int)`;
                const old = await db.subscription.findUnique({ where: { businessId } });
                before = old;
                if (old && old.periodEnd > start) throw new CommerceError("El período no puede superponerse con el anterior.", 409);
                if (old && old.status === "ACTIVE" && old.periodEnd > new Date()) {
                    if (+old.periodEnd !== +start || old.planId !== plan.id || !old.amount.eq(plan.amount) || old.currency !== plan.currency) throw new CommerceError("Una renovación anticipada debe continuar el mismo plan sin interrupciones.", 409);
                    // Una renovación anticipada alarga el período actual sin quitar los días que ya estaban pagados.
                    effectiveStart = old.periodStart;
                }
            }
            await db.business.update({ where: { id: businessId }, data: { pilotAccess: false } });
            await db.ownerAuthorization.upsert({ where: { userId_businessId: { userId: ownerId, businessId } }, create: { userId: ownerId, businessId, grantedBy: actorId }, update: { state: true, revokedAt: null, grantedAt: new Date(), grantedBy: actorId } });
            result = await db.subscription.upsert({ where: { businessId }, create: { businessId, planId: plan.id, amount: plan.amount, currency: plan.currency, intervalMonths: plan.intervalMonths, periodStart: effectiveStart, periodEnd: end }, update: { state: true, status: "ACTIVE", planId: plan.id, amount: plan.amount, currency: plan.currency, intervalMonths: plan.intervalMonths, periodStart: effectiveStart, periodEnd: end } });
            // El pago queda usado dentro de la misma operación: no puede activar dos negocios.
            await db.manualPayment.update({ where: { id: payment.id }, data: { appliedAt: new Date() } }); targetId = businessId;
        } else if (action === "suspend" || action === "cancel" || action === "revokeOwner" || action === "resume") {
            const reason = text(input.reason, "motivo", 500);
            const business = await db.business.findFirst({ where: { id: id(input.businessId), state: true } });
            if (!business?.ownerId) throw new CommerceError("Negocio no encontrado.", 404);
            await db.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(67202, ${business.ownerId}::int)`;
            before = { pilotAccess: business.pilotAccess, subscription: await db.subscription.findUnique({ where: { businessId: business.id } }), authorizations: await db.ownerAuthorization.findMany({ where: { businessId: business.id } }) };
            await db.business.update({ where: { id: business.id }, data: { pilotAccess: false } });
            // Reanudar no regala tiempo ni devuelve un permiso revocado; solo reactiva un período pagado válido.
            if (action === "resume") {
                if (!await db.ownerAuthorization.findFirst({ where: { businessId: business.id, userId: business.ownerId, state: true, revokedAt: null } })) throw new CommerceError("La autorización del owner debe estar vigente.", 409);
                if (!(await db.subscription.updateMany({ where: { businessId: business.id, state: true, status: "SUSPENDED", periodStart: { lte: new Date() }, periodEnd: { gt: new Date() } }, data: { status: "ACTIVE" } })).count) throw new CommerceError("Solo se puede reanudar una suscripción suspendida cuyo período pagado siga vigente.", 409);
            }
            else if (action === "revokeOwner") await db.ownerAuthorization.updateMany({ where: { businessId: business.id, state: true }, data: { state: false, revokedAt: new Date() } });
            else if (!(await db.subscription.updateMany({ where: { businessId: business.id, state: true }, data: { status: action === "suspend" ? "SUSPENDED" : "CANCELLED" } })).count) throw new CommerceError("Suscripción no encontrada.", 404);
            targetId = business.id; result = { businessId: business.id, action, reason };
        } else throw new CommerceError("Acción comercial inválida.");
        // Guardamos quién hizo el cambio y los datos anteriores. Si algo falla, se deshace toda la operación.
        await db.commercialAudit.create({ data: { actorId, action, targetType: action === "plan" ? "PLAN" : action === "payment" || action === "verifyPayment" ? "PAYMENT" : "BUSINESS", targetId, detail: serializeCommerce({ before, after: result, ...(action === "activate" ? { paymentId: input.paymentId, planId: input.planId } : {}) }) as Prisma.InputJsonValue } });
        return serializeCommerce(result);
    }, { maxWait: 10000, timeout: 15000 });
}

/** MRR/ARR muestran el valor actual. Los filtros de fecha solo cambian los cobros y el conteo de reservas. */
export async function adminCommerceOverview(params = new URLSearchParams(), now = new Date()) {
    const parseDay = (key: string) => {
        const value = params.get(key);
        if (value === null) return undefined;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new CommerceError("Usa fechas ISO AAAA-MM-DD.");
        const date = new Date(`${value}T00:00:00.000Z`);
        if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== value) throw new CommerceError("Rango de fechas inválido.");
        return date;
    };
    const from = parseDay("from"), to = parseDay("to");
    if (from && to && from >= to) throw new CommerceError("El final del rango debe ser posterior al inicio.");
    const range = { ...(from ? { gte: from } : {}), ...(to ? { lt: to } : {}) };
    const renewBefore = new Date(+now + 7 * 86400000);
    const [users, businesses, activeBusinesses, authorizations, reservations, pendingRequests, pendingPayments, expiredSubscriptions, upcomingRenewals,
        requests, plans, payments, subscriptions, requestTotal, planTotal, paymentTotal, subscriptionTotal, businessRows, userRows, owners, audits, ownerTotal, auditTotal, recurringRows, collectedRows] = await Promise.all([
        prisma.user.count({ where: { state: true } }),
        prisma.business.count({ where: { state: true } }),
        prisma.business.count({ where: { state: true, owner: { state: true }, AND: [commerceBusinessWhere(now)] } }),
        prisma.ownerAuthorization.findMany({ where: { state: true, revokedAt: null }, select: { userId: true }, distinct: ["userId"] }),
        prisma.appointment.count({ where: { state: true, ...(from || to ? { dueDate: range } : {}) } }),
        prisma.ownerActivationRequest.count({ where: { state: true, status: "PENDING" } }),
        prisma.manualPayment.count({ where: { state: true, status: "PENDING" } }),
        prisma.subscription.count({ where: { state: true, status: "ACTIVE", periodEnd: { lte: now } } }),
        prisma.subscription.count({ where: { state: true, status: "ACTIVE", periodEnd: { gt: now, lte: renewBefore } } }),
        prisma.ownerActivationRequest.findMany({ where: { state: true }, orderBy: { id: "desc" }, take: 50 }),
        prisma.plan.findMany({ where: { state: true }, orderBy: { id: "desc" }, take: 50 }),
        prisma.manualPayment.findMany({ where: { state: true }, orderBy: { id: "desc" }, take: 50 }),
        prisma.subscription.findMany({ where: { state: true }, orderBy: { id: "desc" }, take: 50 }),
        prisma.ownerActivationRequest.count({ where: { state: true } }), prisma.plan.count({ where: { state: true } }),
        prisma.manualPayment.count({ where: { state: true } }), prisma.subscription.count({ where: { state: true } }),
        prisma.business.findMany({ where: { state: true }, select: { id: true, name: true, ownerId: true, pilotAccess: true, state: true }, orderBy: { id: "desc" }, take: 50 }),
        prisma.user.findMany({ where: { state: true }, select: { id: true, name: true, last_name: true, state: true }, orderBy: { id: "desc" }, take: 50 }),
        prisma.ownerAuthorization.findMany({ where: { state: true }, select: { userId: true, businessId: true, state: true, revokedAt: true }, orderBy: { id: "desc" }, take: 50 }),
        prisma.commercialAudit.findMany({ where: { state: true }, select: { id: true, actorId: true, action: true, targetType: true, targetId: true, createdAt: true }, orderBy: { id: "desc" }, take: 50 }),
        prisma.ownerAuthorization.count({ where: { state: true } }), prisma.commercialAudit.count({ where: { state: true } }),
        prisma.subscription.findMany({ where: { state: true, status: "ACTIVE", periodStart: { lte: now }, periodEnd: { gt: now }, business: { state: true, owner: { state: true }, authorizations: { some: authorizationGrantWhere() } } }, select: { currency: true, amount: true, intervalMonths: true } }),
        prisma.manualPayment.groupBy({ by: ["currency"], where: { state: true, status: "VERIFIED", ...(from || to ? { paidAt: range } : {}) }, _sum: { amount: true } })
    ]);
    const trendStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
    // Enviamos fechas UTC como texto para que la zona horaria del servidor no cambie los límites.
    const cashTrend = await prisma.$queryRaw<{ month: string; currency: string; collected: string }[]>`
        SELECT to_char(date_trunc('month', "paidAt"), 'YYYY-MM') AS month,
               currency, sum(amount)::text AS collected
        FROM manual_payments
        WHERE state = true AND status = 'VERIFIED' AND "paidAt" >= ${trendStart.toISOString()}::timestamp AND "paidAt" < ${now.toISOString()}::timestamp
        GROUP BY date_trunc('month', "paidAt"), currency
        ORDER BY date_trunc('month', "paidAt"), currency
    `;
    // Nunca sumamos colones con dólares. MRR es el importe mensual; ARR es ese importe multiplicado por 12.
    const currencies = new Map<string, { mrr: Prisma.Decimal; collected: Prisma.Decimal }>();
    for (const row of recurringRows) {
        const entry = currencies.get(row.currency) ?? { mrr: new Prisma.Decimal(0), collected: new Prisma.Decimal(0) };
        entry.mrr = entry.mrr.plus(row.amount.div(row.intervalMonths)); currencies.set(row.currency, entry);
    }
    for (const row of collectedRows) {
        const entry = currencies.get(row.currency) ?? { mrr: new Prisma.Decimal(0), collected: new Prisma.Decimal(0) };
        entry.collected = row._sum.amount ?? new Prisma.Decimal(0); currencies.set(row.currency, entry);
    }
    return serializeCommerce({
        counts: { users, businesses, activeBusinesses, authorizedOwners: authorizations.length, reservations, pendingRequests, pendingPayments, expiredSubscriptions, upcomingRenewals },
        recurring: [...currencies.entries()].map(([currency, value]) => ({ currency, mrr: value.mrr.toFixed(2), arr: value.mrr.mul(12).toFixed(2), collected: value.collected.toFixed(2) })),
        cashTrend, methodology: msg("MRR y ARR son una fotografía de suscripciones vigentes. Cobros: pagos manuales verificados por fecha de pago; tendencia de los últimos seis meses UTC sobre todos los registros, sin combinar monedas. Fechas históricas desconocidas no generan crecimiento estimado."),
        requests, plans, payments, subscriptions, businesses: businessRows, users: userRows, owners, audits,
        totals: { requests: requestTotal, plans: planTotal, payments: paymentTotal, subscriptions: subscriptionTotal, businesses, users, owners: ownerTotal, audits: auditTotal }, generatedAt: now.toISOString()
    });
}
