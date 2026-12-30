import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { contrast } from "@/app/lib/dashboard-accent";

const css = readFileSync("app/globals.css", "utf8");
function palette(selector: string) {
    const start = css.indexOf(selector + " {");
    return Object.fromEntries([...css.slice(start, css.indexOf("\n}", start)).matchAll(/--([\w-]+): (#[0-9A-F]{6});/gi)].map(match => [match[1], match[2].toLowerCase()]));
}
const light = palette(':root, [data-theme="light"]');
const themes = { light, dark: { ...light, ...palette('[data-theme="dark"]') } };

it("the dark theme redefines every colour that depends on the background", () => {
    const own = palette('[data-theme="dark"]');
    expect(Object.keys(light).filter(name => !(name in own))).toEqual(["app-identity"]);
});

it.each(Object.entries(themes))("%s: text reads on every surface", (_, colors) => {
    const c = (name: string) => colors[`app-${name}`];
    const pairs: [string, string][] = [];
    for (const under of ["canvas", "surface", "raised", "neutral-100", "brand-50", "brand-soft"]) for (const text of ["ink", "brand-strong", "brand-deep", "neutral-700"]) pairs.push([text, under]);
    for (const under of ["neutral-50", "neutral-100"]) pairs.push(["muted", under]);
    for (const under of ["canvas", "surface", "raised"]) for (const text of ["muted", "brand", "danger", "success", "warning"]) pairs.push([text, under]);
    for (const solid of ["brand", "brand-strong", "brand-deep", "danger", "danger-700", "success"]) pairs.push(["on-brand", solid]);
    for (const state of ["success", "warning", "group", "pending", "cancelled", "blocked"]) pairs.push([`${state}-900`, `${state}-100`]);
    pairs.push(["danger-800", "danger-50"], ["sidebar-text", "sidebar"], ["sidebar-muted", "sidebar"], ["sidebar-on-active", "sidebar-active"], ["sidebar-text", "sidebar-card"], ["sidebar-text", "sidebar-hover"]);
    const failed = pairs.map(([text, under]) => [text, under, contrast(c(text), c(under))] as const).filter(([, , ratio]) => ratio < 4.5);
    expect(failed).toEqual([]);
    // Bordes de los campos.
    expect(contrast(c("field"), c("surface"))).toBeGreaterThanOrEqual(3);
});

it("components never use a fixed white background or text over a themed colour", () => {
    // Se comprueba en los tokens: `bg-white` solo queda detrás de logos e imágenes de negocios.
    const files = ["app/components/ui/Button.tsx", "app/components/ui/Input.tsx", "app/components/ui/Select.tsx", "app/components/dashboard/panel-styles.ts", "app/components/dashboard/PanelSection.tsx"];
    for (const file of files) expect(readFileSync(file, "utf8"), file).not.toMatch(/\b(bg|text)-white\b/);
});
