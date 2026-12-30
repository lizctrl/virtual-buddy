import { t } from "@/app/lib/i18n";
export type PublicShareTarget = { kind: "business" | "service"; id: number; name: string };
export type PublicShareData = { title: string; text: string; url: string };

/** Only public routes and public names; never reuse the current query or hash. */
export function publicShareData(target: PublicShareTarget, origin: string): PublicShareData | null {
    if (!Number.isInteger(target.id) || target.id < 1 || target.id > 2_147_483_647 || !["business", "service"].includes(target.kind)) return null;
    try {
        const base = new URL(origin);
        if (!["http:", "https:"].includes(base.protocol) || base.username || base.password) return null;
        const path = target.kind === "business" ? "businesses" : "services";
        return {
            title: t("{name} · Virtual Buddy", { name: target.name }),
            text: target.kind === "business" ? t("Conoce {name} y consulta sus servicios.", { name: target.name }) : t("Consulta los horarios de {name} y reserva tu cita.", { name: target.name }),
            url: `${base.origin}/${path}/${target.id}`
        };
    } catch {
        return null;
    }
}

export function whatsappShareUrl(data: PublicShareData) {
    const url = new URL("https://wa.me/");
    url.searchParams.set("text", `${data.text}\n${data.url}`);
    return url.toString();
}

type ShareTransport = {
    share?: (data: PublicShareData) => Promise<void>;
    copy?: (text: string) => Promise<void>;
};

/** Platform capabilities are injected so cancellation/failure can be tested honestly. */
export async function deliverPublicLink(data: PublicShareData, transport: ShareTransport): Promise<"shared" | "copied" | "cancelled" | "manual"> {
    if (transport.share) {
        try {
            await transport.share(data);
            return "shared";
        } catch (error) {
            if (typeof error === "object" && error !== null && "name" in error && error.name === "AbortError") return "cancelled";
        }
    }
    if (transport.copy) {
        try {
            await transport.copy(data.url);
            return "copied";
        } catch {
            // Permissions or insecure contexts must leave a usable manual alternative.
        }
    }
    return "manual";
}
