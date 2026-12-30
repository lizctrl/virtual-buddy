"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import Input from "@/app/components/ui/Input";
import { runRequest, showSuccess, showWarning } from "@/app/components/ui/alerts";
import Button from "@/app/components/ui/Button";
import DiscardDraftDialog from "@/app/components/ui/DiscardDraftDialog";
import { apiPost } from "@/app/lib/api/client";
import type { OwnedBusiness } from "@/app/lib/owned-businesses";
import { LocationFields } from "./BusinessLocation";
import { businessCreateFields } from "./business-create-form";
import { t } from "@/app/lib/i18n";
import { panelSecondary } from "./panel-styles";

export default function BusinessOnboarding({ onCreated, onCancel, activationRequest = false, onRequested }: {
    onCreated?: (business: OwnedBusiness) => void; onCancel?: () => void; activationRequest?: boolean; onRequested?: () => void;
}) {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [errors, setErrors] = useState<ReturnType<typeof businessCreateFields>["errors"]>({});
    const [loading, setLoading] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [discarding, setDiscarding] = useState(false);
    const submitting = useRef(false);
    const form = useRef<HTMLFormElement>(null);
    const cancel = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!dirty) return;
        const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    function continueEditing() {
        setDiscarding(false);
        requestAnimationFrame(() => cancel.current?.focus());
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current || discarding) return;
        const fields = businessCreateFields(name, description, new FormData(event.currentTarget).get("cantonCode"));
        setErrors(fields.errors);
        const first = Object.keys(fields.errors)[0];
        if (first) {
            requestAnimationFrame(() => form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus());
            return;
        }
        submitting.current = true;
        setLoading(true);
        try {
            if (activationRequest) {
                const result = await runRequest({ busy: t("Enviando solicitud…"), failed: t("No pudimos enviar tu solicitud"), request: () => apiPost("/api/v1/commerce", fields.data) });
                if (!result.ok) return;
                setDirty(false);
                onRequested?.();
                return;
            }
            const result = await runRequest({ busy: t("Creando negocio…"), failed: t("No pudimos crear el negocio"), request: () => apiPost<{ business: OwnedBusiness }>("/api/v1/business", fields.data) });
            if (!result.ok) return;
            const created = result.data?.business;
            if (!created) {
                await showWarning({ title: t("No pudimos confirmar tu negocio"), text: t("Es posible que ya se haya creado. Revisa el panel antes de volver a intentarlo.") });
                return;
            }
            setDirty(false);
            await showSuccess({ title: t("¡Negocio creado correctamente!"), details: [[t("Negocio"), created.name]] });
            onCreated?.(created);
        } finally {
            submitting.current = false;
            setLoading(false);
        }
    }

    return <div className="mx-auto max-w-lg">
        <h1 className="page-title mb-2">{activationRequest ? t("Solicita activar tu negocio") : onCancel ? t("Nuevo negocio") : t("Crea tu negocio")}</h1>
        <p className="mb-6 text-sm text-neutral-500">{activationRequest ? t("TI revisará tu solicitud y verificará el pago antes de autorizar tu negocio y activar la suscripción. Reservar como cliente sigue siendo gratuito.") : t("Empieza por crear tu negocio. Después podrás agregar catálogos, servicios y horarios.")}</p>
        <form ref={form} onSubmit={handleSubmit} aria-busy={loading}
            onChange={() => { setDirty(true); setDiscarding(false); }}
            className="rounded-xl border border-neutral-200 bg-surface p-6">
            <fieldset disabled={loading || discarding} className="flex min-w-0 flex-col gap-4">
                <Input id="name" name="name" label={t("Nombre del negocio")} maxLength={100} autoFocus={!!onCancel}
                    value={name} onChange={event => { setName(event.target.value); setErrors(previous => ({ ...previous, name: undefined })); }}
                    error={errors.name} required className="w-full min-w-0" />
                <Input id="description" name="description" label={t("Descripción")} maxLength={1000}
                    value={description} onChange={event => { setDescription(event.target.value); setErrors(previous => ({ ...previous, description: undefined })); }}
                    error={errors.description} required className="w-full min-w-0" />
                <p className="text-xs text-neutral-600">{t("El nombre, la descripción y la ubicación se muestran públicamente. Evita incluir datos privados.")}</p>
                <LocationFields />
                {errors.cantonCode && <p role="alert" className="text-sm text-danger-800">{errors.cantonCode}</p>}
                <Button type="submit" disabled={discarding}>{loading ? (activationRequest ? t("Enviando…") : t("Creando…")) : activationRequest ? t("Enviar solicitud") : t("Crear negocio")}</Button>
                {onCancel ? <button ref={cancel} type="button" className={panelSecondary}
                    onClick={() => { if (dirty) setDiscarding(true); else onCancel(); }}>{t("Cancelar")}</button>
                    : <p className="text-center text-sm text-neutral-500">{t("¿Solo quieres reservar servicios?")} <Link href="/explore" className="font-medium text-brand-600 hover:underline">{t("Explora como cliente")}</Link></p>}
            </fieldset>
            {discarding && <DiscardDraftDialog
                question={t("¿Descartar los datos del nuevo negocio?")}
                description={t("Aún no se han guardado. Si sales, tendrás que escribirlos de nuevo.")}
                onKeep={continueEditing} onDiscard={() => onCancel?.()} />}
        </form>
    </div>;
}
