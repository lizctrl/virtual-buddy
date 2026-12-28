import { expect, it } from "vitest";
import { timeUntil } from "@/app/components/dashboard/agenda-events";

const start = new Date("2026-12-28T04:00:00Z"); // 10:00 p. m. del 27 en Costa Rica
const end = new Date("2026-12-28T04:30:00Z");
it.each([
    ["2026-12-28T04:30:00Z", ""],
    ["2026-12-28T04:00:00Z", "En curso"],
    ["2026-12-28T03:59:00Z", "Hoy, en 1 minuto"],
    ["2026-12-28T03:35:00Z", "Hoy, en 25 minutos"],
    ["2026-12-28T03:00:00Z", "Hoy, en 1 hora"],
    ["2026-12-28T02:07:00Z", "Hoy, en 1 h 53 min"],
    ["2026-12-27T06:00:00Z", "Hoy, en 22 horas"],
    ["2026-12-27T05:59:00Z", "Mañana"],
    ["2026-12-25T18:00:00Z", "En 2 días"]
])("at %s says %j", (now, text) => expect(timeUntil(start, end, new Date(now))).toBe(text));
