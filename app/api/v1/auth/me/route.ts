import { apiEndpoint } from "@/app/lib/api/endpoint";
import { getCurrentUser } from "@/app/lib/auth";
import { NextResponse } from "next/server";

async function handleGET() {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json(user);
}
export const GET = apiEndpoint(handleGET, "auth/me", "GET");
