import { afterEach, describe, expect, it, vi } from "vitest";
import { apiGet, apiPost } from "@/app/lib/api/client";
import { apiErrorMessage } from "@/app/lib/api/error-messages";
import { ApiResponseCode } from "@/app/lib/api/responses";

afterEach(() => vi.unstubAllGlobals());

describe("VB-22 Spanish API presentation", () => {
    it.each([
        [401, "User not authenticated", "Inicia sesión para continuar."],
        [401, "Unauthorized", "Inicia sesión para continuar."],
        [404, "Service not found", "Servicio no encontrado."],
        [400, "Missing name field", "Revisa el campo: nombre."],
        [400, "Revisa el campo durationMinutes.", "Revisa el campo: duración."],
        [400, "Invalid serviceId parameter", "Revisa el campo: servicio."],
        [400, "endTime must be after startTime", "La hora de fin debe ser posterior a la de inicio."]
    ])("translates a known message without raw field names: %i %s", (status, raw, expected) => {
        expect(apiErrorMessage(status, null, raw)).toBe(expected);
    });
    it.each([
        [401, "Correo o contraseña incorrectos."],
        [403, "No puedes reservar en este negocio."],
        [409, "Ese horario ya no está disponible. Elige otro."],
        [409, "Esta disponibilidad tiene reservas. Cancélalas explícitamente antes de modificarla."],
        [400, "El nombre admite hasta 100 caracteres."]
    ])("preserves reviewed actionable Spanish domain message: %i", (status, raw) => {
        expect(apiErrorMessage(status, null, raw)).toBe(raw);
    });
    it.each([400, 401, 403, 404, 409, 413, 422, 429, 500, 503])("never renders unknown/internal response text at HTTP %i", status => {
        const secret = 'PrismaClientKnownRequestError P2002 postgres://secret@host/db <script>debug</script>';
        const message = apiErrorMessage(status, null, secret);
        expect(message).not.toMatch(/Prisma|P2002|postgres|secret|script/);
        expect(message.length).toBeGreaterThan(15);
    });
    it("does not turn forbidden into unauthenticated or conflict into availability", () => {
        expect(apiErrorMessage(403, null, "Unauthorized")).toBe("No tienes permiso para realizar esta acción.");
        expect(apiErrorMessage(409, null, null)).not.toContain("horario");
    });
    it("uses sorting/range codes for malformed or unknown validation text", () => {
        expect(apiErrorMessage(400, ApiResponseCode.InvalidSorting, "Invalid sortBy parameter. Allowed fields: secret")).toBe("Revisa el orden de los resultados.");
        expect(apiErrorMessage(400, ApiResponseCode.InvalidRange, null)).toBe("Revisa el rango de fechas o valores.");
    });
    it.each([400, 401, 403, 404, 409, 429, 503])("keeps the failure union, status and code at HTTP %i", async status => {
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: "InvalidParameter", message: "Unknown error secret", data: { private: true } }), { status })));
        const result = await apiPost("/api/v1/appointment", { serviceId: 1 });
        expect(result).toMatchObject({ ok: false, data: null, status, code: "InvalidParameter" });
        expect(result.message).not.toContain("secret");
    });
    it("handles bare errors, non-JSON bodies and network failures in Spanish", async () => {
        vi.stubGlobal("fetch", vi.fn()
            .mockResolvedValueOnce(new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 }))
            .mockResolvedValueOnce(new Response("<html>internal secret</html>", { status: 502 }))
            .mockRejectedValueOnce(new Error("private DNS detail")));
        const bare = await apiGet("/api/v1/auth/me");
        expect(bare).toMatchObject({ ok: false, status: 401, code: null, message: "Inicia sesión para continuar." });
        const gateway = await apiGet("/api/v1/directory");
        expect(gateway).toMatchObject({ ok: false, status: 502 });
        expect(gateway.message).not.toMatch(/html|internal|secret/);
        const network = await apiGet("/api/v1/directory");
        expect(network).toMatchObject({ ok: false, status: 0, code: null });
        expect(network.message).toContain("Revisa tu conexión");
    });
    it("does not alter success payloads or bare authenticated account responses", async () => {
        vi.stubGlobal("fetch", vi.fn()
            .mockResolvedValueOnce(new Response(JSON.stringify({ code: "Success", message: "Created", data: { appointment: { id: 7 } } })))
            .mockResolvedValueOnce(new Response(JSON.stringify({ id: 4, name: "QA" }))));
        expect(await apiPost("/api/v1/appointment", {})).toEqual({ ok: true, data: { appointment: { id: 7 } }, message: "Created" });
        expect(await apiGet("/api/v1/auth/me")).toEqual({ ok: true, data: { id: 4, name: "QA" }, message: "" });
    });
});
