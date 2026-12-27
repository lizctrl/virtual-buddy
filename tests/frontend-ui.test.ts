import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { authNavigation } from "@/app/lib/auth-navigation";
import { appointmentEnd, calendarEvents, eventRelatedName, groupCapacity, occupiedSeats, type Appointment } from "@/app/components/dashboard/agenda-events";
import type { AvailabilityEntry } from "@/app/lib/flexible-schedule";

const appointment = (id: number, status = "confirmed", slot = 10): Appointment => ({
    id, userId: id, serviceId: 1, flexibleSlotId: slot, status,
    dueDate: "2026-12-15T21:00:00.000Z", endsAt: "2026-12-15T22:00:00.000Z"
});
const entry: AvailabilityEntry = {
    id: 1, date: "2026-12-15", mode: "GROUP", replacesWeekly: false,
    hours: [{ start: "15:00" }], durationMinutes: 60, capacity: 3,
    venue: { id: 1, name: "Sede", address: null, information: null },
    service: { id: 1, name: "Taller" },
    slots: [{ id: 10, startsAt: "2026-12-15T21:00:00.000Z", endsAt: "2026-12-15T22:00:00.000Z", blocked: false, appointments: [] }]
};

describe("frontend navigation intent", () => {
    it("preserves a selected service across login/register regardless of business intent", () => {
        const login = authNavigation("/services/9301", "business");
        const query = new URLSearchParams(login.query);
        const register = authNavigation(query.get("next"), query.get("intent"));
        expect(register.destination).toBe("/services/9301");
        expect(register.intent).toBe("booking");
    });
    it("uses different entry screens without adding account roles", () => {
        expect(authNavigation(undefined, "business").destination).toBe("/dashboard");
        expect(authNavigation(undefined, undefined).destination).toBe("/explore");
    });
    it("rejects external, malformed and repeated-query destinations", () => {
        for (const value of ["https://evil.test", "//evil.test", "/services/1?next=https://evil.test", "/services/0", ["/services/1"], "/services/../dashboard"])
            expect(authNavigation(value, undefined).destination).toBe("/explore");
    });
});

describe("group calendar display projection", () => {
    it("renders one event for all reservations while preserving participant records", () => {
        const participants = [appointment(1), appointment(2, "pending"), appointment(3, "cancelled")];
        const events = calendarEvents(participants, [entry]);
        expect(events).toHaveLength(1);
        expect(events[0].group?.participants).toEqual(participants);
        expect(events[0].group?.capacity).toBe(3);
        expect(occupiedSeats(events[0].group!.participants)).toBe(2);
        expect(events[0].id).toBe(-10); // UI identity cannot become an API reservation id.
        expect(participants.map(row => row.id)).toEqual([1, 2, 3]);
    });
    it("shows a published session with no reservations and distinguishes separate slots", () => {
        const other: AvailabilityEntry = { ...entry, id: 2, slots: [{ ...entry.slots[0], id: 11 }] };
        const events = calendarEvents([], [entry, other]);
        expect(events).toHaveLength(2);
        expect(events.every(row => row.group?.participants.length === 0)).toBe(true);
    });
    it("keeps independent appointments and individual flexible slots separate", () => {
        const individual: AvailabilityEntry = { ...entry, mode: "EXACT" };
        expect(calendarEvents([appointment(1), appointment(2, "cancelled")], [individual])).toHaveLength(2);
    });
    it("never includes the owner's participant list in a personal calendar", () => {
        const mine = [appointment(1)];
        expect(calendarEvents(mine, [entry], true)).toBe(mine);
        expect(calendarEvents(mine, [entry], true)[0].group).toBeUndefined();
    });
    it("does not invent capacity for an archived group and releases cancelled seats", () => {
        const events = calendarEvents([appointment(1), appointment(2)], []);
        expect(events).toHaveLength(1);
        expect(events[0].group?.capacity).toBeNull();
        const updated = calendarEvents([appointment(1, "cancelled"), appointment(2)], [entry]);
        expect(occupiedSeats(updated[0].group!.participants)).toBe(1);
    });
});

describe("auth forms", () => {
    it("submit with POST so a pre-hydration submit never puts the password in the URL", () => {
        for (const file of ["app/components/auth/RegisterForm.tsx", "app/components/auth/LoginForm.tsx", "app/components/auth/ForgotPasswordForm.tsx", "app/components/auth/ResetPasswordForm.tsx"]) {
            const form = readFileSync(file, "utf8").match(/<form\b[^>]*>/)?.[0] ?? "";
            expect(form, file).toMatch(/method="post"/);
        }
    });
});

const session = { id: 10, mode: "GROUP" as const, capacity: 2, occupied: 2, remaining: 0,
    startsAt: "2026-12-15T21:00:00.000Z", endsAt: "2026-12-15T22:30:00.000Z" };

describe("VB-125 authorized session metadata", () => {
    it("shows a full personal session without projecting other participants", () => {
        const mine = [{ ...appointment(1), session, service: { name: "Taller", catalog: { business: { id: 1, name: "Estudio" } } } }];
        const events = calendarEvents(mine, [entry], true);
        expect(events).toBe(mine);
        expect(events[0].id).toBe(1);
        expect(events[0].group).toBeUndefined();
        expect(groupCapacity(events[0])).toMatchObject({ capacity: 2, occupied: 2, remaining: 0 });
        expect(eventRelatedName(events[0], true)).toContain("Estudio");
    });
    it("recognizes an archived group with only a cancelled reservation", () => {
        const row = { ...appointment(1, "cancelled"), session: { ...session, occupied: 0, remaining: 2 } };
        const events = calendarEvents([row], []);
        expect(events).toHaveLength(1);
        expect(events[0].group?.participants).toEqual([row]);
        expect(groupCapacity(events[0])).toMatchObject({ capacity: 2, occupied: 0, remaining: 2 });
    });
    it("does not classify explicit EXACT sessions as groups from row counts", () => {
        const rows = [appointment(1), appointment(2), appointment(3, "cancelled")]
            .map(row => ({ ...row, session: { ...session, mode: "EXACT" as const, capacity: 1 } }));
        expect(calendarEvents(rows, [])).toHaveLength(3);
        expect(groupCapacity(rows[0])).toBeNull();
    });
    it("keeps legacy single reservations unknown and uses metadata duration", () => {
        expect(groupCapacity({ ...appointment(1), session: null })).toBeNull();
        expect(appointmentEnd({ ...appointment(1), endsAt: null, session }).toISOString()).toBe(session.endsAt);
    });
});
