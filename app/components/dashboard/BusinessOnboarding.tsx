"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import Input from "@/app/components/ui/Input";
import Button from "@/app/components/ui/Button";
import DiscardDraftDialog from "@/app/components/ui/DiscardDraftDialog";
import { apiPost } from "@/app/lib/api/client";
import type { OwnedBusiness } from "@/app/lib/owned-businesses";
import { LocationFields } from "./BusinessLocation";
import { businessCreateFields } from "./business-create-form";
import { panelSecondary } from "./panel-styles";

export default function BusinessOnboarding({ onCreated, onCancel, activationRequest = false, onRequested }: {
    onCreated?: (business: OwnedBusiness) => void; onCancel?: () => void; activationRequest?: boolean; onRequested?: () => void;
}) {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [error, setError] = useState("");
    const [errors, setErrors] = useState<ReturnType<typeof businessCreateFields>["errors"]>({});
    const [loading, setLoading] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [discarding, setDiscarding] = useState(false);
    const submitting = useRef(false);
    const form = useRef<HTMLFormElement>(null);
    const alert = useRef<HTMLParagraphElement>(null);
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
        setError("");
        const first = Object.keys(fields.errors)[0];
        if (first) {
            requestAnimationFrame(() => form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus());
            return;
        }
        submitting.current = true;
        setLoading(true);
        try {
            if (activationRequest) {
                const result = await apiPost("/api/v1/commerce", fields.data);
                if (!result.ok) { setError(result.message); requestAnimationFrame(() => alert.current?.focus()); return; }
                setDirty(false);
                onRequested?.();
                return;
            }
            const result = await apiPost<{ business: OwnedBusiness }>("/api/v1/business", fields.data);
            const created = result.ok ? result.data?.business : undefined;
            if (!created) {
                setError((!result.ok && result.message) || "No se pudo confirmar la creación del negocio. Revisa el panel antes de volver a intentarlo.");
                requestAnimationFrame(() => alert.current?.focus());
                return;
            }
            setDirty(false);
            onCreated?.(created);
        } finally {
            submitting.current = false;
            setLoading(false);
        }
    }

    return <div className="mx-auto max-w-lg">
        <h1 className="mb-2 text-2xl font-bold text-neutral-900">{activationRequest ? "Solicita activar tu negocio" : onCancel ? "Nuevo negocio" : "Crea tu negocio"}</h1>
        <p className="mb-6 text-sm text-neutral-500">{activationRequest ? "TI revisará tu solicitud y verificará el pago antes de autorizar tu negocio y activar la suscripción. Reservar como cliente sigue siendo gratuito." : "Empieza por crear tu negocio. Después podrás agregar catálogos, servicios y horarios."}</p>
        <form ref={form} onSubmit={handleSubmit} aria-busy={loading}
            onChange={() => { setDirty(true); setDiscarding(false); }}
            className="rounded-xl border border-neutral-200 bg-white p-6">
            <fieldset disabled={loading || discarding} className="flex min-w-0 flex-col gap-4">
                <Input id="name" name="name" label="Nombre del negocio" maxLength={100} autoFocus={!!onCancel}
                    value={name} onChange={event => { setName(event.target.value); setErrors(previous => ({ ...previous, name: undefined })); }}
                    error={errors.name} required className="w-full min-w-0" />
                <Input id="description" name="description" label="Descripción" maxLength={1000}
                    value={description} onChange={event => { setDescription(event.target.value); setErrors(previous => ({ ...previous, description: undefined })); }}
                    error={errors.description} required className="w-full min-w-0" />
                <p className="text-xs text-neutral-600">El nombre, la descripción y la ubicación se muestran públicamente. Evita incluir datos privados.</p>
                <LocationFields />
                {errors.cantonCode && <p role="alert" className="text-sm text-danger-800">{errors.cantonCode}</p>}
                <Button type="submit" disabled={discarding}>{loading ? (activationRequest ? "Enviando…" : "Creando…") : activationRequest ? "Enviar solicitud" : "Crear negocio"}</Button>
                {onCancel ? <button ref={cancel} type="button" className={panelSecondary}
                    onClick={() => { if (dirty) setDiscarding(true); else onCancel(); }}>Cancelar</button>
                    : <p className="text-center text-sm text-neutral-500">¿Solo quieres reservar servicios? <Link href="/explore" className="font-medium text-brand-600 hover:underline">Explora como cliente</Link></p>}
            </fieldset>
            {error && <p ref={alert} role="alert" tabIndex={-1} className="mt-4 rounded-lg bg-danger-50 p-3 text-sm text-danger-800 focus-visible:outline-2 focus-visible:outline-brand-600">{error}</p>}
            {discarding && <DiscardDraftDialog label="Descartar nuevo negocio"
                question="¿Descartar los datos del nuevo negocio?"
                description="Aún no se han guardado. Si sales, tendrás que escribirlos de nuevo."
                onKeep={continueEditing} onDiscard={() => onCancel?.()} />}
        </form>
    </div>;
}
