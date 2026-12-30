import { apiEndpoint } from "@/app/lib/api/endpoint";
import { ApiResponse } from "@/app/lib/api/responses";
import { toClosingTime, toTimeOfDay } from "@/app/lib/api/times";
import { calendarDate, maxDuration, weekDays } from "@/app/lib/calendar";
import { clock, closingClock, generateSlots, validId, type Hours } from "@/app/lib/flexible-schedule";
import { changeSchedule, scheduleAccess, scheduleError } from "@/app/lib/owner-schedule";


async function handlePUT(request: Request) {
    const access = await scheduleAccess(request);
    if (access.response) return access.response;
    const data = await request.json().catch(() => null);
    if (!data || !(data.venueId === null || validId(data.venueId)) ||
        !(data.serviceIds === null || (Array.isArray(data.serviceIds) && data.serviceIds.length && data.serviceIds.length <= 100 && data.serviceIds.every(validId))) ||
        !Array.isArray(data.days) || !data.days.length || data.days.length > 7) {
        return scheduleError("Revisa los días, servicios y lugar.", 400);
    }
    const days = new Map<string, Hours[]>();
    for (const day of data.days) {
        if (!day || !weekDays.includes(day.weekDay) || days.has(day.weekDay) ||
            !Array.isArray(day.hours) || !day.hours.length || day.hours.length > 2 ||
            day.hours.some((hour: Hours | null) => !hour || typeof hour.start !== "string" ||
                typeof hour.end !== "string" || !clock.test(hour.start) || !closingClock.test(hour.end))) {
            return scheduleError("Revisa las horas de cada día.", 400);
        }
        days.set(day.weekDay, day.hours);
    }
    // Null means "not defined": every active service, and no venue.
    const requested = data.serviceIds === null ? null : [...new Set<number>(data.serviceIds)];
    return changeSchedule(access, async tx => {
        const serviceScope = { state: true, catalog: { state: true, businessId: access.businessId } };
        const [venue, services] = await Promise.all([
            data.venueId === null ? null : tx.venue.findFirst({ where: { id: data.venueId, businessId: access.businessId, state: true } }),
            tx.service.findMany({ where: { ...serviceScope, ...(requested && { id: { in: requested } }) } })
        ]);
        if ((data.venueId !== null && !venue) || !services.length || (requested && services.length !== requested.length)) return scheduleError("Servicio o lugar no encontrado.", 404);
        // Chosen services must all fit; for the whole business it is enough that one does, as when adding dates.
        const durations = services.map(service => service.durationMinutes);
        const duration = requested ? Math.max(...durations) : Math.min(...durations);
        for (const hours of days.values()) {
            if (duration > maxDuration || !generateSlots(calendarDate(new Date()), "INTERVALS", hours, duration) ||
                (hours.length === 2 && hours[0].start < hours[1].end! && hours[1].start < hours[0].end!)) {
                return scheduleError("Revisa las horas: el cierre va después de la apertura y debe alcanzar para tus servicios, antes y después del descanso.", 400);
            }
        }

        await tx.workingHours.updateMany({
            where: { state: true, OR: [{ managed: true }, { venueId: { not: null } }], service: { catalog: { businessId: access.businessId } } },
            data: { state: false }
        });
        await tx.workingHours.createMany({
            data: services.flatMap(({ id: serviceId }) => [...days].flatMap(([weekDay, hours]) => hours.map(hour => ({
                serviceId, weekDay, venueId: venue?.id ?? null, managed: true, startTime: toTimeOfDay(hour.start)!, endTime: toClosingTime(hour.end!)!
            }))))
        });
        return Response.json(ApiResponse.success("Horario habitual guardado.", null));
    });
}

/**
 * Removes the whole weekly schedule. Hours from before the shared schedule go too: otherwise
 * they would apply again. Added dates, blocks and appointments are not touched.
 */
async function handleDELETE(request: Request) {
    const access = await scheduleAccess(request);
    if (access.response) return access.response;
    return changeSchedule(access, async tx => {
        const removed = await tx.workingHours.updateMany({
            where: { state: true, service: { catalog: { businessId: access.businessId } } },
            data: { state: false }
        });
        return removed.count ? Response.json(ApiResponse.success("Horario habitual eliminado.", null))
            : scheduleError("No hay un horario habitual guardado.", 404);
    });
}

export const PUT = apiEndpoint(handlePUT, "business-schedule/weekly", "PUT");
export const DELETE = apiEndpoint(handleDELETE, "business-schedule/weekly", "DELETE");
