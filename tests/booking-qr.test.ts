import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PNG } from "pngjs";
import jsQR from "jsqr";
import { createBookingQr } from "@/app/lib/booking-qr";
import BookingQr from "@/app/components/directory/BookingQr";

describe("VB-70 public booking QR", () => {
    it.each(["business", "service"] as const)("decodes the actual PNG into the exact public %s URL", async kind => {
        const result = await createBookingQr({ kind, id: 23, name: "Negocio público" },
            "https://virtualbuddy.example/profile?token=private&email=secret@example.test#contact");
        const png = PNG.sync.read(Buffer.from(result.png.split(",")[1], "base64"));
        const decoded = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
        const route = kind === "business" ? "businesses" : "services";
        expect(decoded?.data).toBe(`https://virtualbuddy.example/${route}/23`);
        expect(decoded?.data).toBe(result.url);
        expect(result.filename).toBe(`virtual-buddy-${kind}-23-qr.png`);
        expect(png.width).toBe(1024);
        expect(result.url).not.toMatch(/token|email|contact|profile|secret/);
    });
    it("rejects invalid destinations before producing an image", async () => {
        const target = { kind: "service" as const, id: 23, name: "Servicio" };
        for (const origin of ["", "javascript:alert(1)", "https://user:password@example.test"])
            await expect(createBookingQr(target, origin)).rejects.toThrow();
        await expect(createBookingQr({ ...target, id: -1 }, "https://virtualbuddy.example")).rejects.toThrow();
    });
    it("keeps a labeled disclosure and waits for a valid origin during SSR", () => {
        const html = renderToStaticMarkup(createElement(BookingQr, {
            target: { kind: "service", id: 23, name: "Servicio" }, origin: ""
        }));
        expect(html).toContain("Código QR");
        expect(html).toContain('aria-expanded="false"');
        expect(html).toContain('disabled=""');
        expect(html).not.toContain("data:image");
    });
});
