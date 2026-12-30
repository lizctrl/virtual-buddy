import { randomUUID } from "node:crypto";
import { after, NextRequest } from "next/server";
import { apiEndpoint } from "@/app/lib/api/endpoint";
import { emailInput } from "@/app/lib/api/auth-input";
import { consumeRateLimit, rateDenied, ratePolicies, rateTestBypass } from "@/app/lib/api/rate-limit";
import { ApiResponse } from "@/app/lib/api/responses";
import { passwordResetToken } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import { emailConfigured, sendEmails } from "@/app/lib/email";
import { t } from "@/app/lib/i18n";
import { siteUrl } from "@/app/lib/site";

async function handlePOST(request: NextRequest) {
    const email = emailInput((await request.json().catch(() => null))?.email);
    if (!email) return Response.json(ApiResponse.invalidParameter("Escribe un correo válido."), { status: 400 });
    if (!emailConfigured()) {
        return Response.json(ApiResponse.success("El envío de correos todavía no está disponible.", { email: "unconfigured" }));
    }
    if (!rateTestBypass()) {
        const rate = await consumeRateLimit(ratePolicies.recoveryAccount, email);
        if (!rate.allowed) return rateDenied(rate);
    }
    // After the response, so neither the answer nor its timing reveals whether the account exists.
    after(async () => {
        try {
            const user = await prisma.user.findUnique({ where: { email, state: true }, select: { id: true, password: true } });
            if (!user) return;
            // The fragment never reaches servers, logs or referrers. The origin is ours, never the request's Host.
            const link = new URL("/reset-password", siteUrl);
            link.hash = passwordResetToken(user);
            await sendEmails(`password-reset/${randomUUID()}`, [email], () => ({
                subject: t("Cambia tu contraseña de Virtual Buddy"),
                text: `${t("Recibimos una solicitud para cambiar tu contraseña.")}\n\n${t("Abre este enlace en los próximos 30 minutos:")}\n${link}\n\n${t("Si no la pediste, ignora este correo: tu contraseña sigue igual.")}`
            }));
        } catch { console.error("Password reset email failed"); }
    });
    return Response.json(ApiResponse.success("Solicitud recibida.", { email: "requested" }));
}

export const POST = apiEndpoint(handlePOST, "auth/forgot-password", "POST");
