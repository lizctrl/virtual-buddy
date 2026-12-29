import { apiEndpoint } from "@/app/lib/api/endpoint";
import { parseBoolean } from "@/app/lib/api/boolean";
import { ApiResponse } from "@/app/lib/api/responses";
import { getCurrentUser } from "@/app/lib/auth";
import { privateAppointmentFields } from "@/app/lib/booking";
import { prisma } from "@/app/lib/db"
import { NextRequest, NextResponse } from "next/server"

// /api/user/[userId]?appointments=true&businesses=true
async function handleGET(
    request: NextRequest,
    { params }: { params: Promise<{ userId: string }> }
) {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
        return NextResponse.json(
            ApiResponse.unauthenticated("User not authenticated"),
            { status: 401 }
        );
    }

    const { userId } = await params
    if (!userId) {
        return NextResponse.json(
            ApiResponse.missingParameter("Missing userId parameter"),
            { status: 400 }
        );
    }

    const id = Number(userId);
    if (!Number.isInteger(id) || id <= 0) {
        return NextResponse.json(
            ApiResponse.invalidParameter("Invalid userId parameter"),
            { status: 400 }
        );
    }

    if (id !== currentUser.id) {
        return NextResponse.json(
            ApiResponse.unauthorized("Solo puedes consultar tus propios datos."),
            { status: 403 }
        );
    }

    const searchParams = request.nextUrl.searchParams;
    const appointmentsResult = parseBoolean(searchParams, "appointments");
    if (!appointmentsResult.success) {
        return NextResponse.json(
            ApiResponse.invalidParameter(appointmentsResult.error),
            { status: 400 }
        );
    }

    const businessesResult = parseBoolean(searchParams, "businesses");
    if (!businessesResult.success) {
        return NextResponse.json(
            ApiResponse.invalidParameter(businessesResult.error),
            { status: 400 }
        );
    }
    const appointments = appointmentsResult.value ?? false;
    const businesses = businessesResult.value ?? false;

    const user = await getUser(id, appointments, businesses);
    if (!user) {
        return NextResponse.json(
            ApiResponse.notFound("User not found"),
            { status: 404 });
    }

    return NextResponse.json(
        ApiResponse.success("User retrieved successfully", { user }),
        { status: 200 }
    );
}
async function handlePUT(
    request: NextRequest,
    { params }: { params: Promise<{ userId: string }> }
) {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
        return NextResponse.json(
            ApiResponse.unauthenticated("User not authenticated"),
            { status: 401 }
        );
    }
    const { userId } = await params
    if (!userId) {
        return NextResponse.json(
            ApiResponse.missingParameter("Missing userId parameter"),
            { status: 400 }
        );
    }
    const id = Number(userId);
    if (!Number.isInteger(id) || id <= 0) {
        return NextResponse.json(
            ApiResponse.invalidParameter("Invalid userId parameter"),
            { status: 400 }
        );
    }

    if (id !== currentUser.id) {
        return NextResponse.json(
            ApiResponse.unauthorized("Solo puedes editar tus propios datos."),
            { status: 403 }
        );
    }

    const data = await request.json().catch(() => null);
    const name = typeof data?.name === "string" ? data.name.trim() : "";
    if (!name) {
        return NextResponse.json(ApiResponse.invalidParameter("Escribe tu nombre."), { status: 400 });
    }
    if ((data.last_name !== undefined && typeof data.last_name !== "string") ||
        (data.phone !== undefined && typeof data.phone !== "string")) {
        return NextResponse.json(ApiResponse.invalidParameter("Revisa los apellidos y el teléfono."), { status: 400 });
    }

    const updatedUser = await prisma.user.update({
        where: {
            id
        },
        data: {
            name,
            last_name: data.last_name?.trim(),
            phone: data.phone?.trim()
        },
        select: {
            id: true,
            name: true,
            email: true,
            last_name: true,
            phone: true,
            state: true,
            appointments: { where: { state: true }, omit: privateAppointmentFields },
            businesses: { where: { state: true } }
        }
    })
    return NextResponse.json(
        ApiResponse.success("User updated successfully", { user: updatedUser }),
        { status: 200 }
    );
}
async function handleDELETE(
    request: NextRequest,
    { params }: { params: Promise<{ userId: string }> }
) {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
        return NextResponse.json(
            ApiResponse.unauthenticated("User not authenticated"),
            { status: 401 }
        );
    }
    // logic for deactivating user
    const { userId } = await params
    if (!userId) {
        return NextResponse.json(
            ApiResponse.missingParameter("Missing userId parameter"),
            { status: 400 }
        );
    }
    const id = Number(userId);
    if (!Number.isInteger(id) || id <= 0) {
        return NextResponse.json(
            ApiResponse.invalidParameter("Invalid userId parameter"),
            { status: 400 }
        );
    }
    if (id !== currentUser.id) {
        return NextResponse.json(
            ApiResponse.unauthorized("Solo puedes desactivar tu propia cuenta."),
            { status: 403 }
        );
    }
    const user = await getUser(id);
    if (!user) {
        return NextResponse.json(
            ApiResponse.notFound("User not found"),
            { status: 404 }
        );
    }
    const updatedUser = await prisma.user.update({
        where: {
            id: Number(userId)
        },
        data: {
            state: false
        },
        select: {
            id: true,
            name: true,
            email: true,
            last_name: true,
            phone: true,
            state: true,
            appointments: { where: { state: true }, omit: privateAppointmentFields },
            businesses: { where: { state: true } }
        }
    })
    return NextResponse.json(
        ApiResponse.success("User deactivated successfully", { user: updatedUser }),
        { status: 200 }
    );
}
async function getUser(
    userId: number,
    appointments = false,
    businesses = false
) {
    return prisma.user.findUnique({
        where: {
            id: userId, state: true
        },
        select: {
            id: true,
            name: true,
            email: true,
            appointments: appointments ? { where: { state: true }, omit: privateAppointmentFields } : false,
            businesses: businesses ? { where: { state: true } } : false
        }
    });
}
export const GET = apiEndpoint(handleGET, "user/[userId]", "GET");
export const PUT = apiEndpoint(handlePUT, "user/[userId]", "PUT");
export const DELETE = apiEndpoint(handleDELETE, "user/[userId]", "DELETE");
