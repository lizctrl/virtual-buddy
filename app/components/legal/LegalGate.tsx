"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Button from "@/app/components/ui/Button";
import { apiPost } from "@/app/lib/api/client";
import LegalAcceptanceFields, { legalPayload, noLegalChoice } from "./LegalAcceptanceFields";

/** Asks a signed-in account for the current texts before showing the page it opened. */
export default function LegalGate({ onAccepted }: { onAccepted: () => void }) {
    const [choice, setChoice] = useState(noLegalChoice);
    const [saving, setSaving] = useState(false);
    // A new object per failure, so the same message is focused again.
    const [error, setError] = useState<{ message: string } | null>(null);
    const submitting = useRef(false);
    const heading = useRef<HTMLHeadingElement>(null);
    const alert = useRef<HTMLParagraphElement>(null);
    useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
    useEffect(() => { if (error) alert.current?.focus(); }, [error]);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) return;
        submitting.current = true;
        setSaving(true);
        setError(null);
        try {
            const result = await apiPost("/api/v1/auth/legal", legalPayload(choice));
            if (result.ok) onAccepted();
            else setError({ message: result.message });
        } finally {
            submitting.current = false;
            setSaving(false);
        }
    }

    return (
        <section aria-labelledby="legal-gate-title" className="mx-auto max-w-xl space-y-4 rounded-2xl border border-line bg-white p-5 text-neutral-700 sm:p-8">
            <h1 id="legal-gate-title" ref={heading} tabIndex={-1} className="text-2xl font-bold text-neutral-900 outline-none">Antes de continuar</h1>
            <p>Lee y acepta nuestra política de privacidad y las condiciones de uso para seguir usando tu cuenta. Tus citas y negocios no cambian.</p>
            <form onSubmit={submit} aria-busy={saving} className="space-y-4">
                <fieldset disabled={saving} className="space-y-4">
                    <legend className="sr-only">Aceptación de los textos vigentes</legend>
                    <LegalAcceptanceFields value={choice} onChange={setChoice} />
                    {error && <p ref={alert} role="alert" tabIndex={-1} className="rounded-lg bg-danger-50 p-3 text-sm text-danger-800">{error.message}</p>}
                    <Button type="submit" className="w-full">{saving ? "Guardando…" : "Aceptar y continuar"}</Button>
                </fieldset>
            </form>
            <p className="text-sm">Si no estás de acuerdo, puedes cerrar sesión desde el menú o <Link href="/help" className="font-medium text-brand-700 underline">escribirnos</Link>.</p>
        </section>
    );
}
