import { apiEndpoint } from "@/app/lib/api/endpoint";
import { ApiResponse } from "@/app/lib/api/responses";
import { toClosingString, toClosingTime, toTimeOfDay, toTimeString, withTimeStrings } from "@/app/lib/api/times";
import { ownedService } from "@/app/lib/booking";
import { calendarDate, calendarInstant, dayKey, defaultDuration, parseDay } from "@/app/lib/calendar";
import { activeReservation, overlappingAppointments, overlappingSlots, overlaps, publishedSlots } from "@/app/lib/calendar-conflicts";
import { prisma } from "@/app/lib/db";
import { generateSlots, scheduleInput, validId, venueSummary, type Hours } from "@/app/lib/flexible-schedule";
import { changeSchedule, scheduleAccess, scheduleError } from "@/app/lib/owner-schedule";

async function handleGET(request: Request) {
    const access = await scheduleAccess(request);
    if (access.response) return access.response;
    const params = new URL(request.url).searchParams;
    const from = parseDay(params.get("from"));
    const to = parseDay(params.get("to"));
    if (!from || !to || to <= from || +to - +from > 62 * 86_400_000) return scheduleError("Rango de fechas inválido.", 400);
    const { businessId } = access;
    const dates = { gte: from, lt: to };
    const range = overlappingSlots(calendarInstant(dayKey(from), "00:00"), calendarInstant(dayKey(to), "00:00"));
    const service = { state: true, catalog: { businessId, state: true } };
    const serviceInfo = { select: { id: true, name: true } };
    const [entries, venues, weekly, dated, blocks] = await Promise.all([
        prisma.flexibleAvailability.findMany({
            where: { state: true, date: dates, venue: { businessId }, service },
            include: {
                service: serviceInfo, venue: { select: { ...venueSummary, state: true } },
                slots: {
                    where: { state: true }, orderBy: { startsAt: "asc" },
                    include: { appointments: { where: activeReservation, select: { status: true } } }
                }
            },
            orderBy: [{ date: "asc" }, { id: "asc" }]
        }),
        prisma.venue.findMany({ where: { businessId }, orderBy: { name: "asc" } }),
        prisma.workingHours.findMany({
            where: { state: true, service }, include: { service: serviceInfo }, orderBy: { startTime: "asc" }
        }),
        prisma.availability.findMany({
            where: { state: true, service, date: dates }, include: { service: serviceInfo }, orderBy: { startTime: "asc" }
        }),
        prisma.scheduleBlock.findMany({ where: { businessId, ...range } })
    ]);
    return Response.json(ApiResponse.success("Disponibilidad del negocio.", {
        entries: entries.map(entry => ({
            ...entry, date: dayKey(entry.date), slots: entry.slots.map(slot => ({
                ...slot, blocked: !entry.venue.state ||
                    blocks.some(block => overlaps(slot.startsAt, slot.endsAt, block.startsAt, block.endsAt)) ||
                    dated.some(row => row.status !== "available" && row.serviceId === entry.serviceId &&
                        +row.date === +entry.date && overlaps(slot.startsAt, slot.endsAt,
                            calendarInstant(dayKey(row.date), toTimeString(row.startTime)),
                            calendarInstant(dayKey(row.date), toClosingString(row.endTime))))
            }))
        })),
        venues, weekly: weekly.map(withTimeStrings), dated: dated.map(row => ({ ...withTimeStrings(row), date: dayKey(row.date) })), blocks
    }));
}

async function handlePOST(request: Request) {
    return save(request, false);
}

async function handlePUT(request: Request) {
    return save(request, true);
}

async function save(request: Request, editing: boolean) {
    const access = await scheduleAccess(request);
    if (access.response) return access.response;
    const data = await request.json().catch(() => null);
    const input = scheduleInput(data);
    const id = editing ? data?.id : undefined;
    if (!input || (editing && (!validId(id) || input.dates.length !== 1))) return scheduleError("Revisa el servicio, lugar, fechas y horas.", 400);
    const { businessId, ownerId } = access;
    const { serviceId, venueId } = input;
    if (serviceId === null || venueId === null) {
        return editing ? scheduleError("Elige un servicio y un lugar para esta disponibilidad.", 400) : saveOpenings(access, input);
    }
    return changeSchedule(access, async tx => {
        const [service, venue, existing] = await Promise.all([
            tx.service.findFirst({ where: { id: serviceId, ...ownedService(ownerId), catalog: { businessId, state: true } } }),
            tx.venue.findFirst({ where: { id: venueId, businessId, state: true } }),
            id === undefined ? null : tx.flexibleAvailability.findFirst({
                where: { id, state: true, venue: { businessId } }, select: { id: true }
            })
        ]);
        if (!service || !venue || (editing && !existing)) return scheduleError("Servicio, lugar o disponibilidad no encontrados.", 404);
        if (existing && await tx.flexibleSlot.findFirst({
            where: { availabilityId: existing.id, state: true, appointments: { some: activeReservation } },
            select: { id: true }
        })) return scheduleError("Esta disponibilidad tiene reservas. Cancélalas explícitamente antes de modificarla.", 409);

        const durationMinutes = input.durationMinutes ?? service.durationMinutes;
        const now = new Date();
        const days = [];
        let total = 0;
        for (const day of input.dates) {
            const slots = generateSlots(day, input.mode, input.hours, durationMinutes);
            if (!slots) return scheduleError("Revisa que los turnos no se crucen y que quepan en el horario del día.", 400);
            if (day < calendarDate(now) || slots.every(slot => slot.startsAt <= now)) {
                return scheduleError("Selecciona fechas y horarios futuros.", 400);
            }
            total += slots.length;
            if (total > 5000) return scheduleError("Divide esta configuración en grupos de menos fechas.", 400);
            days.push({ date: parseDay(day)!, slots });
        }
        for (const { date, slots } of days) {
            const from = slots[0].startsAt;
            const to = slots[slots.length - 1].endsAt;
            const [otherSlots, appointments, blocks] = await Promise.all([
                tx.flexibleSlot.findMany({
                    where: {
                        ...overlappingSlots(from, to),
                        availability: { ...publishedSlots({ ownerId }), ...(existing && { id: { not: existing.id } }) }
                    }
                }),
                tx.appointment.findMany({
                    where: { ...overlappingAppointments(from, to), service: { catalog: { business: { ownerId } } } },
                    select: { dueDate: true, endsAt: true }
                }),
                tx.scheduleBlock.findMany({ where: { businessId, ...overlappingSlots(from, to) } })
            ]);
            const conflicts = [...otherSlots, ...blocks, ...appointments.map(row => ({
                startsAt: row.dueDate, endsAt: row.endsAt ?? new Date(+row.dueDate + defaultDuration * 60_000)
            }))];
            if (slots.some(slot => conflicts.some(other => overlaps(slot.startsAt, slot.endsAt, other.startsAt, other.endsAt)))) {
                return scheduleError(`El ${dayKey(date)} se cruza con otro turno personalizado, bloqueo o reserva.`, 409);
            }
        }

        const { mode, hours, capacity, replacesWeekly } = input;
        const values = { serviceId, venueId, mode, hours, capacity, durationMinutes, replacesWeekly };
        if (existing) {
            const [day] = days;
            await tx.flexibleSlot.updateMany({ where: { availabilityId: existing.id, state: true }, data: { state: false } });
            await tx.flexibleAvailability.update({
                where: { id: existing.id },
                data: { ...values, date: day.date, slots: { createMany: { data: day.slots } } }
            });
        } else {
            for (const day of days) {
                await tx.flexibleAvailability.create({ data: { ...values, date: day.date, slots: { createMany: { data: day.slots } } } });
            }
        }
        return Response.json(ApiResponse.success("Disponibilidad guardada.", null), { status: editing ? 200 : 201 });
    });
}

// Hours without a defined service or venue are open windows: every service cuts them by its own
// duration, and reservations, blocks and sessions take their time out when booking.
async function saveOpenings(access: Parameters<typeof changeSchedule>[0], input: NonNullable<ReturnType<typeof scheduleInput>>) {
    const { businessId, ownerId } = access;
    const { serviceId, venueId, replacesWeekly } = input;
    const hours = [...input.hours].sort((a, b) => a.start.localeCompare(b.start));
    if (hours.length > 24 || hours.some((hour, i) => hour.end! <= hour.start || (i > 0 && hour.start < hours[i - 1].end!))) {
        return scheduleError("Revisa que las horas no se crucen y que el cierre vaya después de la apertura.", 400);
    }
    return changeSchedule(access, async tx => {
        const [services, venue] = await Promise.all([
            tx.service.findMany({
                where: { ...ownedService(ownerId), ...(serviceId !== null && { id: serviceId }), catalog: { businessId, state: true } },
                select: { id: true, durationMinutes: true }
            }),
            venueId === null ? null : tx.venue.findFirst({ where: { id: venueId, businessId, state: true }, select: { id: true } })
        ]);
        if (!services.length || (venueId !== null && !venue)) return scheduleError("Servicio o lugar no encontrados.", 404);
        if (services.length * input.dates.length * hours.length > 20_000) return scheduleError("Divide esta configuración en grupos de menos fechas.", 400);
        const now = new Date();
        const shortest = Math.min(...services.map(service => service.durationMinutes));
        for (const day of input.dates) {
            const slots = hours.flatMap((hour: Hours) => generateSlots(day, "INTERVALS", [hour], shortest) ?? []);
            if (!slots.length) return scheduleError("Ese horario es más corto que la duración del servicio.", 400);
            if (slots.every(slot => slot.startsAt <= now)) return scheduleError("Selecciona fechas y horarios futuros.", 400);
        }
        const rows = input.dates.flatMap(day => hours.flatMap(hour => services.map(service => ({
            date: parseDay(day)!, startTime: toTimeOfDay(hour.start)!, endTime: toClosingTime(hour.end!)!,
            status: "available", serviceId: service.id, venueId, replacesWeekly
        }))));
        // Saving the same hours again replaces them instead of repeating them.
        const current = await tx.availability.findMany({
            where: { state: true, status: "available", venueId, serviceId: { in: services.map(service => service.id) }, date: { in: input.dates.map(day => parseDay(day)!) } }
        });
        const same = current.filter(row => hours.some(hour => toTimeString(row.startTime) === hour.start && toClosingString(row.endTime) === hour.end));
        await tx.availability.updateMany({ where: { id: { in: same.map(row => row.id) } }, data: { state: false } });
        await tx.availability.createMany({ data: rows });
        return Response.json(ApiResponse.success("Disponibilidad guardada.", null), { status: 201 });
    });
}

async function handleDELETE(request: Request) {
    const access = await scheduleAccess(request);
    if (access.response) return access.response;
    const params = new URL(request.url).searchParams;
    // An opening is one row per service: remove the whole group from any of its rows.
    if (params.has("openingId")) {
        const openingId = Number(params.get("openingId"));
        if (!validId(openingId)) return scheduleError("Disponibilidad inválida.", 400);
        return changeSchedule(access, async tx => {
            const service = { state: true, catalog: { businessId: access.businessId, state: true } };
            const opening = await tx.availability.findFirst({ where: { id: openingId, state: true, status: "available", service } });
            if (!opening) return scheduleError("Disponibilidad no encontrada.", 404);
            const { date, venueId, replacesWeekly } = opening;
            const rows = await tx.availability.findMany({ where: { state: true, status: "available", service, date, venueId, replacesWeekly } });
            const same = rows.filter(row => toTimeString(row.startTime) === toTimeString(opening.startTime) && toTimeString(row.endTime) === toTimeString(opening.endTime));
            await tx.availability.updateMany({ where: { id: { in: same.map(row => row.id) } }, data: { state: false } });
            return Response.json(ApiResponse.success("Disponibilidad eliminada.", null));
        });
    }
    const id = Number(params.get("id"));
    if (!validId(id)) return scheduleError("Disponibilidad inválida.", 400);
    return changeSchedule(access, async tx => {
        const entry = await tx.flexibleAvailability.findFirst({
            where: { id, state: true, venue: { businessId: access.businessId } },
            select: { slots: { where: { state: true, appointments: { some: activeReservation } }, select: { id: true }, take: 1 } }
        });
        if (!entry) return scheduleError("Disponibilidad no encontrada.", 404);
        if (entry.slots.length) return scheduleError("Cancela las reservas explícitamente antes de eliminar la disponibilidad.", 409);
        await tx.flexibleAvailability.update({ where: { id }, data: { state: false } });
        return Response.json(ApiResponse.success("Disponibilidad eliminada.", null));
    });
}

export const GET = apiEndpoint(handleGET, "business-schedule", "GET");
export const POST = apiEndpoint(handlePOST, "business-schedule", "POST");
export const PUT = apiEndpoint(handlePUT, "business-schedule", "PUT");
export const DELETE = apiEndpoint(handleDELETE, "business-schedule", "DELETE");
