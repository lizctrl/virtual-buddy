import { publicShareData, type PublicShareTarget } from "./public-share";

/** Runs locally. The payload comes only from the existing public-link whitelist. */
export async function createBookingQr(target: PublicShareTarget, origin: string) {
    const data = publicShareData(target, origin);
    if (!data) throw new Error("Invalid public booking destination");
    const QRCode = await import("qrcode");
    const png = await QRCode.toDataURL(data.url, {
        width: 1024, margin: 4, errorCorrectionLevel: "M",
        color: { dark: "#0f172aff", light: "#ffffffff" }
    });
    return { url: data.url, png, filename: `virtual-buddy-${target.kind}-${target.id}-qr.png` };
}
