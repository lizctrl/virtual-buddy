"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { runRequest } from "@/app/components/ui/alerts";
import Button from "@/app/components/ui/Button";
import { apiPost } from "@/app/lib/api/client";
import { t } from "@/app/lib/i18n";
import LegalAcceptanceFields, { legalPayload } from "./LegalAcceptanceFields";

/** Asks a signed-in account for the current texts before showing the page it opened. */
export default function LegalGate({ onAccepted }: { onAccepted: () => void }) {
    const [choice, setChoice] = useState(false);
    const [saving, setSaving] = useState(false);
    const submitting = useRef(false);
    const heading = useRef<HTMLHeadingElement>(null);
    useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) return;
        submitting.current = true;
        setSaving(true);
        try {
            const result = await runRequest({ busy: t("Guardando…"), failed: t("No pudimos guardar tu aceptación"), request: () => apiPost("/api/v1/auth/legal", legalPayload(choice)) });
            if (result.ok) onAccepted();
        } finally {
            submitting.current = false;
            setSaving(false);
        }
    }

    return (
        <section aria-labelledby="legal-gate-title" className="mx-auto max-w-xl space-y-4 rounded-2xl border border-line bg-surface p-5 text-neutral-700 sm:p-8">
            <h1 id="legal-gate-title" ref={heading} tabIndex={-1} className="text-2xl font-bold text-neutral-900 outline-none">{t("Antes de continuar")}</h1>
            <p>{t("Lee y acepta nuestra política de privacidad y las condiciones de uso para seguir usando tu cuenta. Tus citas y negocios no cambian.")}</p>
            <form onSubmit={submit} aria-busy={saving} className="space-y-4">
                <fieldset disabled={saving} className="space-y-4">
                    <legend className="sr-only">{t("Aceptación de los textos vigentes")}</legend>
                    <LegalAcceptanceFields value={choice} onChange={setChoice} />
                    <Button type="submit" className="w-full">{saving ? t("Guardando…") : t("Aceptar y continuar")}</Button>
                </fieldset>
            </form>
            <p className="text-sm">{t("Si no estás de acuerdo, puedes cerrar sesión desde el menú o")} <Link href="/help" className="font-medium text-brand-700 underline">{t("escribirnos")}</Link>.</p>
        </section>
    );
}
