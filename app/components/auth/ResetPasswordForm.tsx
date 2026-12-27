"use client";

import { type FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Input from "@/app/components/ui/Input";
import Button from "@/app/components/ui/Button";
import { apiPost } from "@/app/lib/api/client";

const link = "font-semibold text-brand-800 underline";
const mismatch = "Las contraseñas no coinciden.";
const subscribe = (changed: () => void) => {
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
};

export default function ResetPasswordForm() {
    // The link carries its key in the fragment, which only the browser can read.
    const token = useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => null);
    const [password, setPassword] = useState("");
    const [repeat, setRepeat] = useState("");
    const [error, setError] = useState<{ message: string } | null>(null);
    const [loading, setLoading] = useState(false);
    const [done, setDone] = useState(false);
    const submitting = useRef(false);
    const message = useRef<HTMLDivElement>(null);
    useEffect(() => { if (error || done) message.current?.focus(); }, [error, done]);

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (submitting.current) return;
        if (password !== repeat) { setError({ message: mismatch }); return; }
        submitting.current = true;
        setLoading(true); setError(null);
        try {
            const result = await apiPost("/api/v1/auth/reset-password", { token, password });
            if (result.ok) setDone(true); else setError({ message: result.message });
        } finally { submitting.current = false; setLoading(false); }
    }

    if (done) return <div className="space-y-4">
        <div ref={message} tabIndex={-1} role="status" className="rounded-lg bg-success-50 p-4 text-sm text-success-950 focus-visible:outline-2 focus-visible:outline-success-700">Tu contraseña cambió. Ya puedes iniciar sesión con la nueva.</div>
        <p className="text-center text-sm"><Link className={link} href="/login">Iniciar sesión</Link></p>
    </div>;
    const again = <p className="text-center text-sm"><Link className={link} href="/forgot-password">Pedir otro enlace</Link></p>;
    if (token === "") return <div className="space-y-4"><p role="alert" className="rounded-md bg-danger-50 p-3 text-sm text-danger-700">Este enlace está incompleto. Ábrelo desde el correo o pide otro.</p>{again}</div>;
    const wrong = error?.message === mismatch;
    return <form method="post" onSubmit={submit} aria-busy={loading} className="flex flex-col gap-4">
        <fieldset disabled={loading || token === null} className="contents">
            <Input id="password" name="password" type="password" label="Contraseña nueva (8 a 100 caracteres)" autoComplete="new-password"
                minLength={8} maxLength={100} value={password} onChange={event => setPassword(event.target.value)} required />
            <Input id="confirmPassword" name="confirmPassword" type="password" label="Repite la contraseña" autoComplete="new-password"
                minLength={8} maxLength={100} value={repeat} onChange={event => setRepeat(event.target.value)} required
                aria-invalid={wrong || undefined} aria-describedby={wrong ? "reset-error" : undefined} />
            {error && <div ref={message} id="reset-error" role="alert" tabIndex={-1} className="rounded-md bg-danger-50 p-3 text-sm text-danger-700">{error.message}</div>}
            <Button type="submit" disabled={loading || token === null}>{loading ? "Guardando…" : "Cambiar contraseña"}</Button>
        </fieldset>
        {again}
    </form>;
}
