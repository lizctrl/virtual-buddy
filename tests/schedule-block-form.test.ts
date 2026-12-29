import { describe, expect, it } from "vitest";
import { blockText, spokenTime } from "@/app/components/dashboard/schedule-block-form";

describe("block wording", () => {
    const text = (start: string, end: string) => blockText(`${start}:00-06:00`, `${end}:00-06:00`).replaceAll("\u00a0", " ");
    it("reads like a person would say it, with an exclusive end", () => {
        expect(text("2026-12-29T12:00", "2026-12-29T15:30")).toBe("el martes 29 de diciembre, de 12:00 pm a 3:30 pm");
        expect(text("2026-12-29T00:00", "2026-12-30T00:00")).toBe("el martes 29 de diciembre, todo el día");
        expect(text("2027-01-04T00:00", "2027-01-09T00:00")).toBe("del lunes 4 al viernes 8 de enero");
        expect(text("2026-12-30T00:00", "2027-01-03T00:00")).toBe("del miércoles 30 de diciembre al sábado 2 de enero");
        expect(text("2026-12-29T22:00", "2026-12-30T00:00")).toBe("el martes 29 de diciembre, de 10:00 pm a medianoche");
        expect(text("2026-12-29T22:00", "2026-12-30T06:00")).toBe("desde el martes 29 de diciembre a las 10:00 pm hasta el miércoles 30 de diciembre a las 6:00 am");
        expect(text("2026-12-29T13:00", "2026-12-31T00:00")).toBe("desde el martes 29 de diciembre a la 1:00 pm hasta el miércoles 30 de diciembre a medianoche");
        expect(spokenTime(30)).toBe("12:30\u00a0am");
    });
});
