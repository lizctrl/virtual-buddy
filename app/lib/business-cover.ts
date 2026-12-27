/** Opciones cerradas: con todas se lee bien el texto blanco (tests/frontend-business-cover.test.ts lo comprueba). */
export const coverColors = {
    petroleo: { label: "Petróleo", hex: "#08777C" },
    azul: { label: "Azul", hex: "#2F5D8C" },
    violeta: { label: "Violeta", hex: "#5B4B9A" },
    ciruela: { label: "Ciruela", hex: "#7A3E65" },
    rosa: { label: "Rosa", hex: "#A8406A" },
    terracota: { label: "Terracota", hex: "#A34E32" },
    bosque: { label: "Bosque", hex: "#2F6B45" },
    grafito: { label: "Grafito", hex: "#3B4549" }
} as const;
export type CoverColor = keyof typeof coverColors;

export const coverArts = {
    barberia: "Barbería y peluquería",
    unas: "Uñas y maquillaje",
    spa: "Spa y masajes",
    salud: "Salud",
    ejercicio: "Ejercicio",
    mascotas: "Mascotas",
    clases: "Clases",
    reparaciones: "Reparaciones",
    fotografia: "Fotografía"
} as const;
export type CoverArt = keyof typeof coverArts;

export const taglineLimit = 80;
export const coverError = "Elige un color y un dibujo de la lista, y una frase de hasta 80 caracteres.";

export interface BusinessCoverFields { coverColor?: string | null; coverArt?: string | null; tagline?: string | null }

export const isCoverColor = (value: unknown): value is CoverColor => typeof value === "string" && Object.hasOwn(coverColors, value);
export const isCoverArt = (value: unknown): value is CoverArt => typeof value === "string" && Object.hasOwn(coverArts, value);
/** Un valor ausente o desconocido usa el color de Virtual Buddy. */
export const coverHex = (value?: string | null) => coverColors[isCoverColor(value) ? value : "petroleo"].hex;

export function businessInitials(name: string) {
    return name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0] ?? "").join("").toLocaleUpperCase("es-CR") || "•";
}

/** Solo los campos enviados; null si alguno no es válido. Una frase vacía la retira. */
export function parseCover(body: Record<string, unknown>): BusinessCoverFields | null {
    const data: BusinessCoverFields = {};
    const { coverColor, coverArt, tagline } = body;
    if (coverColor !== undefined) {
        if (coverColor !== null && !isCoverColor(coverColor)) return null;
        data.coverColor = coverColor;
    }
    if (coverArt !== undefined) {
        if (coverArt !== null && !isCoverArt(coverArt)) return null;
        data.coverArt = coverArt;
    }
    if (tagline !== undefined) {
        if (tagline !== null && typeof tagline !== "string") return null;
        const text = tagline?.replace(/\s+/g, " ").trim() || null;
        if (text && (text.length > taglineLimit || /\p{Cc}/u.test(text))) return null;
        data.tagline = text;
    }
    return data;
}
