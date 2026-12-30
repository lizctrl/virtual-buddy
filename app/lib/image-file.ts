import { t } from "@/app/lib/i18n";
import { imageError, imageKinds, imageType, megabytes, type ImageKind } from "./business-image";

export interface ImagePosition { x: number; y: number; zoom: number }
export const centered: ImagePosition = { x: 50, y: 50, zoom: 100 };

/** Mensaje para la persona, o null si el archivo sirve. Mira el contenido, no el nombre. */
export async function checkImageFile(file: File, kind: ImageKind) {
    const { original } = imageKinds[kind];
    if (file.size > original) return `La imagen pesa más de ${megabytes(original)}. Elige una más liviana.`;
    const head = new Uint8Array(await file.slice(0, 32).arrayBuffer());
    return imageType(head) ? null : t(imageError);
}

/** Parte de la imagen que se ve en un marco con esa proporción. Es la misma cuenta que hace el CSS de `positionStyle`. */
export function visibleArea(width: number, height: number, ratio: number, { x, y, zoom }: ImagePosition) {
    const full = width / height > ratio ? { width: height * ratio, height } : { width, height: width / ratio };
    const area = { width: full.width * 100 / zoom, height: full.height * 100 / zoom };
    return { ...area, left: (width - area.width) * x / 100, top: (height - area.height) * y / 100 };
}

export function positionStyle({ x, y, zoom }: ImagePosition) {
    return { objectFit: "cover" as const, objectPosition: `${x}% ${y}%`, transform: `scale(${zoom / 100})`, transformOrigin: `${x}% ${y}%` };
}

function draw(image: ImageBitmap, area: { left: number; top: number; width: number; height: number }, width: number, height: number) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    context.imageSmoothingQuality = "high";
    context.drawImage(image, area.left, area.top, area.width, area.height, 0, 0, width, height);
    return canvas;
}
const encode = (canvas: HTMLCanvasElement, type: string, quality?: number) => new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, quality));

/**
 * Prepara el archivo que se guarda. El logo sale recortado en 512 × 512; el banner conserva la imagen completa, más liviana,
 * para poder reubicarla después. Volver a dibujarla también retira los datos ocultos de la foto, como la ubicación.
 */
export async function optimizeImage(file: Blob, kind: ImageKind, position: ImagePosition): Promise<Blob> {
    const image = await createImageBitmap(file);
    try {
        const { stored, width, height } = imageKinds[kind];
        const area = kind === "logo" ? visibleArea(image.width, image.height, 1, position) : { left: 0, top: 0, width: image.width, height: image.height };
        for (const scale of [1, 0.75, 0.5]) {
            const ratio = kind === "logo" ? 1 : Math.min(1, Math.max(width / image.width, height / image.height) * 1.25) * scale;
            const canvas = kind === "logo" ? draw(image, area, Math.round(width * scale), Math.round(height * scale))
                : draw(image, area, Math.max(1, Math.round(image.width * ratio)), Math.max(1, Math.round(image.height * ratio)));
            for (const quality of [0.86, 0.7]) {
                const webp = await encode(canvas, "image/webp", quality);
                // Safari no sabe crear WebP y entrega PNG: el banner pasa a JPG y el logo conserva la transparencia.
                const blob = webp?.type === "image/webp" || kind === "logo" ? webp : await encode(canvas, "image/jpeg", quality);
                if (blob && blob.size <= stored) return blob;
            }
        }
        throw new Error("Image too large");
    } finally {
        image.close();
    }
}
