"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { preloadAlerts, showServiceFailure } from "@/app/components/ui/alerts";
import Input from "@/app/components/ui/Input";
import Button from "@/app/components/ui/Button";
import { apiPost } from "@/app/lib/api/client";
import AuthShell from "./AuthShell";

const link = "font-bold text-brand-800 underline";

export default function ForgotPasswordForm({ loginHref }: { loginHref: string }) {
    const [outcome, setOutcome] = useState<"requested" | "unconfigured" | null>(null);
    const [error, setError] = useState<{ message: string } | null>(null);
    const [loading, setLoading] = useState(false);
    const submitting = useRef(false);
    useEffect(preloadAlerts, []);
    const message = useRef<HTMLDivElement>(null);
    useEffect(() => { if (error || outcome) message.current?.focus(); }, [error, outcome]);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) return;
        // Read from the form: text written before the page finished loading counts too.
        const email = String(new FormData(event.currentTarget).get("email") ?? "");
        submitting.current = true;
        setLoading(true); setError(null);
        try {
            const result = await apiPost<{ email: "requested" | "unconfigured" }>("/api/v1/auth/forgot-password", { email });
            if (result.ok) setOutcome(result.data.email); else if (!await showServiceFailure("No pudimos enviar el enlace", result)) setError({ message: result.message });
        } finally { submitting.current = false; setLoading(false); }
    }

    const back = <p className="text-center text-sm"><Link className={`${link} inline-flex min-h-11 items-center`} href={loginHref}>Volver a iniciar sesión</Link></p>;
    const headline = "Tu agenda más simple, más productiva.";
    if (outcome) return <AuthShell centered headline={headline} title={outcome === "requested" ? "Revisa tu correo" : "Pídenos ayuda"}>
        <div ref={message} tabIndex={-1} role="status" className="mb-4 text-balance text-center text-base leading-relaxed text-neutral-700 outline-none">
            {outcome === "requested"
                ? "Si hay una cuenta con ese correo, te llegará un enlace que vence en 30 minutos. Revisa también el correo no deseado."
                : <>Todavía no podemos enviar correos de recuperación. Escríbenos desde <Link className={link} href="/help">Ayuda</Link>.</>}
        </div>
        {back}
    </AuthShell>;
    return <AuthShell centered headline={headline} title="Recupera tu contraseña" intro="Te enviaremos un enlace para cambiarla.">
        <form method="post" onSubmit={submit} aria-busy={loading} className="flex flex-col gap-4">
            <fieldset disabled={loading} className="contents">
                <Input id="email" name="email" type="email" label="Correo electrónico" autoComplete="email" maxLength={254} placeholder="nombre@correo.com" required />
                {error && <div ref={message} role="alert" tabIndex={-1} className="rounded-md bg-danger-50 p-3 text-sm text-danger-600">{error.message}</div>}
                <Button type="submit" disabled={loading} className="mt-1 min-h-12 bg-brand-deep text-base! hover:bg-brand-950!">{loading ? "Enviando…" : "Enviar enlace"}</Button>
            </fieldset>
            {back}
        </form>
    </AuthShell>;
}
