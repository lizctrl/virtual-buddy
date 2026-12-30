import { ownerAuthorizationWhere, requireCommercialBusiness } from "@/app/lib/commerce";
import { apiEndpoint } from "@/app/lib/api/endpoint";
import { NextRequest } from "next/server";
import { parseDateRanges } from "@/app/lib/api/ranges";
import { ApiResponse } from "@/app/lib/api/responses";
import { getCurrentUser } from "@/app/lib/auth";
import { lockCalendar } from "@/app/lib/booking";
import { calendarInstant, defaultDuration, parseDay } from "@/app/lib/calendar";
import { mergeRanges, subtractRanges } from "@/app/lib/block-ranges";
import { overlappingAppointments, overlappingSlots } from "@/app/lib/calendar-conflicts";
import { prisma } from "@/app/lib/db";

function positiveId(value: unknown) {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 && id <= 2_147_483_647 ? id : null;
}

async function calendarAccess(request: NextRequest) {
    const user = await getCurrentUser();
    if (!user) {
        return { response: Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 }) };
    }
    const businessId = positiveId(request.nextUrl.searchParams.get("businessId"));
    if (!businessId) {
        return { response: Response.json(ApiResponse.invalidParameter("Negocio inválido."), { status: 400 }) };
    }
    const business = await prisma.business.findFirst({
        where: { id: businessId, ...ownerAuthorizationWhere(user.id) },
        select: { id: true }
    });
    if (!business) {
        return { response: Response.json(ApiResponse.notFound("Negocio no encontrado."), { status: 404 }) };
    }
    return { businessId, ownerId: user.id };
}

async function handleGET(request: NextRequest) {
    const access = await calendarAccess(request);
    if (access.response) return access.response;
    const { searchParams } = request.nextUrl;
    const range = parseDateRanges(searchParams, "from", "to");
    if (!range.success) {
        return Response.json(ApiResponse.invalidRange(range.error), { status: 400 });
    }
    const blocks = await prisma.scheduleBlock.findMany({
        where: {
            businessId: access.businessId,
            state: true,
            startsAt: range.to ? { lt: range.to } : undefined,
            endsAt: range.from || !range.to ? { gt: range.from ?? new Date() } : undefined
        },
        orderBy: { startsAt: "asc" }
    });
    return Response.json(ApiResponse.success("Bloqueos del calendario.", { blocks }));
}

function parseLocalTime(value: unknown) {
    if (typeof value !== "string") return null;
    const [day, time] = value.split("T");
    if (!parseDay(day) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time ?? "") || value !== `${day}T${time}`) {
        return null;
    }
    return calendarInstant(day, time);
}

async function handlePOST(request: NextRequest) {
    const access = await calendarAccess(request);
    if (access.response) return access.response;
    const data = await request.json().catch(() => null);
    const reason = typeof data?.reason === "string" ? data.reason.trim() : "";
    if (reason.length > 100 || (data?.reason != null && typeof data.reason !== "string")) {
        return Response.json(ApiResponse.invalidParameter("El motivo admite hasta 100 caracteres."), { status: 400 });
    }
    if (data?.blocks !== undefined) return saveBlocks(access, data, reason);
    const startsAt = parseLocalTime(data?.startsAt);
    const endsAt = parseLocalTime(data?.endsAt);
    if (!startsAt || !endsAt || endsAt <= startsAt || endsAt <= new Date()) {
        return Response.json(ApiResponse.invalidParameter("El bloqueo debe terminar después de su inicio y de la hora actual."), { status: 400 });
    }

    const block = await prisma.$transaction(async tx => {
        await lockCalendar(tx, access.businessId);
        await requireCommercialBusiness(access.ownerId, access.businessId, tx);
        const existing = await tx.scheduleBlock.findFirst({
            where: { businessId: access.businessId, startsAt, endsAt, state: true }
        });
        if (existing) return reason && reason !== existing.reason
            ? tx.scheduleBlock.update({ where: { id: existing.id }, data: { reason } }) : existing;
        return tx.scheduleBlock.create({
            data: { businessId: access.businessId, startsAt, endsAt, reason: reason || null }
        });
    });
    return Response.json(ApiResponse.success("Horario bloqueado.", { block }), { status: 201 });
}

const maxBlocks = 400;

/**
 * Saves a whole selection at once. Time already blocked is skipped, so nothing is duplicated.
 * Existing appointments are never cancelled: the owner has to accept them with `keepReservations`.
 */
async function saveBlocks(access: { businessId: number; ownerId: number }, data: Record<string, unknown>, reason: string) {
    const { businessId, ownerId } = access;
    const now = new Date();
    const list: unknown[] = Array.isArray(data.blocks) ? data.blocks : [];
    const parsed = list.map(item => {
        const row = item as { startsAt?: unknown; endsAt?: unknown } | null;
        const startsAt = parseLocalTime(row?.startsAt), endsAt = parseLocalTime(row?.endsAt);
        return startsAt && endsAt && endsAt > startsAt && endsAt > now ? { start: +startsAt, end: +endsAt } : null;
    });
    if (!parsed.length || parsed.length > maxBlocks || parsed.includes(null) ||
        [data.dryRun, data.keepReservations].some(value => value !== undefined && typeof value !== "boolean")) {
        return Response.json(ApiResponse.invalidParameter(`Envía entre 1 y ${maxBlocks} períodos futuros, con inicio y fin válidos.`), { status: 400 });
    }
    const wanted = mergeRanges(parsed.filter(range => range !== null));
    const from = new Date(wanted[0].start), to = new Date(wanted[wanted.length - 1].end);

    return prisma.$transaction(async tx => {
        await lockCalendar(tx, businessId);
        await requireCommercialBusiness(ownerId, businessId, tx);
        const [existing, appointments] = await Promise.all([
            tx.scheduleBlock.findMany({ where: { businessId, ...overlappingSlots(from, to) }, select: { startsAt: true, endsAt: true } }),
            tx.appointment.findMany({
                where: { ...overlappingAppointments(from, to), service: { catalog: { businessId } } },
                select: { dueDate: true, endsAt: true }, orderBy: { dueDate: "asc" }
            })
        ]);
        const pieces = subtractRanges(wanted, existing.map(block => ({ start: +block.startsAt, end: +block.endsAt })));
        const reservations = appointments.filter(row => {
            const end = +(row.endsAt ?? new Date(+row.dueDate + defaultDuration * 60_000));
            return end > +now && pieces.some(piece => +row.dueDate < piece.end && end > piece.start);
        });
        const summary = { reservations: reservations.length, firstReservations: reservations.slice(0, 5).map(row => row.dueDate) };
        if (data.dryRun) return Response.json(ApiResponse.success("Revisión de los bloqueos.", { blocks: [], ...summary }));
        if (reservations.length && !data.keepReservations) {
            return Response.json(ApiResponse.error(reservations.length === 1 ? "Hay una cita dentro de ese tiempo. Revísala antes de bloquear."
                : `Hay ${reservations.length} citas dentro de ese tiempo. Revísalas antes de bloquear.`), { status: 409 });
        }
        const blocks = await tx.scheduleBlock.createManyAndReturn({
            data: pieces.map(piece => ({ businessId, startsAt: new Date(piece.start), endsAt: new Date(piece.end), reason: reason || null }))
        });
        return Response.json(ApiResponse.success("Bloqueos guardados.", { blocks, ...summary }), { status: 201 });
    }, { timeout: 15_000 });
}

async function handleDELETE(request: NextRequest) {
    const access = await calendarAccess(request);
    if (access.response) return access.response;
    // `ids` undoes a whole selection; `id` removes one block.
    const { searchParams } = request.nextUrl;
    const ids = (searchParams.get("ids")?.split(",") ?? [searchParams.get("id")]).map(positiveId).filter(id => id !== null);
    if (!ids.length || ids.length > maxBlocks * 2 || ids.length !== (searchParams.get("ids")?.split(",").length ?? 1)) {
        return Response.json(ApiResponse.invalidParameter("Bloqueo inválido."), { status: 400 });
    }

    const { count } = await prisma.$transaction(async tx => {
        await lockCalendar(tx, access.businessId);
        await requireCommercialBusiness(access.ownerId, access.businessId, tx);
        return tx.scheduleBlock.updateMany({
            where: { id: { in: ids }, businessId: access.businessId, state: true }, data: { state: false }
        });
    });
    if (!count) return Response.json(ApiResponse.notFound("Bloqueo no encontrado."), { status: 404 });
    return Response.json(ApiResponse.success("Bloqueo eliminado.", null));
}

export const GET = apiEndpoint(handleGET, "schedule-block", "GET");
export const POST = apiEndpoint(handlePOST, "schedule-block", "POST");
export const DELETE = apiEndpoint(handleDELETE, "schedule-block", "DELETE");
