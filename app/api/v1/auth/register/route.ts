import { apiEndpoint } from "@/app/lib/api/endpoint";
import { Prisma } from "@prisma/client";
import { ApiResponse } from "@/app/lib/api/responses";
import { legalAcceptancesInput, registrationInput } from "@/app/lib/api/auth-input";
import { generateToken, hashPassword } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import { NextRequest, NextResponse } from "next/server";

async function handlePOST(request: NextRequest) {
    const body = await request.json().catch(() => null);
    const data = registrationInput(body);
    if (!data) {
        return NextResponse.json(ApiResponse.invalidParameter(
            "Revisa tus datos, el correo y una contraseña de entre 8 y 100 caracteres."
        ), { status: 400 });
    }
    const acceptances = legalAcceptancesInput(body);
    if (!acceptances) {
        return NextResponse.json(ApiResponse.invalidParameter(
            "Acepta la política de privacidad y las condiciones de uso vigentes. Si ya las aceptaste, recarga la página."
        ), { status: 400 });
    }

    try {
        const existing = await prisma.user.findUnique({ where: { email: data.email }, select: { id: true } });
        if (existing) return duplicateEmail();
        const newUser = await prisma.user.create({
            data: {
                ...data, password: await hashPassword(data.password), state: true, createdAt: new Date(),
                // Same insert: no account can exist without its acceptance record.
                legalAcceptances: { create: acceptances }
            },
            select: { id: true, name: true, last_name: true, phone: true, email: true, state: true }
        });
        const token = await generateToken(newUser.id);
        // Preserve the existing bare registration response for current callers.
        const response = NextResponse.json({ user: newUser }, { status: 201 });
        response.cookies.set("token", token, {
            httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 3600
        });
        return response;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return duplicateEmail();
        throw error;
    }
}

function duplicateEmail() {
    return NextResponse.json(ApiResponse.invalidParameter("Ya existe una cuenta con ese correo."), { status: 400 });
}

export const POST = apiEndpoint(handlePOST, "auth/register", "POST");
