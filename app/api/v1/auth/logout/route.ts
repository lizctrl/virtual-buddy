import { apiEndpoint } from "@/app/lib/api/endpoint";
import { NextResponse } from "next/server";

async function handlePOST(request: Request) {
    void request;
    const response = NextResponse.json({ message: "Logged out successfully" }, { status: 200 });
    response.cookies.delete("token");
    return response;
}
export const POST = apiEndpoint(handlePOST, "auth/logout", "POST");
