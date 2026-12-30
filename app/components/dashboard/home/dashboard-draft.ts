import { apiDelete, apiPatch, apiPut, apiUpload, type ApiResult } from "@/app/lib/api/client";
import type { BusinessBannerFields } from "@/app/lib/business-cover";
import type { ImageKind } from "@/app/lib/business-image";
import type { DashboardSettings } from "@/app/lib/dashboard-layout";
import { optimizeImage, type ImagePosition } from "@/app/lib/image-file";
import { t } from "@/app/lib/i18n";
import type { OwnedBusiness } from "@/app/lib/owned-businesses";

/** Una imagen elegida que todavía no se guarda. */
export interface PickedImage { file: File; url: string; position: ImagePosition }
export interface IdentityDraft extends BusinessBannerFields {
    coverColor?: string | null;
    /** Sin definir: no cambia. Null: se quita. */ logo?: PickedImage | null; banner?: PickedImage | null;
}
const fieldNames = ["coverColor", "bannerStyle", "bannerX", "bannerY", "bannerZoom"] as const;
export const identityOf = (business: OwnedBusiness): IdentityDraft => Object.fromEntries(fieldNames.map(name => [name, business[name] ?? null]));

const changedFields = (draft: IdentityDraft, business: OwnedBusiness) => Object.fromEntries(
    fieldNames.filter(name => (draft[name] ?? null) !== (business[name] ?? null)).map(name => [name, draft[name] ?? null]));
export const identityChanged = (draft: IdentityDraft, business: OwnedBusiness) =>
    draft.logo !== undefined || draft.banner !== undefined || Object.keys(changedFields(draft, business)).length > 0;
export const settingsChanged = (draft: DashboardSettings, saved: DashboardSettings) => JSON.stringify(draft) !== JSON.stringify(saved);

export type Saved = ApiResult<null>;

/**
 * Guarda solo lo que cambió. Cada parte avisa al terminar, así que si una falla, guardar otra vez envía únicamente lo que falta.
 */
export async function saveDashboard({ business, identity, settings, saved, onIdentity, onPicture, onSettings }: {
    business: OwnedBusiness; identity: IdentityDraft; settings: DashboardSettings; saved: DashboardSettings;
    onIdentity: (fields: Partial<OwnedBusiness>) => void; onPicture: (kind: ImageKind, version: string | null) => void; onSettings: (settings: DashboardSettings) => void;
}): Promise<Saved> {
    const done: string[] = [];
    const failed = (message: string): Saved => ({ ok: false, data: null, code: null, status: 400, message: done.length ? t("Ya se guardó {join}. Falta el resto: {message}", { join: done.join(t(" y ")), message }) : message });
    for (const [kind, name] of [["logo", t("el logo")], ["banner", t("el banner")]] as const) {
        const picked = identity[kind];
        if (picked === undefined) continue;
        const url = `/api/v1/business/${business.id}/image/${kind}`;
        let file: Blob | null = null;
        if (picked) {
            try { file = await optimizeImage(picked.file, kind, picked.position); }
            catch { return failed(t("No se pudo preparar {name}. Prueba con otra imagen.", { name })); }
        }
        const result = file ? await apiUpload<{ version: string }>(url, file) : await apiDelete<{ version: null }>(url);
        if (!result.ok) return failed(result.message);
        onPicture(kind, result.data.version);
        done.push(name);
    }
    // Quitar el banner también limpia sus datos en el servidor; se envían los elegidos para no depender de eso.
    const fields = identity.banner !== undefined
        ? Object.fromEntries(fieldNames.map(name => [name, identity[name] ?? null])) : changedFields(identity, business);
    if (Object.keys(fields).length) {
        const result = await apiPatch<Partial<OwnedBusiness>>(`/api/v1/business/${business.id}`, fields);
        if (!result.ok) return failed(result.message);
        onIdentity(result.data);
        done.push(t("la identidad"));
    }
    if (settingsChanged(settings, saved)) {
        const result = await apiPut<{ settings: DashboardSettings }>(`/api/v1/owner/dashboard?businessId=${business.id}`, settings);
        if (!result.ok) return failed(result.message);
        onSettings(result.data.settings);
    }
    return { ok: true, data: null, message: "" };
}
