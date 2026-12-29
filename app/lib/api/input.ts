import { parseDay, weekDays } from "@/app/lib/calendar";
import { imageError, imageKinds, isImageKind, megabytes } from "@/app/lib/business-image";

export const maxJsonBytes = 65_536;

export class ApiInputError extends Error {
    constructor(message: string, readonly status: 400 | 413 = 400) {
        super(message);
    }
}

const idFields = new Set(["id", "businessId", "ownerId", "userId", "catalogId", "serviceId", "inventoryId", "venueId", "slotId", "flexibleSlotId", "externalClientId"]);
const textLimits: Record<string, number> = {
    name: 100, last_name: 100, email: 254, password: 100, phone: 50,
    description: 1000, reason: 500, internalNote: 1000, picture: 2048
};
const requiredFields: Record<string, string[]> = {
    "catalog:POST": ["name", "businessId"], "catalog/[catalogId]:PUT": ["name"],
    "service:POST": ["name", "catalogId"], "service/[serviceId]:PUT": ["durationMinutes"],
    "inventory:POST": ["businessId"], "inventory/[inventoryId]:PUT": ["businessId"],
    "item:POST": ["name", "description", "cost", "quantity", "inventoryId"],
    "item/[itemId]:PUT": ["inventoryId"]
};

export function positiveId(value: unknown): value is number {
    return typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 2_147_483_647;
}

function invalid(field: string): never {
    throw new ApiInputError("Revisa el campo " + field + ".");
}

function integer(value: unknown, minimum: number, maximum: number) {
    return typeof value === "number" && Number.isInteger(value) && value >= minimum && value <= maximum;
}

function record(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function validateWriteBody(body: unknown, resource: string, method: string) {
    if (!record(body)) throw new ApiInputError("Envía un objeto JSON válido.");
    for (const field of requiredFields[resource + ":" + method] ?? []) {
        if (body[field] === undefined) invalid(field);
    }
    for (const [field, value] of Object.entries(body)) {
        // Null means "not defined": any venue, and any service only when publishing dates.
        const optional = field === "venueId" || (field === "serviceId" && resource === "business-schedule" && method === "POST");
        if (idFields.has(field) && !(optional && value === null) && !positiveId(value)) invalid(field);
        if (field in textLimits && (typeof value !== "string" || value.length > textLimits[field])) invalid(field);
        if (field === "name" && typeof value === "string" && !value.trim()) invalid(field);
        if (["state", "replacesWeekly"].includes(field) && typeof value !== "boolean") invalid(field);
        if (["durationMinutes", "capacity"].includes(field) && !integer(value, 1, field === "durationMinutes" ? 480 : 2_147_483_647)) invalid(field);
        if (["cost", "quantity"].includes(field) && !integer(value, 0, 2_147_483_647)) invalid(field);
        if (field === "cantonCode" && value !== null && !positiveId(value)) invalid(field);
        if (field === "date" && !parseDay(value)) invalid(field);
        if (field === "weekDay" && (typeof value !== "string" || !weekDays.includes(value))) invalid(field);
        if (["startTime", "endTime"].includes(field)) {
            if (typeof value !== "string" || !(/^([01]\d|2[0-3]):[0-5]\d$/.test(value) ||
                (/^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(+new Date(value))))) invalid(field);
        }
        if (field === "dueDate" && (typeof value !== "string" || !parseDay(value.slice(0, 10)) ||
            !/(Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(+new Date(value)))) invalid(field);
    }
    const statuses: Record<string, string[]> = {
        appointment: ["confirmed", "cancelled", "rejected"],
        availability: ["available", "blocked", "unavailable"],
        moderation: ["active", "banned"]
    };
    const allowed = statuses[resource.split("/")[0]];
    if (body.status !== undefined && allowed && !allowed.includes(String(body.status))) invalid("status");
    if (body.dates !== undefined && (!Array.isArray(body.dates) || body.dates.length > 62 || !body.dates.every(parseDay))) invalid("dates");
    if (body.serviceIds !== undefined && !(body.serviceIds === null && resource === "business-schedule/weekly") && (!Array.isArray(body.serviceIds) || body.serviceIds.length > 100 || !body.serviceIds.every(positiveId))) invalid("serviceIds");
    if (body.days !== undefined && (!Array.isArray(body.days) || body.days.length > 7)) invalid("days");
    if (body.hours !== undefined && (!Array.isArray(body.hours) || body.hours.length > 1440)) invalid("hours");
    if (body.mode !== undefined && !["INTERVALS", "EXACT", "GROUP"].includes(String(body.mode))) invalid("mode");
    return body;
}

/** Lee una copia sin pasar del límite: el handler todavía puede leer el cuerpo original. */
async function readLimited(request: Request, limit: number, tooLarge: string) {
    const size = Number(request.headers.get("content-length") ?? 0);
    if (!Number.isFinite(size) || size < 0) throw new ApiInputError("Tamaño de solicitud inválido.");
    if (size > limit) throw new ApiInputError(tooLarge, 413);
    const reader = request.clone().body?.getReader();
    if (!reader) return null;
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    try {
        for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            bytes += value.length;
            if (bytes > limit) {
                void reader.cancel().catch(() => undefined);
                throw new ApiInputError(tooLarge, 413);
            }
            chunks.push(value);
        }
    } finally {
        reader.releaseLock();
    }
    const buffer = new Uint8Array(bytes);
    let offset = 0;
    for (const chunk of chunks) { buffer.set(chunk, offset); offset += chunk.length; }
    return buffer;
}

export async function readUpload(request: Request) {
    const kind = new URL(request.url).pathname.split("/").at(-1);
    const limit = imageKinds[isImageKind(kind) ? kind : "logo"].stored;
    const file = await readLimited(request, limit, `La imagen optimizada admite hasta ${megabytes(limit)}.`);
    if (!file?.length) throw new ApiInputError(imageError);
}

export async function readJsonObject(request: Request) {
    if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "")) {
        // Existing direct handler tests omit Content-Type. Browser writes use JSON.
        if (request.headers.has("content-type")) throw new ApiInputError("Usa Content-Type application/json.");
    }
    try {
        const buffer = await readLimited(request, maxJsonBytes, "El JSON admite hasta 64 KiB.");
        if (!buffer) throw new ApiInputError("Envía un objeto JSON.");
        const body: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(buffer));
        if (!record(body)) throw new ApiInputError("Envía un objeto JSON válido.");
        return body;
    } catch (error) {
        if (error instanceof ApiInputError) throw error;
        throw new ApiInputError("Envía un objeto JSON válido.");
    }
}

export async function validateRouteParameters(request: Request, context: unknown) {
    if (record(context) && "params" in context) {
        const params = await context.params;
        if (record(params)) {
            for (const [key, value] of Object.entries(params)) {
                if (key.endsWith("Id") && (typeof value !== "string" || !/^\d+$/.test(value) || !positiveId(Number(value)))) invalid(key);
            }
        }
    }
    const query = new URL(request.url).searchParams;
    if (query.size > 100) throw new ApiInputError("Demasiados parámetros.");
    for (const [key, value] of query) {
        if ((idFields.has(key) || ["idFrom", "idTo", "excludedId", "excludedIds"].includes(key)) &&
            (!/^\d+$/.test(value) || !positiveId(Number(value)))) invalid(key);
        if (value.length > 2048) invalid(key);
        if (["from", "to", "dateFrom", "dateTo", "dueDateFrom", "dueDateTo", "createTimeFrom", "createTimeTo", "excludedDueDate", "excludedCreateTime"].includes(key)) {
            if (!parseDay(value.slice(0, 10)) || !Number.isFinite(+new Date(value))) invalid(key);
        }
    }
}
