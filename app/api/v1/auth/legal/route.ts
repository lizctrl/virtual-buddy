import { apiEndpoint } from "@/app/lib/api/endpoint";
import { legalAcceptanceError, legalAcceptancesInput } from "@/app/lib/api/auth-input";
import { ApiResponse } from "@/app/lib/api/responses";
import { getCurrentUser } from "@/app/lib/auth";
import { prisma } from "@/app/lib/db";
import { NextRequest, NextResponse } from "next/server";

/** Records the current texts for the signed-in account only. Repeating it keeps the first date. */
async function handlePOST(request: NextRequest) {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });
    const acceptances = legalAcceptancesInput(await request.json().catch(() => null));
    if (!acceptances) return NextResponse.json(ApiResponse.invalidParameter(legalAcceptanceError), { status: 400 });
    await prisma.legalAcceptance.createMany({ data: acceptances.map(row => ({ ...row, userId: user.id })), skipDuplicates: true });
    return NextResponse.json(ApiResponse.success("Aceptación guardada.", { legalPending: [] }));
}
export const POST = apiEndpoint(handlePOST, "auth/legal", "POST");
