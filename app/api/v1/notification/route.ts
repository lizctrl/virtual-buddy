import { apiEndpoint } from "@/app/lib/api/endpoint";
/// api/notification?scope=personal|business&businessId=&kind=&unread=true&archived=true&search=&summary=true&appointment=true&page=1&limit=10&sortBy=&sortOrder=&title=&content=&createTimeFrom=&createTimeTo=&excludedCreateTime=&state=true&idFrom=&idTo=&excludedIds=&sortBy=&sortOrder=

import { parseBoolean } from "@/app/lib/api/boolean";
import { parsePagination } from "@/app/lib/api/pagination";
import { parseDateRanges, parseRanges } from "@/app/lib/api/ranges";
import { positiveId } from "@/app/lib/api/input";
import { ApiResponse } from "@/app/lib/api/responses";
import { parseSorting } from "@/app/lib/api/sorting";
import { getCurrentUser } from "@/app/lib/auth";
import { visibleAppointments } from "@/app/lib/booking";
import { ownerAuthorizationWhere } from "@/app/lib/commerce";
import { prisma } from "@/app/lib/db";
import { kindTitles, notificationKinds, notificationScopes, searchWords, plainText, type NotificationKind, type NotificationScope } from "@/app/lib/notifications";
import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

const visible = (userId: number): Prisma.NotificationWhereInput => ({ appointment: { state: true, ...visibleAppointments(userId) } });
/** Sin fila, el aviso está sin leer y en la bandeja. */
const marked = (userId: number, field: "readAt" | "archivedAt"): Prisma.NotificationWhereInput =>
    ({ states: { some: { userId, state: true, [field]: { not: null } } } });
/** Cada aviso cae en un solo contexto: la cita propia es personal aunque el negocio también sea suyo. */
const scoped = (userId: number, scope: NotificationScope): Prisma.NotificationWhereInput =>
    ({ appointment: scope === "personal" ? { userId } : { OR: [{ userId: null }, { userId: { not: userId } }], service: { catalog: { business: { ownerId: userId } } } } });
const byKind = (kind: NotificationKind): Prisma.NotificationWhereInput => {
    const match = (title: string) => ({ title: { equals: title, mode: "insensitive" as const } });
    return kind === "other" ? { NOT: { OR: Object.values(kindTitles).flat().map(match) } } : { OR: kindTitles[kind].map(match) };
};

/** Cuántos avisos de la bandeja faltan por leer. Una reserva propia en el negocio propio cuenta en ambos. */
async function unreadCounts(userId: number) {
    const pending = { AND: [visible(userId), { NOT: marked(userId, "readAt") }, { NOT: marked(userId, "archivedAt") }] };
    const [total, personal, business] = await Promise.all([
        prisma.notification.count({ where: pending }),
        ...notificationScopes.map(scope => prisma.notification.count({ where: { AND: [pending, scoped(userId, scope)] } }))
    ]);
    return { total, personal, business };
}

/** Los negocios que aparecen en los avisos de esta persona, para el filtro. */
async function noticeBusinesses(userId: number) {
    const withNotices = { state: true, notifications: { some: {} } };
    const [businesses, mine, manages, newest] = await Promise.all([
        prisma.business.findMany({
            where: { catalogs: { some: { services: { some: { appointments: { some: { ...withNotices, ...visibleAppointments(userId) } } } } } } },
            select: { id: true, name: true, ownerId: true }, orderBy: { name: "asc" }
        }),
        prisma.business.findMany({
            where: { catalogs: { some: { services: { some: { appointments: { some: { ...withNotices, userId } } } } } } }, select: { id: true }
        }),
        prisma.business.count({ where: ownerAuthorizationWhere(userId) }),
        prisma.notification.aggregate({ where: visible(userId), _max: { id: true } })
    ]);
    const booked = new Set(mine.map(business => business.id));
    return { manages: manages > 0, newestId: newest._max.id, businesses: businesses.map(({ id, name, ownerId }) => ({ id, name, business: ownerId === userId, personal: booked.has(id) })) };
}

/** Cada palabra debe estar en el cliente, el servicio, el negocio o el tipo de aviso, sin importar tildes. Solo mira lo que esta persona ya puede ver. */
async function matching(userId: number, search: string): Promise<Prisma.NotificationWhereInput[]> {
    const words = searchWords(search);
    if (!words.length) return [];
    const appointments = { some: { state: true, ...visibleAppointments(userId) } };
    const [people, external, services] = await Promise.all([
        prisma.user.findMany({ where: { appointments }, select: { id: true, name: true, last_name: true } }),
        prisma.externalClient.findMany({ where: { appointments }, select: { id: true, name: true } }),
        prisma.service.findMany({ where: { appointments }, select: { id: true, name: true, catalog: { select: { business: { select: { name: true } } } } } })
    ]);
    return words.map(word => ({ OR: [
        { appointment: { userId: { in: people.filter(person => plainText(`${person.name} ${person.last_name}`).includes(word)).map(person => person.id) } } },
        { appointment: { externalClientId: { in: external.filter(person => plainText(person.name).includes(word)).map(person => person.id) } } },
        { appointment: { serviceId: { in: services.filter(service => plainText(`${service.name} ${service.catalog.business.name}`).includes(word)).map(service => service.id) } } },
        ...(Object.keys(kindTitles) as (keyof typeof kindTitles)[]).filter(kind => plainText(notificationKinds[kind]).includes(word)).map(byKind)
    ] }));
}

async function handleGET(req: NextRequest) {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
        return NextResponse.json(
            ApiResponse.unauthenticated("User not authenticated"),
            { status: 401 }
        );
    }
    const { searchParams } = req.nextUrl;

    // Pagination
    const paginationResult = parsePagination(searchParams);
    if (!paginationResult.success) {
        return NextResponse.json(
            ApiResponse.invalidPagination(paginationResult.error),
            { status: 400 }
        );
    }

    // Filters
    const appointmentResult = parseBoolean(searchParams, "appointment");
    if (!appointmentResult.success) {
        return NextResponse.json(
            ApiResponse.invalidParameter(appointmentResult.error),
            { status: 400 }
        );
    }

    const appointment = appointmentResult.value ?? false;

    const flags: Record<string, boolean> = {};
    for (const field of ["unread", "archived", "summary"]) {
        const result = parseBoolean(searchParams, field);
        if (!result.success) return NextResponse.json(ApiResponse.invalidParameter(result.error), { status: 400 });
        flags[field] = result.value ?? false;
    }
    const scope = searchParams.get("scope") as NotificationScope | null;
    const kind = searchParams.get("kind") as NotificationKind | null;
    const businessIdParam = searchParams.get("businessId");
    const search = searchParams.get("search") ?? "";
    if ((scope !== null && !notificationScopes.includes(scope)) || (kind !== null && !Object.hasOwn(notificationKinds, kind)) ||
        (businessIdParam !== null && !positiveId(Number(businessIdParam))) || search.length > 100) {
        return NextResponse.json(ApiResponse.invalidParameter("Revisa los filtros de tus notificaciones."), { status: 400 });
    }

    const userIdParam = searchParams.get("userId")?.trim() || null;
    const userId = userIdParam ? Number(userIdParam) : null;
    if (userId !== null && (!Number.isInteger(userId) || userId <= 0)) {
        return NextResponse.json(
            ApiResponse.invalidParameter("Invalid userId parameter"),
            { status: 400 }
        );
    }

    const ownerIdParam = searchParams.get("ownerId")?.trim() || null;
    const ownerId = ownerIdParam ? Number(ownerIdParam) : null;
    if (ownerId !== null && (!Number.isInteger(ownerId) || ownerId <= 0)) {
        return NextResponse.json(
            ApiResponse.invalidParameter("Invalid ownerId parameter"),
            { status: 400 }
        );
    }

    const idResult = parseRanges(searchParams);
    if (!idResult.success) {
        return NextResponse.json(
            ApiResponse.invalidRange(idResult.error),
            { status: 400 }
        );
    }

    const dateResult = parseDateRanges(searchParams, "createTimeFrom", "createTimeTo", "excludedCreateTime");
    if (!dateResult.success) {
        return NextResponse.json(
            ApiResponse.invalidRange(dateResult.error),
            { status: 400 }
        );
    }

    // Sorting
    const allowedSortFields = ["id", "createTime", "title", "content", "appointmentId"] as const;
    const sortingResult = parseSorting(searchParams, allowedSortFields);
    if (!sortingResult.success) {
        return NextResponse.json(
            ApiResponse.invalidSorting(sortingResult.error),
            { status: 400 }
        );
    }
    //Values 
    const { sortBy, sortOrder } = sortingResult;

    const { from: idFrom, to: idTo, excluded: excludedIds } = idResult;
    const { from: createTimeFrom, to: createTimeTo, excluded: excludedCreateTimes } = dateResult;


    const { page, limit, skip } = paginationResult;


    // Dynamic WHERE
    // Lo que se puede ver va siempre primero; cada filtro solo lo reduce.
    const archived = marked(currentUser.id, "archivedAt");
    const where: Prisma.NotificationWhereInput = { ...visible(currentUser.id), AND: [
        flags.archived ? archived : { NOT: archived },
        ...(flags.unread ? [{ NOT: marked(currentUser.id, "readAt") }] : []),
        ...(scope ? [scoped(currentUser.id, scope)] : []),
        ...(businessIdParam ? [{ appointment: { service: { catalog: { businessId: Number(businessIdParam) } } } }] : []),
        ...(kind ? [byKind(kind)] : []),
        ...await matching(currentUser.id, search)
    ] };


    if (idFrom !== null || idTo !== null || excludedIds.length > 0) {
        where.id = {
            ...(idFrom !== null && { gte: idFrom }),
            ...(idTo !== null && { lte: idTo }),
            ...(excludedIds.length > 0 && { notIn: excludedIds })
        };
    }
    if (createTimeFrom !== null || createTimeTo !== null || excludedCreateTimes.length > 0) {
        where.createTime = {
            ...(createTimeFrom !== null && { gte: createTimeFrom }),
            ...(createTimeTo !== null && { lte: createTimeTo }),
            ...(excludedCreateTimes.length > 0 && { notIn: excludedCreateTimes })
        };
    }

    if (userId !== null || ownerId !== null) {
        where.appointment = {
            state: true,
            ...visibleAppointments(currentUser.id),
            ...(userId !== null && { userId }),
            ...(ownerId !== null && {
                service: { catalog: { business: { ownerId } } }
            })
        };
    }

    const [rows, count, summary] = await Promise.all([
        prisma.notification.findMany({
            where,
            take: limit,
            skip,
            select: {
                id: true,
                createTime: true,
                title: true,
                content: true,
                appointmentId: true,
                states: { where: { userId: currentUser.id, state: true }, select: { readAt: true, archivedAt: true } },
                appointment: appointment ? {
                    select: {
                        id: true,
                        createdAt: true,
                        updatedAt: true,
                        userId: true,
                        serviceId: true,
                        status: true,
                        dueDate: true,
                        endsAt: true,
                        description: true,
                        venue: { select: { name: true } },
                        state: true,
                        user: { select: { name: true, last_name: true } },
                        externalClient: { select: { name: true } },
                        service: { select: {
                            name: true,
                            catalog: { select: { business: { select: { id: true, name: true, ownerId: true, coverColor: true, logoVersion: true } } } }
                        } }
                    }
                } : false
            },
            orderBy: [{ [sortBy]: sortOrder }, ...(sortBy === "id" ? [] : [{ id: "desc" as const }])]
        }),
        prisma.notification.count({
            where
        }),
        flags.summary ? Promise.all([unreadCounts(currentUser.id), noticeBusinesses(currentUser.id)]) : null
    ]);
    const notifications = rows.map(({ states: [mark], ...row }) => ({ ...row, read: Boolean(mark?.readAt), archived: Boolean(mark?.archivedAt) }));

    const totalPages = Math.ceil(count / limit);
    return NextResponse.json(ApiResponse.success("Notifications retrieved successfully",
        {
            notifications,
            ...(summary && { unread: summary[0], ...summary[1] }),
            pagination: {
                page,
                limit,
                totalPages,
                totalItems: count,
                itemsOnPage: notifications.length,
                hasPreviousPage: page > 1,
                hasNextPage: page < totalPages
            },
            filters: {
                idFrom,
                idTo,
                excludedIds,
                appointment
            },
            sort: {
                by: sortBy,
                order: sortOrder
            }
        }
    ));
}

/**
 * Marca avisos como leídos o archivados, solo para quien inicia sesión: ni el aviso ni su cita cambian.
 * `ids`, o `all` hasta el aviso más reciente que la persona tenía a la vista (`upToId`).
 */
async function handlePATCH(req: NextRequest) {
    const currentUser = await getCurrentUser();
    if (!currentUser) return NextResponse.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });
    const { ids, all, upToId, read, archived } = await req.json();
    const flag = (value: unknown) => value === undefined || typeof value === "boolean";
    const chosen = Array.isArray(ids) && ids.length > 0 && ids.length <= 1000 && ids.every(positiveId);
    if (!flag(read) || !flag(archived) || (read === undefined && archived === undefined) || (ids !== undefined && !chosen) ||
        (ids === undefined && (all !== true || !positiveId(upToId) || read !== true || archived !== undefined))) {
        return NextResponse.json(ApiResponse.invalidParameter("Revisa las notificaciones elegidas."), { status: 400 });
    }
    const userId = currentUser.id;
    const targets = await prisma.notification.findMany({
        where: chosen ? { ...visible(userId), id: { in: ids } }
            : { ...visible(userId), id: { lte: upToId }, AND: [{ NOT: marked(userId, "readAt") }, { NOT: marked(userId, "archivedAt") }] },
        select: { id: true }
    });
    if (chosen && !targets.length) return NextResponse.json(ApiResponse.notFound("Notificación no encontrada."), { status: 404 });
    const now = new Date();
    for (let from = 0; from < targets.length; from += 1000) {
        const notificationId = { in: targets.slice(from, from + 1000).map(target => target.id) };
        await prisma.$transaction([
            prisma.notificationState.createMany({ data: notificationId.in.map(id => ({ userId, notificationId: id })), skipDuplicates: true }),
            // Volver a marcarla no cambia cuándo se leyó.
            ...(read === undefined ? [] : [prisma.notificationState.updateMany({ where: { userId, notificationId, ...(read && { readAt: null }) }, data: { readAt: read ? now : null } })]),
            ...(archived === undefined ? [] : [prisma.notificationState.updateMany({ where: { userId, notificationId, ...(archived && { archivedAt: null }) }, data: { archivedAt: archived ? now : null } })])
        ]);
    }
    return NextResponse.json(ApiResponse.success("Notificaciones actualizadas.", { ids: targets.map(target => target.id), unread: await unreadCounts(userId) }));
}

export const PATCH = apiEndpoint(handlePATCH, "notification", "PATCH");
export const GET = apiEndpoint(handleGET, "notification", "GET");
