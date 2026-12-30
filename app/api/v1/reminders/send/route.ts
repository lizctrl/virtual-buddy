import { createHash, timingSafeEqual } from "node:crypto";
import { apiEndpoint } from "@/app/lib/api/endpoint";
import { ApiResponse } from "@/app/lib/api/responses";
import { sendAppointmentReminders } from "@/app/lib/appointment-reminders";

export const maxDuration = 60;

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Called by the scheduler, never by a person: Vercel Cron sends GET with `Authorization: Bearer CRON_SECRET`. */
async function handleGET(request: Request) {
    const secret = process.env.CRON_SECRET;
    if (!secret || !timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`))) {
        return Response.json(ApiResponse.unauthenticated("Tarea no autorizada."), { status: 401 });
    }
    return Response.json(ApiResponse.success("Recordatorios revisados.", await sendAppointmentReminders()), { headers: { "Cache-Control": "no-store" } });
}

export const GET = apiEndpoint(handleGET, "reminders/send", "GET");
