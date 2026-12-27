"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Input from "@/app/components/ui/Input";
import Button from "@/app/components/ui/Button";
import { apiPost } from "@/app/lib/api/client";

const link = "font-semibold text-brand-800 underline";

export default function ForgotPasswordForm({ loginHref }: { loginHref: string }) {
    const [email, setEmail] = useState("");
    const [outcome, setOutcome] = useState<"requested" | "unconfigured" | null>(null);
    const [error, setError] = useState<{ message: string } | null>(null);
    const [loading, setLoading] = useState(false);
    const submitting = useRef(false);
    const message = useRef<HTMLDivElement>(null);
    useEffect(() => { if (error || outcome) message.current?.focus(); }, [error, outcome]);

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (submitting.current) return;
        submitting.current = true;
        setLoading(true); setError(null);
        try {
            const result = await apiPost<{ email: "requested" | "unconfigured" }>("/api/v1/auth/forgot-password", { email });
            if (result.ok) setOutcome(result.data.email); else setError({ message: result.message });
        } finally { submitting.current = false; setLoading(false); }
    }

    const back = <p className="text-center text-sm"><Link className={link} href={loginHref}>Volver a iniciar sesión</Link></p>;
    if (outcome) return <div className="space-y-4">
        <div ref={message} tabIndex={-1} role="status" className="rounded-lg bg-brand-50 p-4 text-sm leading-relaxed text-brand-950 focus-visible:outline-2 focus-visible:outline-brand-700">
            {outcome === "requested"
                ? "Si hay una cuenta con ese correo, te enviaremos un enlace para cambiar la contraseña. Vence en 30 minutos. Revisa también la carpeta de correo no deseado."
                : <>Todavía no podemos enviar correos de recuperación. Escríbenos desde <Link className={link} href="/help">Ayuda</Link>.</>}
        </div>
        {back}
    </div>;
    return <form method="post" onSubmit={submit} aria-busy={loading} className="flex flex-col gap-4">
        <fieldset disabled={loading} className="contents">
            <Input id="email" name="email" type="email" label="Correo electrónico" autoComplete="email" maxLength={254}
                placeholder="nombre@correo.com" value={email} onChange={event => setEmail(event.target.value)} required />
            {error && <div ref={message} role="alert" tabIndex={-1} className="rounded-md bg-danger-50 p-3 text-sm text-danger-700">{error.message}</div>}
            <Button type="submit" disabled={loading}>{loading ? "Enviando…" : "Enviar enlace"}</Button>
        </fieldset>
        {back}
    </form>;
}
