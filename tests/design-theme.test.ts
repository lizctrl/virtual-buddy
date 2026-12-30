import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
const css = readFileSync("app/globals.css", "utf8");
function color(name: string) {
    const value = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1];
    if (!value) throw new Error(`Missing token ${name}`);
    return value;
}
function luminance(hex: string) {
    const rgb = hex.slice(1).match(/../g)!.map(value => parseInt(value, 16) / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
    return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
}
function contrast(a: string, b: string) {
    const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (values[0] + .05) / (values[1] + .05);
}
describe("SaaS theme contrast and complete presentation coverage", () => {
    it.each([
        ["app-ink", "app-canvas"], ["app-muted", "app-surface"], ["app-muted", "app-canvas"], ["app-muted", "app-brand-soft"],
        ["app-surface", "app-brand"], ["app-surface", "app-brand-strong"],
        ["app-success", "app-success-soft"], ["app-warning", "app-warning-soft"],
        ["app-danger", "app-danger-soft"], ["app-brand-strong", "app-brand-soft"],
        ["app-sidebar-text", "app-sidebar"], ["app-sidebar-muted", "app-sidebar"],
        ["app-brand-deep", "app-sidebar-active"],
    ])("keeps normal text contrast at AA for %s on %s", (foreground, background) => {
        expect(contrast(color(foreground), color(background))).toBeGreaterThanOrEqual(4.5);
    });
    it("does not leave legacy violet utilities in any rendered screen", () => {
        function scan(path: string): string[] {
            return readdirSync(path, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? scan(join(path, entry.name)) : /\.(tsx|css)$/.test(entry.name) ? [join(path, entry.name)] : []);
        }
        for (const path of scan("app")) expect(readFileSync(path, "utf8"), path).not.toMatch(/(?:indigo|violet|purple|fuchsia)-[0-9]+|#(?:4338ca|7763df|eef2ff|f5f4fb)/i);
    });
});
