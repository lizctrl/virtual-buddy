import { apiEndpoint } from "@/app/lib/api/endpoint";
import { ApiResponse } from "@/app/lib/api/responses";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import { isThemePreference } from "@/app/lib/theme";

/** La cuenta sale de la sesión: nadie cambia la apariencia de otra persona. La lectura va en `auth/me`. */
async function handlePUT(request: Request) {
    const user = await getCurrentUser();
    if (!user) return Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });
    const { theme } = await request.json();
    if (!isThemePreference(theme)) return Response.json(ApiResponse.invalidParameter("Elige Claro, Oscuro o Sistema."), { status: 400 });
    await prisma.user.update({ where: { id: user.id }, data: { theme }, select: { id: true } });
    return Response.json(ApiResponse.success("Apariencia guardada.", { theme }));
}

export const PUT = apiEndpoint(handlePUT, "appearance", "PUT");
