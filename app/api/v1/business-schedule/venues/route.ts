import { apiEndpoint } from "@/app/lib/api/endpoint";
import { ApiResponse } from "@/app/lib/api/responses";
import { defaultDuration } from "@/app/lib/calendar";
import { overlappingAppointments, overlappingSlots, overlaps, publishedSlots } from "@/app/lib/calendar-conflicts";
import { validId } from "@/app/lib/flexible-schedule";
import { changeSchedule, scheduleAccess, scheduleError } from "@/app/lib/owner-schedule";

async function handlePOST(request: Request) {
    return save(request, false);
}

async function handlePUT(request: Request) {
    return save(request, true);
}

async function save(request: Request, editing: boolean) {
    const access = await scheduleAccess(request);
    if (access.response) return access.response;
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const address = typeof body?.address === "string" ? body.address.trim() : "";
    const information = typeof body?.information === "string" ? body.information.trim() : "";
    if (!name || name.length > 100 || address.length > 500 || information.length > 500 ||
        (editing && (!validId(body.id) || typeof body.state !== "boolean"))) {
        return scheduleError("Revisa el nombre, la dirección y la información del lugar.", 400);
    }
    return changeSchedule(access, async tx => {
        const data = { name, address: address || null, information: information || null };
        if (!editing) {
            const venue = await tx.venue.create({ data: { ...data, businessId: access.businessId } });
            return Response.json(ApiResponse.success("Lugar agregado.", { venue }), { status: 201 });
        }

        const current = await tx.venue.findFirst({ where: { id: body.id, businessId: access.businessId } });
        if (!current) return scheduleError("Lugar no encontrado.", 404);
        const now = new Date();
        if (current.name !== data.name || current.address !== data.address ||
            current.information !== data.information || !body.state) {
            const upcoming = await tx.appointment.findFirst({
                where: { ...overlappingAppointments(now, new Date("9999-12-31")), venueId: current.id },
                select: { id: true }
            });
            if (upcoming) return scheduleError("Este lugar tiene reservas vigentes. Conserva sus datos hasta que finalicen o se cancelen.", 409);
        }

        if (!current.state && body.state) {
            const slots = await tx.flexibleSlot.findMany({
                where: {
                    state: true, endsAt: { gt: now },
                    availability: { ...publishedSlots({ id: access.businessId }), venue: { id: current.id } }
                },
                orderBy: { startsAt: "asc" }
            });
            if (slots.length) {
                const from = slots[0].startsAt;
                const to = slots[slots.length - 1].endsAt;
                const [otherSlots, reservations] = await Promise.all([
                    tx.flexibleSlot.findMany({
                        where: { ...overlappingSlots(from, to), availability: { ...publishedSlots({ ownerId: access.ownerId }), venueId: { not: current.id } } }
                    }),
                    tx.appointment.findMany({
                        where: { ...overlappingAppointments(from, to), service: { catalog: { business: { ownerId: access.ownerId } } } }
                    })
                ]);
                const conflicts = [...otherSlots, ...reservations.map(row => ({
                    startsAt: row.dueDate, endsAt: row.endsAt ?? new Date(+row.dueDate + defaultDuration * 60_000)
                }))];
                if (slots.some(slot => conflicts.some(other => overlaps(slot.startsAt, slot.endsAt, other.startsAt, other.endsAt)))) {
                    return scheduleError("Hay turnos de este lugar que se cruzan con tu agenda. Elimina los horarios en conflicto antes de reactivarlo.", 409);
                }
            }
        }
        const venue = await tx.venue.update({ where: { id: current.id }, data: { ...data, state: body.state } });
        return Response.json(ApiResponse.success("Lugar actualizado.", { venue }));
    });
}

export const POST = apiEndpoint(handlePOST, "business-schedule/venues", "POST");
export const PUT = apiEndpoint(handlePUT, "business-schedule/venues", "PUT");
