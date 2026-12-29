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

/** Del color elegido, el más parecido con el que se lee bien el texto blanco encima y el propio color sobre blanco. */
export function accentTokens(value: string) {
    let base = parse(isHex(value) ? value : accents[value as Accent]?.hex ?? accents.petroleo.hex);
    while (contrast(format(base), "#ffffff") < 4.6) base = mix(base, black, 0.04);
    const soft = mix(base, white, 0.87);
    let strong = mix(base, black, 0.16);
    while (contrast(format(strong), format(soft)) < 4.6) strong = mix(strong, black, 0.06);
    return { brand: format(base), strong: format(strong), deep: format(mix(strong, black, 0.35)), soft: format(soft) };
}

/** Cambia el acento solo dentro del elemento que lo recibe. Los colores de estado no dependen de él. */
export function accentStyle(accent: string): CSSProperties {
    if (accent === "petroleo") return {};
    const { brand, strong, deep, soft } = accentTokens(accent);
    return { "--app-brand": brand, "--app-brand-strong": strong, "--app-brand-deep": deep, "--app-brand-soft": soft } as CSSProperties;
}
