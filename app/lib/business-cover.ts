import { msg, t } from "@/app/lib/i18n";
/** Opciones cerradas: con todas se lee bien el texto blanco (tests/frontend-business-cover.test.ts lo comprueba). */
export const coverColors = {
    petroleo: { get label() { return t("Petróleo"); }, hex: "#08777C" },
    azul: { get label() { return t("Azul"); }, hex: "#2F5D8C" },
    violeta: { get label() { return t("Violeta"); }, hex: "#5B4B9A" },
    ciruela: { get label() { return t("Ciruela"); }, hex: "#7A3E65" },
    rosa: { get label() { return t("Rosa"); }, hex: "#A8406A" },
    terracota: { get label() { return t("Terracota"); }, hex: "#A34E32" },
    bosque: { get label() { return t("Bosque"); }, hex: "#2F6B45" },
    grafito: { get label() { return t("Grafito"); }, hex: "#3B4549" }
} as const;
export type CoverColor = keyof typeof coverColors;

export const coverArts = {
    get barberia() { return t("Barbería y peluquería"); },
    get unas() { return t("Uñas y maquillaje"); },
    get spa() { return t("Spa y masajes"); },
    get salud() { return t("Salud"); },
    get ejercicio() { return t("Ejercicio"); },
    get mascotas() { return t("Mascotas"); },
    get clases() { return t("Clases"); },
    get reparaciones() { return t("Reparaciones"); },
    get fotografia() { return t("Fotografía"); }
} as const;
export type CoverArt = keyof typeof coverArts;

export const taglineLimit = 80;
export const coverError = msg("Elige opciones de la lista y una frase de hasta 80 caracteres.");

/** Fondos del banner de Inicio. Sin elegir, un degradado del color del negocio. */
export const bannerStyles = {
    get gradient() { return t("Degradado"); }, get solid() { return t("Color sólido"); }, get minimal() { return t("Minimalista"); }, get waves() { return t("Ondas"); }, get rings() { return t("Círculos"); }, get grid() { return t("Cuadrícula"); }, get image() { return t("Imagen propia"); }
} as const;
export type BannerStyle = keyof typeof bannerStyles;
export const isBannerStyle = (value: unknown): value is BannerStyle => typeof value === "string" && Object.hasOwn(bannerStyles, value);

export interface BusinessCoverFields {
    coverColor?: string | null; coverArt?: string | null; tagline?: string | null; logoVersion?: string | null;
}
/** Solo llegan a quien administra el negocio. */
export interface BusinessBannerFields {
    bannerVersion?: string | null; bannerStyle?: string | null; /** Punto de la imagen que se conserva, en porcentaje. */ bannerX?: number | null; bannerY?: number | null;
    /** De 100 a 300. */ bannerZoom?: number | null;
}

export const isCoverColor = (value: unknown): value is CoverColor => typeof value === "string" && Object.hasOwn(coverColors, value);
export const isCoverArt = (value: unknown): value is CoverArt => typeof value === "string" && Object.hasOwn(coverArts, value);
/** Un valor ausente o desconocido usa el color de Virtual Buddy. */
export const coverHex = (value?: string | null) => coverColors[isCoverColor(value) ? value : "petroleo"].hex;

export function businessInitials(name: string) {
    return name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0] ?? "").join("").toLocaleUpperCase("es-CR") || "•";
}

/** Solo los campos enviados; null si alguno no es válido. Una frase vacía la retira. */
export function parseCover(body: Record<string, unknown>): Omit<BusinessCoverFields, "logoVersion"> & Omit<BusinessBannerFields, "bannerVersion"> | null {
    const data: ReturnType<typeof parseCover> & object = {};
    const { coverColor, coverArt, tagline, bannerStyle } = body;
    if (bannerStyle !== undefined) {
        if (bannerStyle !== null && !isBannerStyle(bannerStyle)) return null;
        data.bannerStyle = bannerStyle;
    }
    for (const [field, from, to] of [["bannerX", 0, 100], ["bannerY", 0, 100], ["bannerZoom", 100, 300]] as const) {
        const value = body[field];
        if (value === undefined) continue;
        if (value !== null && (typeof value !== "number" || !Number.isInteger(value) || value < from || value > to)) return null;
        data[field] = value;
    }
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
