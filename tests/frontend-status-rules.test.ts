import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { eventTone, toneFor, type Appointment } from "@/app/components/dashboard/agenda-events";

describe("CONSTITUTION: status colours", () => {
    it.each([
        ["confirmed", "success"], ["pending", "pending"], ["cancelled", "cancelled"], ["rejected", "cancelled"], ["block", "blocked"]
    ])("paints %s with %s", (status, token) => {
        expect(toneFor(status).dot).toBe(`bg-${token}-500`.replace("success-500", "success-600"));
    });
    it("shows a blocked group session as blocked, not confirmed", () => {
        const group = { status: "confirmed", group: { slotId: 1, capacity: 2, participants: [], blocked: true } } as unknown as Appointment;
        expect(eventTone(group)).toBe(toneFor("block"));
        expect(eventTone({ ...group, group: { ...group.group!, blocked: false } })).toBe(toneFor("confirmed"));
    });
    it.each(['[data-theme="light"] {', '[data-theme="dark"] {'])("keeps the text of each status readable (AA) in %s", selector => {
        const css = readFileSync("app/globals.css", "utf8").split(selector)[1];
        const light = (name: string) => {
            const hex = css.match(new RegExp(`--app-${name}:\\s*#([0-9a-fA-F]{6})`))![1];
            const [r, g, b] = hex.match(/../g)!.map(value => parseInt(value, 16) / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
            return .2126 * r + .7152 * g + .0722 * b + .05;
        };
        for (const [background, text] of [["pending-100", "pending-900"], ["cancelled-100", "cancelled-900"], ["blocked-100", "blocked-900"], ["blocked-200", "blocked-900"], ["group-100", "group-900"]])
            expect(Math.max(light(background), light(text)) / Math.min(light(background), light(text)), background).toBeGreaterThanOrEqual(4.5);
    });
});
