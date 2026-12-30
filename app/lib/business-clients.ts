import type { Prisma } from "@prisma/client";
import type { ExternalClient } from "@prisma/client";
import { phoneDigits, plainName, validEmail } from "@/app/lib/appointment-client";
import { consumeRateLimit, ratePolicies, rateTestBypass } from "@/app/lib/api/rate-limit";

type DB = Prisma.TransactionClient;

/** Cuentas que el negocio ya conoce: tienen citas con él o las bloqueó. */
export const knownClient = (businessId: number): Prisma.UserWhereInput => ({ state: true, OR: [
    { appointments: { some: { state: true, service: { catalog: { businessId } } } } },
    { moderations: { some: { state: true, businessId } } }
] });

export const isBanned = async (db: DB, businessId: number, userId: number) =>
    await db.moderation.count({ where: { userId, businessId, status: "banned", state: true } }) > 0;

/** Correo completo y exacto, nunca una parte: así no se pueden recorrer las cuentas. Cuenta contra un límite propio. */
export async function limitClientLookup(ownerId: number) {
    if (rateTestBypass()) return null;
    const result = await consumeRateLimit(ratePolicies.clientLookup, `account:${ownerId}`);
    return result.allowed ? null : result;
}
export const findAccountByEmail = (db: DB, email: string, ownerId: number) => db.user.findFirst({
    where: { email: email.trim().toLowerCase(), state: true, id: { not: ownerId } }, select: { id: true, name: true, last_name: true, email: true }
});

export interface NewExternal { name: string; phone: string | null; email: string | null }
/** null: los datos no son válidos. */
export function parseExternal(value: Record<string, unknown>): NewExternal | null {
    const text = (field: unknown) => field === undefined || field === null ? "" : typeof field === "string" ? field.replace(/\s+/g, " ").trim() : null;
    const name = text(value.name), phone = text(value.phone), email = text(value.email)?.toLowerCase();
    if (!name || name.length > 100 || phone === null || phone.length > 50 || (phone && !/^[+\d][\d\s().-]*$/.test(phone)) || (phone && phoneDigits(phone).length < 7) ||
        email === undefined || (email && !validEmail(email))) return null;
    return { name, phone: phone || null, email: email || null };
}

/** El mismo nombre con el mismo teléfono o correo es la misma persona. Un nombre solo, no: puede haber dos. */
export const sameExternal = (rows: ExternalClient[], { name, phone, email }: NewExternal) => rows.find(row => plainName(row.name) === plainName(name) &&
    ((!!phone && phoneDigits(row.phone) === phoneDigits(phone)) || (!!email && row.email === email)));
