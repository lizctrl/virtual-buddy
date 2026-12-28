import { apiEndpoint } from "@/app/lib/api/endpoint";
import { commerceCapabilities } from "@/app/lib/commerce";
import { pendingLegal } from "@/app/lib/legal-acceptance";
import { getCurrentUser, sessionSecondsLeft } from "@/app/lib/auth";
import { NextResponse, type NextRequest } from "next/server";

async function handleGET(request: NextRequest) {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const [capabilities, legalPending] = await Promise.all([commerceCapabilities(user.id), pendingLegal(user.id)]);
    return NextResponse.json({ ...user, capabilities, legalPending, sessionSeconds: sessionSecondsLeft(request.cookies.get("token")?.value) });
}
export const GET = apiEndpoint(handleGET, "auth/me", "GET");
