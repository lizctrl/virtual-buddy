import { apiEndpoint } from "@/app/lib/api/endpoint";
import { commerceCapabilities } from "@/app/lib/commerce";
import { getCurrentUser } from "@/app/lib/auth";
import { NextResponse } from "next/server";

async function handleGET() {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ ...user, capabilities: await commerceCapabilities(user.id) });
}
export const GET = apiEndpoint(handleGET, "auth/me", "GET");
