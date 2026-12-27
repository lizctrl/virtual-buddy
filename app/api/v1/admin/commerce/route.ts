import { apiEndpoint } from "@/app/lib/api/endpoint";
import { ApiResponse } from "@/app/lib/api/responses";
import { getCurrentUser } from "@/app/lib/auth";
import { adminCommerceOverview, applyCommerceAction, commerceResponse, requireSuperAdmin } from "@/app/lib/commerce";
async function handleGET(request: Request) {
    return commerceResponse(async () => {
        const user = await getCurrentUser();
        if (!user) return Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });
        await requireSuperAdmin(user.id);
        return Response.json(ApiResponse.success("Administración comercial.", await adminCommerceOverview(new URL(request.url).searchParams)));
    });
}
async function handlePOST(request: Request) {
    return commerceResponse(async () => {
        const user = await getCurrentUser();
        if (!user) return Response.json(ApiResponse.unauthenticated("Inicia sesión."), { status: 401 });
        return Response.json(ApiResponse.success("Operación comercial registrada.", await applyCommerceAction(user.id, await request.json())));
    });
}
export const GET = apiEndpoint(handleGET, "admin/commerce", "GET");
export const POST = apiEndpoint(handlePOST, "admin/commerce", "POST");
