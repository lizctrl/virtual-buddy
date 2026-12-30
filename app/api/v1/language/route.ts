import { apiEndpoint } from "@/app/lib/api/endpoint";
import { ApiResponse } from "@/app/lib/api/responses";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import { isLocale } from "@/app/lib/i18n";

/** La cuenta sale de la sesión: nadie cambia el idioma de otra persona. La lectura va en `auth/me`. */
async function handlePUT(request: Request) {
    const user = await getCurrentUser();
    if (!user) return Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });
    const { locale } = await request.json();
    if (!isLocale(locale)) return Response.json(ApiResponse.invalidParameter("Elige español o inglés."), { status: 400 });
    await prisma.user.update({ where: { id: user.id }, data: { locale }, select: { id: true } });
    return Response.json(ApiResponse.success("Idioma guardado.", { locale }));
}

export const PUT = apiEndpoint(handlePUT, "language", "PUT");
