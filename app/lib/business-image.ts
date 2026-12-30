import { msg } from "@/app/lib/i18n";
/** Imágenes del negocio. El navegador ya las envía recortadas u optimizadas; el servidor vuelve a comprobarlas. */
export const imageKinds = {
    /** Público: menú, Inicio, perfil y reserva. */
    logo: { original: 2 * 1024 * 1024, stored: 1024 * 1024, width: 512, height: 512 },
    /** Privado: solo lo ve quien administra el negocio, en su Inicio. */
    banner: { original: 5 * 1024 * 1024, stored: 2 * 1024 * 1024, width: 1600, height: 400 }
} as const;
export type ImageKind = keyof typeof imageKinds;
export const isImageKind = (value: unknown): value is ImageKind => typeof value === "string" && Object.hasOwn(imageKinds, value);
export const imageTypes = ["image/jpeg", "image/png", "image/webp"];
export const imageError = msg("Elige una imagen JPG, PNG o WebP.");
export const megabytes = (bytes: number) => `${bytes / 1024 / 1024} MB`;

/** El formato real según sus primeros bytes: el nombre y el tipo declarado los elige quien envía. */
export function imageType(bytes: Uint8Array) {
    const text = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
    if (bytes.length > 24 && bytes[0] === 0x89 && text(1, 8) === "PNG\r\n\x1a\n") return "image/png";
    if (bytes.length > 24 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
    if (bytes.length > 24 && text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return "image/webp";
    return null;
}

/** La versión cambia con el contenido, así que el navegador puede guardar cada una para siempre. */
export function imageUrl(businessId: number, kind: ImageKind, version?: string | null) {
    return version ? `/api/v1/business/${businessId}/image/${kind}?v=${version}` : null;
}
export const logoUrl = (business: { id: number; logoVersion?: string | null }) => imageUrl(business.id, "logo", business.logoVersion);
