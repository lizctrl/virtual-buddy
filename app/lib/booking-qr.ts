import { publicShareData, type PublicShareTarget } from "./public-share";

/** Runs locally. The payload comes only from the existing public-link whitelist. */
export async function createBookingQr(target: PublicShareTarget, origin: string) {
    const data = publicShareData(target, origin);
    if (!data) throw new Error("Invalid public booking destination");
    const QRCode = await import("qrcode");
    const options = {
        width: 1024, margin: 4, errorCorrectionLevel: "M" as const,
        color: { dark: "#0f172aff", light: "#ffffffff" }
    };
    const [png, vector] = await Promise.all([
        QRCode.toDataURL(data.url, options),
        QRCode.toString(data.url, { ...options, type: "svg" })
    ]);
    const filename = `virtual-buddy-${target.kind}-${target.id}-qr`;
    return {
        url: data.url, png, filename: `${filename}.png`,
        svg: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(vector)}`,
        svgFilename: `${filename}.svg`
    };
}
