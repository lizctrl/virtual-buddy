import { afterEach, describe, expect, it, vi } from "vitest";
import { apiGet, apiPost } from "@/app/lib/api/client";
import { apiErrorMessage } from "@/app/lib/api/error-messages";
import { ApiResponseCode } from "@/app/lib/api/responses";

afterEach(() => vi.unstubAllGlobals());

describe("VB-22 Spanish API presentation", () => {
    it.each(["2026-12-16", "2027-01-01", "2028-02-29"])("preserves the conflicting date in the reviewed 409 template: %s", async date => {
        const message = `El ${date} se cruza con otro turno personalizado, bloqueo o reserva.`;
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: "InvalidParameter", message, data: null }), { status: 409 })));
        expect(await apiPost("/api/v1/business-schedule", {})).toEqual({ ok: false, status: 409, code: "InvalidParameter", data: null, message });
    });
    it.each([
        "El 2026-12-16 se cruza con otro turno personalizado, bloqueo o reserva. Prisma secret",
        "Prisma secret El 2026-12-16 se cruza con otro turno personalizado, bloqueo o reserva.",
        "El 2026-12-16\nse cruza con otro turno personalizado, bloqueo o reserva.",
        "El <script>secret</script> se cruza con otro turno personalizado, bloqueo o reserva.",
        "El 2026-1-1 se cruza con otro turno personalizado, bloqueo o reserva.",
        "El 2026-13-01 se cruza con otro turno personalizado, bloqueo o reserva.",
        "El 2026-00-10 se cruza con otro turno personalizado, bloqueo o reserva.",
        "El 2026-12-32 se cruza con otro turno personalizado, bloqueo o reserva.",
        "El 2026-12-00 se cruza con otro turno personalizado, bloqueo o reserva.",
        "El 2026-12-16 se cruza con otro turno personalizado, bloqueo o reserva.\nsecret"
    ])("rejects unreviewed variations of the date conflict: %s", raw => {
        expect(apiErrorMessage(409, null, raw)).toBe(apiErrorMessage(409, null, null));
    });
    it.each([400, 403, 404, 429, 500, 503])("does not accept the conflict template at HTTP %i", status => {
        const raw = "El 2026-12-16 se cruza con otro turno personalizado, bloqueo o reserva.";
        expect(apiErrorMessage(status, null, raw)).toBe(apiErrorMessage(status, null, null));
    });
    it.each([
        "Cita no encontrada.", "Negocio no encontrado.", "Servicio no encontrado.",
        "Bloqueo no encontrado.", "Disponibilidad no encontrada.",
        "Emprendimiento no encontrado.", "Cliente del negocio no encontrado."
    ])("preserves a reviewed Spanish 404 through the API client: %s", async message => {
        vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ code: "NotFound", message, data: null }), { status: 404 })));
        expect(await apiGet("/api/v1/business/22")).toEqual({ ok: false, status: 404, code: "NotFound", data: null, message });
        expect(apiErrorMessage(500, null, message)).toBe(apiErrorMessage(500, null, null));
        expect(apiErrorMessage(404, null, message + " secret")).toBe(apiErrorMessage(404, null, null));
    });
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
    it("announces a missing session except for auth routes", async () => {
        const dispatchEvent = vi.fn();
        vi.stubGlobal("window", { dispatchEvent });
        vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 401 })));
        await apiPost("/api/v1/auth/login", {});
        await apiGet("/api/v1/auth/me");
        expect(dispatchEvent).not.toHaveBeenCalled();
        await apiGet("/api/v1/catalog");
        expect(dispatchEvent).toHaveBeenCalledOnce();
    });
    it("does not alter success payloads or bare authenticated account responses", async () => {
        vi.stubGlobal("fetch", vi.fn()
            .mockResolvedValueOnce(new Response(JSON.stringify({ code: "Success", message: "Created", data: { appointment: { id: 7 } } })))
            .mockResolvedValueOnce(new Response(JSON.stringify({ id: 4, name: "QA" }))));
        expect(await apiPost("/api/v1/appointment", {})).toEqual({ ok: true, data: { appointment: { id: 7 } }, message: "Created" });
        expect(await apiGet("/api/v1/auth/me")).toEqual({ ok: true, data: { id: 4, name: "QA" }, message: "" });
    });
});
