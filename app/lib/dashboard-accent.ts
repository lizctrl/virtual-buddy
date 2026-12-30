import type { CSSProperties } from "react";
import { accents, isHex, type Accent } from "./dashboard-layout";

type Rgb = [number, number, number];
const parse = (hex: string): Rgb => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16)) as Rgb;
const format = (color: Rgb) => "#" + color.map(value => Math.round(value).toString(16).padStart(2, "0")).join("");
/** `amount` de 0 a 1 hacia el otro color. */
const mix = (color: Rgb, other: Rgb, amount: number) => color.map((value, index) => value + (other[index] - value) * amount) as Rgb;
const white: Rgb = [255, 255, 255], black: Rgb = [10, 24, 28];

function luminance(color: Rgb) {
    const [r, g, b] = color.map(value => value / 255).map(value => value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(first: string, second: string) {
    const [light, dark] = [luminance(parse(first)), luminance(parse(second))].sort((a, b) => b - a);
    return (light + 0.05) / (dark + 0.05);
}

/** Tarjeta y ventana del tema oscuro (globals.css), y el texto que va sobre el acento. */
const darkSurface = "#1b3540", onBrandDark = "#071920";

/**
 * Del color elegido, el más parecido que se lee bien. En claro lleva texto blanco encima y también se lee sobre blanco; en
 * oscuro lleva texto oscuro y se lee sobre las tarjetas.
 */
export function accentTokens(value: string, dark = false) {
    let base = parse(isHex(value) ? value : accents[value as Accent]?.hex ?? accents.petroleo.hex);
    const away = dark ? white : black;
    const readable = (color: Rgb) => contrast(format(color), dark ? darkSurface : "#ffffff") >= 4.6 && (!dark || contrast(format(color), onBrandDark) >= 4.6);
    while (!readable(base)) base = mix(base, away, 0.04);
    const soft = dark ? mix(parse(darkSurface), base, 0.2) : mix(base, white, 0.87);
    let strong = mix(base, away, 0.16);
    while (contrast(format(strong), format(soft)) < 4.6) strong = mix(strong, away, 0.06);
    return { brand: format(base), strong: format(strong), deep: format(mix(strong, away, 0.35)), soft: format(soft) };
}

/** Cambia el acento solo dentro del elemento que lo recibe. Los colores de estado no dependen de él. */
export function accentStyle(accent: string, dark = false): CSSProperties {
    if (accent === "petroleo") return {};
    const { brand, strong, deep, soft } = accentTokens(accent, dark);
    return { "--app-brand": brand, "--app-brand-strong": strong, "--app-brand-deep": deep, "--app-brand-soft": soft } as CSSProperties;
}
