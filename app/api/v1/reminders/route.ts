import { apiEndpoint } from "@/app/lib/api/endpoint";
import { ApiResponse } from "@/app/lib/api/responses";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import { reminderConsentVersion, type ReminderPreference } from "@/app/lib/reminder-rules";
import { formatWhatsapp, whatsappDigits } from "@/app/lib/whatsapp";
import { whatsappRemindersEnabled } from "@/app/lib/whatsapp-message";

const unauthenticated = () => Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });

async function preference(userId: number): Promise<ReminderPreference> {
    const user = await prisma.user.findUniqueOrThrow({
        where: { id: userId }, select: { phone: true, whatsappConsents: { where: { state: true }, select: { phone: true } } }
    });
    const phone = whatsappDigits(user.phone) ?? null;
    return {
        available: whatsappRemindersEnabled(), phone: phone && formatWhatsapp(phone),
        active: !!phone && user.whatsappConsents.some(consent => consent.phone === phone)
    };
}

async function handleGET() {
    const user = await getCurrentUser();
    if (!user) return unauthenticated();
    return Response.json(ApiResponse.success("Recordatorios consultados.", await preference(user.id)));
}

async function handlePUT(request: Request) {
    const user = await getCurrentUser();
    if (!user) return unauthenticated();
    const { active } = await request.json();
    if (typeof active !== "boolean") return Response.json(ApiResponse.invalidParameter("Indica si quieres recordatorios."), { status: 400 });
    // Turning them off always works; accepting only when they can really be sent.
    if (active && !whatsappRemindersEnabled()) {
        return Response.json(ApiResponse.error("Los recordatorios por WhatsApp todavía no están disponibles."), { status: 409 });
    }
    const saved = await prisma.$transaction(async db => {
        // Two quick clicks must not leave two open acceptances.
        const [row] = await db.$queryRaw<{ phone: string }[]>`SELECT phone FROM users WHERE id = ${user.id} FOR UPDATE`;
        const phone = whatsappDigits(row.phone);
        if (active && !phone) return false;
        await db.whatsappConsent.updateMany({
            where: { userId: user.id, state: true, ...(active && { phone: { not: phone! } }) }, data: { state: false, revokedAt: new Date() }
        });
        if (active && !await db.whatsappConsent.findFirst({ where: { userId: user.id, state: true }, select: { id: true } })) {
            await db.whatsappConsent.create({ data: { userId: user.id, phone: phone!, version: reminderConsentVersion } });
        }
        return true;
    });
    if (!saved) return Response.json(ApiResponse.invalidParameter("Agrega un teléfono válido en Mi perfil para recibir recordatorios."), { status: 400 });
    return Response.json(ApiResponse.success(active ? "Recordatorios activados." : "Recordatorios desactivados.", await preference(user.id)));
}

export const GET = apiEndpoint(handleGET, "reminders", "GET");
export const PUT = apiEndpoint(handlePUT, "reminders", "PUT");
