"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import Input from "@/app/components/ui/Input";
import Button from "@/app/components/ui/Button";
import { trapDialogFocus } from "@/app/components/ui/dialog-keyboard";
import { apiPost } from "@/app/lib/api/client";
import type { OwnedBusiness } from "@/app/lib/owned-businesses";
import { LocationFields } from "./BusinessLocation";
import { businessCreateFields } from "./business-create-form";
import { panelPrimary, panelSecondary } from "./panel-styles";

export default function BusinessOnboarding({ onCreated, onCancel }: {
    onCreated: (business: OwnedBusiness) => void; onCancel?: () => void;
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
    const keep = useRef<HTMLButtonElement>(null);
    const discardDialog = useRef<HTMLDialogElement>(null);
    const discardDescription = useId();

    useEffect(() => {
        if (!dirty) return;
        const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);
    useEffect(() => {
        if (!discarding) return;
        const panel = discardDialog.current;
        panel?.showModal();
        keep.current?.focus();
        return () => panel?.close();
    }, [discarding]);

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
            const result = await apiPost<{ business: OwnedBusiness }>("/api/v1/business", fields.data);
            const created = result.ok ? result.data?.business : undefined;
            if (!created) {
                setError((!result.ok && result.message) || "No se pudo confirmar la creación del negocio. Revisa el panel antes de volver a intentarlo.");
                requestAnimationFrame(() => alert.current?.focus());
                return;
            }
            setDirty(false);
            onCreated(created);
        } finally {
            submitting.current = false;
            setLoading(false);
        }
    }

    return <div className="mx-auto max-w-lg">
        <h1 className="mb-2 text-2xl font-bold text-gray-900">{onCancel ? "Nuevo negocio" : "Crea tu negocio"}</h1>
        <p className="mb-6 text-sm text-gray-500">Empieza por crear tu negocio. Después podrás agregar catálogos, servicios y horarios.</p>
        <form ref={form} onSubmit={handleSubmit} aria-busy={loading}
            onChange={() => { setDirty(true); setDiscarding(false); }}
            className="rounded-xl border border-gray-200 bg-white p-6">
            <fieldset disabled={loading || discarding} className="flex min-w-0 flex-col gap-4">
                <Input id="name" name="name" label="Nombre del negocio" maxLength={100} autoFocus={!!onCancel}
                    value={name} onChange={event => { setName(event.target.value); setErrors(previous => ({ ...previous, name: undefined })); }}
                    error={errors.name} required className="w-full min-w-0" />
                <Input id="description" name="description" label="Descripción" maxLength={1000}
                    value={description} onChange={event => { setDescription(event.target.value); setErrors(previous => ({ ...previous, description: undefined })); }}
                    error={errors.description} required className="w-full min-w-0" />
                <p className="text-xs text-slate-600">El nombre, la descripción y la ubicación se muestran públicamente. Evita incluir datos privados.</p>
                <LocationFields />
                {errors.cantonCode && <p role="alert" className="text-sm text-rose-800">{errors.cantonCode}</p>}
                <Button type="submit" disabled={discarding}>{loading ? "Creando…" : "Crear negocio"}</Button>
                {onCancel ? <button ref={cancel} type="button" className={panelSecondary}
                    onClick={() => { if (dirty) setDiscarding(true); else onCancel(); }}>Cancelar</button>
                    : <p className="text-center text-sm text-gray-500">¿Solo quieres reservar servicios? <Link href="/explore" className="font-medium text-blue-600 hover:underline">Explora como cliente</Link></p>}
            </fieldset>
            {error && <p ref={alert} role="alert" tabIndex={-1} className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800 focus-visible:outline-2 focus-visible:outline-indigo-600">{error}</p>}
            {discarding && <dialog ref={discardDialog} role="alertdialog" aria-label="Descartar nuevo negocio" aria-describedby={discardDescription}
                className="fixed inset-3 m-auto h-fit max-h-[calc(100dvh-24px)] w-auto max-w-lg space-y-3 overflow-y-auto rounded-xl border border-amber-200 bg-amber-50 p-4 text-slate-900 shadow-xl backdrop:bg-slate-950/25"
                onKeyDown={trapDialogFocus} onCancel={event => { event.preventDefault(); continueEditing(); }}>
                <p className="font-semibold text-slate-900">¿Descartar los datos del nuevo negocio?</p>
                <p id={discardDescription} className="text-sm text-slate-700">Aún no se han guardado. Si sales, tendrás que escribirlos de nuevo.</p>
                <div className="flex flex-wrap gap-2">
                    <button ref={keep} type="button" className={panelSecondary} onClick={continueEditing}>Seguir editando</button>
                    <button type="button" className={panelPrimary} onClick={onCancel}>Descartar y salir</button>
                </div>
            </dialog>}
        </form>
    </div>;
}
