import { ApiResponse } from "@/app/lib/api/responses";
import { authCredentials } from "@/app/lib/api/auth-input";
import { comparePassword, generateToken } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
    const data = authCredentials(await request.json().catch(() => null));
    if (!data) {
        return NextResponse.json(ApiResponse.invalidParameter("Escribe un correo y una contraseña válidos."), { status: 400 });
    }
    try {
        const user = await prisma.user.findUnique({ where: { email: data.email, state: true } });
        if (!user || !await comparePassword(data.password, user.password)) {
            return NextResponse.json(ApiResponse.unauthenticated("Correo o contraseña incorrectos."), { status: 401 });
        }
        const response = NextResponse.json(ApiResponse.success("Sesión iniciada.", {
            user: { id: user.id, name: user.name, last_name: user.last_name, phone: user.phone, email: user.email, state: user.state }
        }));
        response.cookies.set("token", await generateToken(user.id), {
            httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 3600
        });
        return response;
    } catch {
        console.error("Login failed", { code: "internal" });
        return NextResponse.json(ApiResponse.internalServerError("No se pudo iniciar sesión."), { status: 500 });
    }
}
