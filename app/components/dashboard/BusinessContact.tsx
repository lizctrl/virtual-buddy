"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import Input from "@/app/components/ui/Input";
import { apiPatch } from "@/app/lib/api/client";
import { formatWhatsapp, whatsappDigits, whatsappError } from "@/app/lib/whatsapp";
import { panelPrimary } from "./panel-styles";

/** Optional public number. Mount with key={businessId}: a draft never moves to another business. */
export default function BusinessContact({ businessId, whatsapp, onSave }: {
    businessId: number; whatsapp: string | null; onSave: (whatsapp: string | null) => void;
}) {
    const [value, setValue] = useState(whatsapp ? formatWhatsapp(whatsapp) : "");
    const [saving, setSaving] = useState(false);
    const [fieldError, setFieldError] = useState("");
    // A new object per failure, so the same message is focused again.
    const [error, setError] = useState<{ message: string } | null>(null);
    const [notice, setNotice] = useState("");
    const submitting = useRef(false);
    const alert = useRef<HTMLParagraphElement>(null);
    const status = useRef<HTMLParagraphElement>(null);
    useEffect(() => { if (error) alert.current?.focus(); }, [error]);
    useEffect(() => { if (notice) status.current?.focus(); }, [notice]);

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) return;
        setError(null);
        setNotice("");
        const digits = whatsappDigits(value);
        if (digits === undefined) {
            setFieldError(whatsappError);
            document.getElementById("business-whatsapp")?.focus();
            return;
        }
        submitting.current = true;
        setSaving(true);
        try {
            const result = await apiPatch<{ whatsapp: string | null }>(`/api/v1/business/${businessId}`, { whatsapp: digits });
            if (!result.ok) { setError({ message: result.message }); return; }
            setValue(result.data.whatsapp ? formatWhatsapp(result.data.whatsapp) : "");
            onSave(result.data.whatsapp);
            setNotice(result.data.whatsapp ? "WhatsApp publicado." : "Tu negocio no muestra ningún WhatsApp.");
        } finally {
            submitting.current = false;
            setSaving(false);
        }
    }

    return (
        <section className="rounded-2xl border border-brand-100 bg-[#f5f4fb] p-4 sm:p-5">
            <form onSubmit={save} aria-busy={saving} className="min-w-0 max-w-2xl space-y-4 rounded-xl border border-brand-100 bg-white p-4 sm:p-5">
                <div>
                    <h2 className="font-bold text-neutral-900">Contacto por WhatsApp (opcional)</h2>
                    <p id="business-whatsapp-help" className="mt-1 text-sm text-neutral-600">Cualquier persona podrá verlo en la página de tu negocio, y tus clientes en el detalle de su cita. Usa un número del negocio. Déjalo vacío para no mostrarlo.</p>
                </div>
                <fieldset disabled={saving} className="min-w-0">
                    <Input id="business-whatsapp" type="tel" autoComplete="off" maxLength={30} label="Número de WhatsApp" placeholder="8888 7777"
                        aria-describedby="business-whatsapp-help" error={fieldError || undefined} value={value}
                        onChange={event => { setValue(event.target.value); setFieldError(""); setNotice(""); }} />
                </fieldset>
                <button type="submit" className={panelPrimary} disabled={saving}>{saving ? "Guardando…" : "Guardar WhatsApp"}</button>
                {notice && <p ref={status} role="status" tabIndex={-1} className="text-sm text-success-800 focus-visible:outline-2 focus-visible:outline-brand-600">{notice}</p>}
                {error && <p ref={alert} role="alert" tabIndex={-1} className="text-sm break-words text-danger-800 focus-visible:outline-2 focus-visible:outline-brand-600">{error.message}</p>}
            </form>
        </section>
    );
}
