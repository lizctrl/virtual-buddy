"use client";

import { type FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { preloadAlerts, showServiceFailure, showSuccess } from "@/app/components/ui/alerts";
import Input from "@/app/components/ui/Input";
import Button from "@/app/components/ui/Button";
import { apiPost } from "@/app/lib/api/client";
import { msg, t } from "@/app/lib/i18n";
import AuthShell from "./AuthShell";

const link = "inline-flex min-h-11 items-center font-bold text-brand-800 underline";
const primary = "flex min-h-12 items-center justify-center rounded-control bg-brand-deep px-4 font-semibold text-on-brand hover:bg-brand-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700";
const headline = msg("Tu agenda más simple, más productiva.");
const mismatch = msg("Las contraseñas no coinciden.");
const subscribe = (changed: () => void) => {
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
};

export default function ResetPasswordForm() {
    // The link carries its key in the fragment, which only the browser can read.
    const token = useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => null);
    const [error, setError] = useState<{ message: string } | null>(null);
    const [loading, setLoading] = useState(false);
    const [done, setDone] = useState(false);
    const submitting = useRef(false);
    useEffect(preloadAlerts, []);
    const message = useRef<HTMLDivElement>(null);
    useEffect(() => { if (error || done) message.current?.focus(); }, [error, done]);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) return;
        const data = new FormData(event.currentTarget);
        const password = String(data.get("password") ?? "");
        if (password !== data.get("confirmPassword")) { setError({ message: mismatch }); return; }
        submitting.current = true;
        setLoading(true); setError(null);
        try {
            const result = await apiPost("/api/v1/auth/reset-password", { token, password });
            if (result.ok) {
                setDone(true);
                // La pantalla de atrás ya ofrece iniciar sesión; sin poder abrir el aviso, alcanza con ella.
                await showSuccess({ title: t("¡Contraseña actualizada correctamente!"), text: t("Ya puedes iniciar sesión con la nueva.") }).catch(() => {});
            } else if (!await showServiceFailure(t("No pudimos cambiar tu contraseña"), result)) setError({ message: result.message });
        } finally { submitting.current = false; setLoading(false); }
    }

    if (done) return <AuthShell centered headline={t(headline)} title={t("Inicia sesión")}>
        <div ref={message} tabIndex={-1} role="status" className="mb-6 text-balance text-center text-base text-neutral-700 outline-none">{t("Usa tu contraseña nueva para entrar.")}</div>
        <Link className={primary} href="/login">{t("Iniciar sesión")}</Link>
    </AuthShell>;
    if (token === "") return <AuthShell centered headline={t(headline)} title={t("Falta parte del enlace")}>
        <p role="alert" className="mb-6 text-center text-base text-neutral-700">{t("Este enlace está incompleto. Ábrelo desde el correo o pide otro.")}</p>
        <Link className={primary} href="/forgot-password">{t("Pedir otro enlace")}</Link>
    </AuthShell>;
    const wrong = error?.message === mismatch;
    return <AuthShell centered headline={t(headline)} title={t("Crea una contraseña nueva")} intro={t("Úsala la próxima vez que inicies sesión.")}>
        <form method="post" onSubmit={submit} aria-busy={loading} className="flex flex-col gap-4">
            <fieldset disabled={loading || token === null} className="contents">
                <Input id="password" name="password" type="password" label={t("Contraseña nueva (mínimo 8)")} autoComplete="new-password"
                    minLength={8} maxLength={100} placeholder={t("8 caracteres o más")} required />
                <Input id="confirmPassword" name="confirmPassword" type="password" label={t("Repite la contraseña")} autoComplete="new-password"
                    minLength={8} maxLength={100} placeholder={t("Escríbela otra vez")} required
                    aria-invalid={wrong || undefined} aria-describedby={wrong ? "reset-error" : undefined} />
                {error && <div ref={message} id="reset-error" role="alert" tabIndex={-1} className="rounded-md bg-danger-50 p-3 text-sm text-danger-600">{error.message}</div>}
                <Button type="submit" disabled={loading || token === null} className="mt-1 min-h-12 bg-brand-deep text-base! hover:bg-brand-950!">{loading ? t("Guardando…") : t("Cambiar contraseña")}</Button>
            </fieldset>
            {error && !wrong && <p className="text-center text-sm"><Link className={link} href="/forgot-password">{t("Pedir otro enlace")}</Link></p>}
        </form>
    </AuthShell>;
}
