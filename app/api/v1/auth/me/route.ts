import { apiEndpoint } from "@/app/lib/api/endpoint";
import { commerceCapabilities } from "@/app/lib/commerce";
import { pendingLegal } from "@/app/lib/legal-acceptance";
import { getCurrentUser } from "@/app/lib/auth";
import { NextResponse } from "next/server";

async function handleGET() {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const [capabilities, legalPending] = await Promise.all([commerceCapabilities(user.id), pendingLegal(user.id)]);
    return NextResponse.json({ ...user, capabilities, legalPending });
}
export const GET = apiEndpoint(handleGET, "auth/me", "GET");
