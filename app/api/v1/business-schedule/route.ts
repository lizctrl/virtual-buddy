import { apiEndpoint } from "@/app/lib/api/endpoint";
import { ApiResponse } from "@/app/lib/api/responses";
import { toClosingString, toTimeString, withTimeStrings } from "@/app/lib/api/times";
import { ownedService } from "@/app/lib/booking";
import { calendarDate, calendarInstant, dayKey, defaultDuration, parseDay } from "@/app/lib/calendar";
import { activeReservation, overlappingAppointments, overlappingSlots, overlaps, publishedSlots } from "@/app/lib/calendar-conflicts";
import { prisma } from "@/app/lib/db";
import { generateSlots, scheduleInput, validId, venueSummary } from "@/app/lib/flexible-schedule";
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
    return changeSchedule(access, async tx => {
        const [service, venue, existing] = await Promise.all([
            tx.service.findFirst({ where: { id: input.serviceId, ...ownedService(ownerId), catalog: { businessId, state: true } } }),
            tx.venue.findFirst({ where: { id: input.venueId, businessId, state: true } }),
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
            if (!slots) return scheduleError("Revisa que los turnos no se solapen y que quepan en el día y en cada intervalo.", 400);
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

        const { serviceId, venueId, mode, hours, capacity, replacesWeekly } = input;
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

async function handleDELETE(request: Request) {
    const access = await scheduleAccess(request);
    if (access.response) return access.response;
    const id = Number(new URL(request.url).searchParams.get("id"));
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
