import { t } from "@/app/lib/i18n";
import { apiEndpoint } from "@/app/lib/api/endpoint";
// api/appoitment? page=1&limit=10&name=&description=&idFrom=&idTo=&excludedId=&sortBy=&sortOrder=&state=true&service=true&business=true

import { parseBoolean } from "@/app/lib/api/boolean";
import { parsePagination } from "@/app/lib/api/pagination";
import { parseDateRanges, parseRanges } from "@/app/lib/api/ranges";
import { ApiResponse } from "@/app/lib/api/responses";
import { parseSorting } from "@/app/lib/api/sorting";
import { getCurrentUser } from "@/app/lib/auth";
import { visibleAppointments, withSessions } from "@/app/lib/booking";
import { personName } from "@/app/lib/appointment-client";
import { isBanned } from "@/app/lib/business-clients";
import { bookingRefused, createAppointment } from "@/app/lib/create-appointment";
import { sendBookingConfirmation } from "@/app/lib/booking-email";
import { maxAppointmentDescription } from "@/app/lib/calendar";
import { validId, venueSummary } from "@/app/lib/flexible-schedule";
import { prisma } from "@/app/lib/db";
import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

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
    const userIdParam = searchParams.get("userId")?.trim() || null;
    const serviceIdParam = searchParams.get("serviceId")?.trim() || null;
    const status = searchParams.get("status")?.trim() || null;

    const userId = userIdParam !== null ? Number(userIdParam) : null;

    if (userId !== null && (!Number.isInteger(userId) || userId <= 0)) {
        return NextResponse.json(
            ApiResponse.invalidParameter("Invalid userId parameter"),
            { status: 400 }
        );
    }
    const serviceId =
        serviceIdParam !== null ? Number(serviceIdParam) : null;

    if (
        serviceId !== null &&
        (!Number.isInteger(serviceId) || serviceId <= 0)
    ) {
        return NextResponse.json(
            ApiResponse.invalidParameter("Invalid serviceId parameter"),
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

    const businessIdParam = searchParams.get("businessId");
    const businessId = businessIdParam === null ? undefined : Number(businessIdParam);
    if (businessId !== undefined && (!Number.isInteger(businessId) || businessId <= 0 || businessId > 2_147_483_647)) {
        return NextResponse.json(ApiResponse.invalidParameter("Negocio inválido."), { status: 400 });
    }

    const mineResult = parseBoolean(searchParams, "mine");
    if (!mineResult.success) {
        return NextResponse.json(ApiResponse.invalidParameter(mineResult.error), { status: 400 });
    }
    const mine = mineResult.value === true;

    //booleans
    const stateResult = parseBoolean(searchParams, "state");
    if (!stateResult.success) {
        return NextResponse.json(
            ApiResponse.invalidParameter(stateResult.error),
            { status: 400 }
        );
    }

    const serviceResult = parseBoolean(searchParams, "service");
    if (!serviceResult.success) {
        return NextResponse.json(
            ApiResponse.invalidParameter(serviceResult.error),
            { status: 400 }
        );
    }
    const businessResult = parseBoolean(searchParams, "business");
    if (!businessResult.success) {
        return NextResponse.json(
            ApiResponse.invalidParameter(businessResult.error),
            { status: 400 }
        );
    }

    // Ranges
    const rangesResult = parseRanges(searchParams);
    if (!rangesResult.success) {
        return NextResponse.json(
            ApiResponse.invalidRange(rangesResult.error),
            { status: 400 }
        );
    }

    const dueDates = parseDateRanges(searchParams, "dueDateFrom", "dueDateTo", "excludedDueDate");
    if (!dueDates.success) {
        return NextResponse.json(ApiResponse.invalidRange(dueDates.error), { status: 400 });
    }

    // Sorting
    const allowedSortFields = ["id", "dueDate", "serviceId", "status", "userId"] as const;
    const sortingResult = parseSorting(searchParams, allowedSortFields);
    if (!sortingResult.success) {
        return NextResponse.json(
            ApiResponse.invalidSorting(sortingResult.error),
            { status: 400 }
        );
    }

    //Values 
    const { sortBy, sortOrder } = sortingResult;

    const { from: idFrom, to: idTo, excluded: excludedIds } = rangesResult;

    const state = stateResult.value ?? true;
    const service = serviceResult.value ?? false;
    const business = businessResult.value ?? false;

    const { page, limit, skip } = paginationResult;


    // Dynamic WHERE
    const where: Prisma.AppointmentWhereInput = visibleAppointments(currentUser.id);


    if (idFrom !== null || idTo !== null || excludedIds.length > 0) {
        where.id = {
            ...(idFrom !== null && { gte: idFrom }),
            ...(idTo !== null && { lte: idTo }),
            ...(excludedIds.length > 0 && { notIn: excludedIds })
        };
    }

    if (state !== null) {
        where.state = state;
    }
    if (dueDates.from || dueDates.to || dueDates.excluded.length) {
        where.dueDate = {
            gte: dueDates.from ?? undefined,
            lt: dueDates.to ?? undefined,
            notIn: dueDates.excluded.length ? dueDates.excluded : undefined
        };
    }
    if (status !== null) {
        where.status = status;
    }
    if (mine) {
        where.userId = currentUser.id;
        if (userId !== null) where.AND = { userId };
    } else if (userId !== null) {
        where.userId = userId;
    }
    if (serviceId !== null) {
        where.serviceId = serviceId;
    }
    if (ownerId !== null || businessId !== undefined) {
        where.service = {
            catalog: { business: { id: businessId, ownerId: ownerId ?? undefined } }
        };
    }

    const externalClientId = searchParams.get("externalClientId");
    if (externalClientId !== null) where.externalClientId = Number(externalClientId);

    const flexibleSlotId = searchParams.get("flexibleSlotId");
    if (flexibleSlotId !== null) where.flexibleSlotId = Number(flexibleSlotId);

    const ownerAgenda = ownerId === currentUser.id && businessId !== undefined;
    /** Lo que solo el negocio puede leer. En Mis citas no aparece, ni siquiera en una cita propia en el negocio propio. */
    const privateFields = ownerAgenda && !mine;
    const [rows, count] = await Promise.all([
        prisma.appointment.findMany({
            where,
            take: limit,
            skip,
            select: {
                id: true,
                createdAt: true,
                updatedAt: true,
                userId: true,
                serviceId: true,
                status: true,
                dueDate: true,
                endsAt: true,
                flexibleSlotId: true,
                priceAmount: true,
                currency: true,
                description: ownerAgenda || mine,
                externalClientId: true,
                origin: privateFields,
                bookingSource: privateFields,
                internalNote: privateFields,
                createdBy: privateFields ? { select: { name: true, last_name: true } } : false,
                externalClient: { select: { name: true, email: ownerAgenda, phone: ownerAgenda } },
                venue: { select: venueSummary },
                state: true,
                notifications: true,
                service: business ? {
                    include: { catalog: { select: { business: { select: { id: true, name: true, whatsapp: true } } } } }
                } : true,
                user: { select: { name: true, last_name: true, email: ownerAgenda, phone: ownerAgenda } }
            },
            orderBy: [{ [sortBy]: sortOrder }, ...(sortBy === "id" ? [] : [{ id: "asc" as const }])]
        }),
        prisma.appointment.count({
            where
        })
    ]);
    const appointments = await withSessions(ownerAgenda ? await hideUnsharedPhones(rows, businessId) : rows);

    const totalPages = Math.ceil(count / limit);
    return NextResponse.json(
        ApiResponse.success(
            "Appointments retrieved successfully",
            {
                appointments,
                pagination: {
                    page,
                    limit,
                    totalPages,
                    totalItems: count,
                    itemsOnPage: appointments.length,
                    hasPreviousPage: page > 1,
                    hasNextPage: page < totalPages
                },
                filters: {
                    idFrom,
                    idTo,
                    excludedIds,
                    state,
                    service,
                    business
                },
                sort: {
                    by: sortBy,
                    order: sortOrder
                }
            }
        )
    );
}

/** Quien reservó alguna vez en el negocio le compartió su teléfono. Si solo el negocio le ha agendado, no. */
async function hideUnsharedPhones<T extends { userId: number | null; user: { phone?: string } | null }>(rows: T[], businessId: number) {
    const userIds = [...new Set(rows.flatMap(row => row.userId ?? []))];
    if (!userIds.length) return rows;
    const shared = new Set((await prisma.appointment.findMany({
        where: { userId: { in: userIds }, state: true, origin: { not: "OWNER_MANUAL" }, service: { catalog: { businessId } } }, distinct: ["userId"], select: { userId: true }
    })).map(row => row.userId));
    return rows.map(row => row.user && !shared.has(row.userId) ? { ...row, user: { ...row.user, phone: "" } } : row);
}

async function handlePOST(req: NextRequest) {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
        return Response.json(ApiResponse.unauthenticated("Inicia sesión para reservar."), { status: 401 });
    }

    const data = await req.json().catch(() => null);
    const serviceId = data?.serviceId;
    const slotId = data?.slotId;
    const venueId = data?.venueId;
    if (!validId(serviceId) || (slotId !== undefined && !validId(slotId)) ||
        (venueId !== undefined && venueId !== null && !validId(venueId)) ||
        typeof data?.dueDate !== "string") {
        return Response.json(ApiResponse.invalidParameter("Selecciona un servicio y un horario válidos."), { status: 400 });
    }
    const description = data.description;
    if (description !== undefined && (typeof description !== "string" || description.length > maxAppointmentDescription)) {
        return Response.json(ApiResponse.invalidParameter(`La descripción admite hasta ${maxAppointmentDescription} caracteres.`), { status: 400 });
    }
    const dueDate = new Date(data.dueDate);
    if (!Number.isFinite(+dueDate) || dueDate <= new Date()) {
        return Response.json(ApiResponse.invalidParameter("Selecciona un horario futuro."), { status: 400 });
    }

    const result = await createAppointment({
        serviceId, dueDate, slotId, venueId,
        prepare: async (tx, { catalog: { business } }) => await isBanned(tx, business.id, currentUser.id)
            ? { status: 403, message: "No puedes reservar en este negocio." }
            : { client: { userId: currentUser.id, name: personName({ user: currentUser }) }, data: details => ({
                origin: "CLIENT_SELF_SERVICE", bookingSource: "VIRTUAL_BUDDY", createdById: currentUser.id, description: description?.trim() || null,
                notifications: { create: { title: "Cita confirmada", content: details } }
            }) }
    });
    if (result.status !== 201) return bookingRefused(result);

    const { appointment, describe, ownerEmail } = result;
    const email = await sendBookingConfirmation(
        appointment.id, [currentUser.email, ownerEmail], () => `${t("Tu cita está confirmada.")}\n\n${describe()}`
    );
    return Response.json(ApiResponse.success("Cita confirmada.", { appointment, email }), { status: 201 });
}

export const GET = apiEndpoint(handleGET, "appointment", "GET");
export const POST = apiEndpoint(handlePOST, "appointment", "POST");
