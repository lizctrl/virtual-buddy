import { randomUUID } from "node:crypto";
import { after, NextRequest } from "next/server";
import { apiEndpoint } from "@/app/lib/api/endpoint";
import { validNewPassword } from "@/app/lib/api/auth-input";
import { ApiResponse } from "@/app/lib/api/responses";
import { hashPassword, passwordResetUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import { emailConfigured, sendEmails } from "@/app/lib/email";
import { t } from "@/app/lib/i18n";

const invalidLink = () => Response.json(ApiResponse.invalidParameter("El enlace no es válido o ya venció. Pide uno nuevo."), { status: 400 });

async function handlePOST(request: NextRequest) {
    const body = await request.json().catch(() => null);
    if (!validNewPassword(body?.password)) {
        return Response.json(ApiResponse.invalidParameter("Escribe una contraseña de entre 8 y 100 caracteres."), { status: 400 });
    }
    const user = await passwordResetUser(body.token);
    if (!user) return invalidLink();
    // Comparing the old hash makes the link work once, even with simultaneous requests.
    const { count } = await prisma.user.updateMany({
        where: { id: user.id, state: true, password: user.password }, data: { password: await hashPassword(body.password) }
    });
    if (!count) return invalidLink();
    if (emailConfigured()) after(() => sendEmails(`password-changed/${randomUUID()}`, [user.email], () => ({
        subject: t("Tu contraseña de Virtual Buddy cambió"),
        text: `${t("Tu contraseña se cambió correctamente.")}\n\n${t("Si no fuiste tú, pide otro enlace desde la pantalla de ingreso y escríbenos de inmediato.")}`
    })).then(() => undefined));
    return Response.json(ApiResponse.success("Contraseña actualizada.", null));
}

export const POST = apiEndpoint(handlePOST, "auth/reset-password", "POST");
