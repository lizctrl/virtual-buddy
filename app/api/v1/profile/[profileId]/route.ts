import { apiEndpoint } from "@/app/lib/api/endpoint";
/// api/profile/[profileId]&picture=true&user=true

import { parseBoolean } from "@/app/lib/api/boolean";
import { ApiResponse } from "@/app/lib/api/responses";
import { getCurrentUser } from "@/app/lib/auth";
import { parseProfilePicture } from "@/app/lib/profile-picture";
import { prisma } from "@/app/lib/db";
import { NextRequest, NextResponse } from "next/server";

async function handleGET(req: NextRequest, { params }: { params: Promise<{ profileId: string }> }) {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
        return NextResponse.json(
            ApiResponse.unauthenticated("User not authenticated"),
            { status: 401 }
        );
    }
    const { profileId } = await params
    if (!profileId) {
        return NextResponse.json(
            ApiResponse.missingParameter("Missing profileId parameter"),
            { status: 400 }
        );
    }

    const id = Number(profileId);
    if (!Number.isInteger(id) || id <= 0) {
        return NextResponse.json(
            ApiResponse.invalidParameter("Invalid profileId parameter"),
            { status: 400 }
        );
    }
    const searchParams = req.nextUrl.searchParams;
    const pictureResult = parseBoolean(searchParams, "picture");
    if (!pictureResult.success) {
        return NextResponse.json(
            ApiResponse.invalidParameter(pictureResult.error),
            { status: 400 }
        );
    }
    const picture = pictureResult.value ?? false;

    const userResult = parseBoolean(searchParams, "user");
    if (!userResult.success) {
        return NextResponse.json(
            ApiResponse.invalidParameter(userResult.error),
            { status: 400 }
        );
    }
    const user = userResult.value ?? false;

    const profile = await getProfile(id, currentUser.id, user, picture);
    if (!profile) {
        return NextResponse.json(
            ApiResponse.notFound("Profile not found"),
            { status: 404 }
        );
    }

    return NextResponse.json(
        ApiResponse.success("Profile retrieved successfully", { profile }),
        { status: 200 }
    );
}
async function handlePUT(
    req: NextRequest,
    { params }: { params: Promise<{ profileId: string }> }
) {

    const currentUser = await getCurrentUser();
    if (!currentUser) {
        return NextResponse.json(
            ApiResponse.unauthenticated("User not authenticated"),
            { status: 401 }
        );
    }
    const { profileId } = await params
    if (!profileId) {
        return NextResponse.json(
            ApiResponse.missingParameter("Missing profileId parameter"),
            { status: 400 }
        );
    }
    const id = Number(profileId);
    if (!Number.isInteger(id) || id <= 0) {
        return NextResponse.json(
            ApiResponse.invalidParameter("Invalid profileId parameter"),
            { status: 400 }
        );
    }

    const profile = await getProfile(id, currentUser.id);

    if (!profile) {
        return NextResponse.json(
            ApiResponse.notFound("Profile not found"),
            { status: 404 }
        );
    }
    const data = await req.json().catch(() => null);
    const picture = parseProfilePicture(data?.picture);
    if (picture === null) {
        return NextResponse.json(ApiResponse.invalidParameter("Usa una dirección de imagen que empiece con https:// o http://."), { status: 400 });
    }
    // database
    const updatedProfile = await prisma.profile.update({
        where: { id, userId: currentUser.id, state: true },
        data: {
            picture
        },
        select: {
            id: true,
            createTime: true,
            picture: true,
            userId: true,
            state: true
        }
    })
    return NextResponse.json(
        ApiResponse.success("Profile updated successfully", { profile: updatedProfile }),
        { status: 200 }
    );
}
async function handleDELETE(
    req: NextRequest,
    { params }: { params: Promise<{ profileId: string }> }
) {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
        return NextResponse.json(
            ApiResponse.unauthenticated("User not authenticated"),
            { status: 401 }
        );
    }
    const { profileId } = await params
    if (!profileId) {
        return NextResponse.json(
            ApiResponse.missingParameter("Missing profileId parameter"),
            { status: 400 }
        );
    }
    const id = Number(profileId);
    if (!Number.isInteger(id) || id <= 0) {
        return NextResponse.json(
            ApiResponse.invalidParameter("Invalid profileId parameter"),
            { status: 400 }
        );
    }
    const profile = await getProfile(id, currentUser.id);
    if (!profile) {
        return NextResponse.json(
            ApiResponse.notFound("Profile not found"),
            { status: 404 }
        );
    }
    const updatedProfile = await prisma.profile.update({
        where: { id, userId: currentUser.id, state: true },
        data: { state: false }
    });
    return NextResponse.json(
        ApiResponse.success("Profile deleted successfully", { profile: updatedProfile }),
        { status: 200 }
    );
}

async function getProfile(profileId: number, userId: number, user: boolean = false, picture: boolean = false) {
    return prisma.profile.findUnique({
        where: {
            id: profileId, userId, state: true
        },
        select: {
            id: true,
            createTime: true,
            picture,
            userId: true,
            state: true,
            user: user ? {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    last_name: true,
                    state: true,
                    phone: true,
                    businesses: { where: { state: true } },
                    appointments: { where: { state: true } },
                    moderations: { select: { id: true, createTime: true, userId: true, businessId: true, status: true, state: true } },
                    profiles: { where: { state: true } }
                }
            } : false
        }
    });
}
export const GET = apiEndpoint(handleGET, "profile/[profileId]", "GET");
export const PUT = apiEndpoint(handlePUT, "profile/[profileId]", "PUT");
export const DELETE = apiEndpoint(handleDELETE, "profile/[profileId]", "DELETE");
