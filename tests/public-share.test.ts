import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import PublicShare from "@/app/components/directory/PublicShare";
import { deliverPublicLink, publicShareData, whatsappShareUrl } from "@/app/lib/public-share";

const target = { kind: "service" as const, id: 12, name: "Corte & barba" };
const data = publicShareData(target, "https://virtualbuddy.example")!;

describe("public booking links", () => {
    it("builds only public business/service routes and strips private query/hash context", () => {
        const origin = "https://virtualbuddy.example/profile?token=secret&email=private@example.test#contact";
        expect(publicShareData(target, origin)?.url).toBe("https://virtualbuddy.example/services/12");
        const business = publicShareData({ ...target, kind: "business" }, origin)!;
        expect(business.url).toBe("https://virtualbuddy.example/businesses/12");
        expect(JSON.stringify(business)).not.toMatch(/secret|private@example|profile|#contact/);
    });
    it("rejects malformed ids, origins and credential-bearing links", () => {
        for (const id of [0, -1, 1.5, NaN, Infinity, 2_147_483_648]) expect(publicShareData({ ...target, id }, "https://virtualbuddy.example")).toBeNull();
        for (const origin of ["", "javascript:alert(1)", "data:text/html,x", "https://user:secret@virtualbuddy.example"])
            expect(publicShareData(target, origin)).toBeNull();
    });
    it("encodes WhatsApp text as one parameter without a recipient or private context", () => {
        const url = new URL(whatsappShareUrl(data));
        expect(url.origin).toBe("https://wa.me");
        expect([...url.searchParams.keys()]).toEqual(["text"]);
        expect(url.searchParams.get("text")).toBe(`${data.text}\n${data.url}`);
        expect(url.pathname).toBe("/");
    });
    it("provides labeled native and copy controls during server rendering", () => {
        const html = renderToStaticMarkup(createElement(PublicShare, target));
        expect(html).toContain("Compartir Corte &amp; barba");
        expect(html).toContain("Copiar enlace");
        expect(html).toContain('role="status"');
        expect(html).not.toContain("https://wa.me"); // The browser origin is unknown during SSR.
    });
});

describe("sharing capability outcomes", () => {
    it("uses native sharing without also copying", async () => {
        const share = vi.fn().mockResolvedValue(undefined), copy = vi.fn();
        expect(await deliverPublicLink(data, { share, copy })).toBe("shared");
        expect(share).toHaveBeenCalledWith(data);
        expect(copy).not.toHaveBeenCalled();
    });
    it("treats cancellation as neutral and does not copy after it", async () => {
        const share = vi.fn().mockRejectedValue({ name: "AbortError" }), copy = vi.fn();
        expect(await deliverPublicLink(data, { share, copy })).toBe("cancelled");
        expect(copy).not.toHaveBeenCalled();
    });
    it("copies when native sharing is unavailable or fails", async () => {
        const copy = vi.fn().mockResolvedValue(undefined);
        expect(await deliverPublicLink(data, { copy })).toBe("copied");
        expect(copy).toHaveBeenCalledWith(data.url);
        expect(await deliverPublicLink(data, { share: vi.fn().mockRejectedValue(new Error("unsupported")), copy })).toBe("copied");
    });
    it("offers manual copying when the clipboard is missing or denied", async () => {
        expect(await deliverPublicLink(data, {})).toBe("manual");
        expect(await deliverPublicLink(data, { copy: vi.fn().mockRejectedValue(new Error("denied")) })).toBe("manual");
    });
});
