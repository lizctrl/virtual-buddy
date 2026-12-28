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
    if (!data || !validId(data.venueId) || !Array.isArray(data.serviceIds) ||
        !data.serviceIds.length || data.serviceIds.length > 100 || !data.serviceIds.every(validId) ||
        !Array.isArray(data.days) || !data.days.length || data.days.length > 7) {
        return scheduleError("Selecciona días, servicios y lugar.", 400);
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
    const serviceIds = [...new Set<number>(data.serviceIds)];
    return changeSchedule(access, async tx => {
        const serviceScope = { state: true, catalog: { state: true, businessId: access.businessId } };
        const [venue, services] = await Promise.all([
            tx.venue.findFirst({ where: { id: data.venueId, businessId: access.businessId, state: true } }),
            tx.service.findMany({ where: { ...serviceScope, id: { in: serviceIds } } })
        ]);
        if (!venue || services.length !== serviceIds.length) return scheduleError("Servicio o lugar no encontrado.", 404);
        const duration = Math.max(...services.map(service => service.durationMinutes));
        for (const hours of days.values()) {
            if (duration > maxDuration || !generateSlots(calendarDate(new Date()), "INTERVALS", hours, duration) ||
                (hours.length === 2 && hours[0].start < hours[1].end! && hours[1].start < hours[0].end!)) {
                return scheduleError("Revisa las horas: el cierre va después de la apertura y debe alcanzar para tus servicios, antes y después del descanso.", 400);
            }
        }

        await tx.workingHours.updateMany({
            where: { state: true, venueId: { not: null }, service: { catalog: { businessId: access.businessId } } },
            data: { state: false }
        });
        await tx.workingHours.createMany({
            data: serviceIds.flatMap(serviceId => [...days].flatMap(([weekDay, hours]) => hours.map(hour => ({
                serviceId, weekDay, venueId: venue.id, startTime: toTimeOfDay(hour.start)!, endTime: toClosingTime(hour.end!)!
            }))))
        });
        return Response.json(ApiResponse.success("Horario habitual guardado.", null));
    });
}

export const PUT = apiEndpoint(handlePUT, "business-schedule/weekly", "PUT");
