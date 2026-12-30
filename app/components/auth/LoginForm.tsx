"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { preloadAlerts, showServiceFailure } from "@/app/components/ui/alerts";
import { ArrowRight, LockKeyhole, Mail } from "lucide-react";
import Input from "@/app/components/ui/Input";
import Button from "@/app/components/ui/Button";
import BookingReturnNotice from "./BookingReturnNotice";
import { apiGet, apiPost } from "@/app/lib/api/client";

import { t } from "@/app/lib/i18n";
import { authNavigation, takeLoginEmail } from "@/app/lib/auth-navigation";

/** The business lookup may never answer; a signed-in person must not wait for it. */
const LOOKUP_MS = 2500;

/** `open`: the person came without saying what for, so an account that has a business goes to its panel. */
export default function LoginForm({ navigation, open = false }: { navigation: ReturnType<typeof authNavigation>; open?: boolean }) {
    const destination = navigation.destination;
    const submitting = useRef(false);
    const router = useRouter();

    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const errorRef = useRef<HTMLDivElement>(null);
    useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);

    const formRef = useRef<HTMLFormElement>(null);
    useEffect(preloadAlerts, []);
    useEffect(() => {
        const email = takeLoginEmail();
        const field = formRef.current?.elements.namedItem("email");
        if (email && field instanceof HTMLInputElement) field.value = email;
    }, []);

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (submitting.current) return;
        // Read from the form: text written or autofilled before the page finished loading counts too.
        const data = new FormData(event.currentTarget);
        submitting.current = true;
        setError(null);
        setLoading(true);

        try {
            const result = await apiPost<{ user: { id: number } }>("/api/v1/auth/login", { email: String(data.get("email") ?? ""), password: String(data.get("password") ?? "") });

            if (!result.ok) {
                if (await showServiceFailure(t("No pudimos iniciar tu sesión"), result)) return;
                setError(
                    result.message || t("No se pudo iniciar sesión.")
                );

                return;
            }

            // If this lookup fails or is slow, the usual destination still works.
            const owned = open ? await Promise.race([
                apiGet<{ businesses: unknown[] }>(`/api/v1/business?ownerId=${result.data.user.id}&state=true&limit=1`).catch(() => null),
                new Promise<null>(resolve => setTimeout(() => resolve(null), LOOKUP_MS))
            ]) : null;
            router.push(owned?.ok && owned.data.businesses.length ? "/dashboard" : destination);
            router.refresh();

        } catch {
            setError(t("No se pudo conectar con el servidor. Inténtalo de nuevo."));
        } finally {
            submitting.current = false;
            setLoading(false);
        }
    }

    return (
        <form
            ref={formRef}
            // POST so a submit before hydration never puts the password in the URL.
            method="post"
            onSubmit={handleSubmit}
            className="flex flex-col gap-3"
            aria-busy={loading}
        >
            <BookingReturnNotice service={navigation.service} />
            <fieldset disabled={loading} className="contents">
            <Input
                id="email"
                name="email"
                type="email"
                label={t("Correo electrónico")} labelHidden icon={<Mail className="size-5" strokeWidth={1.75} />}
                autoComplete="email" maxLength={254}
                placeholder={t("Correo electrónico")}
                required
            />

            <Input
                id="password"
                name="password"
                type="password"
                label={t("Contraseña")} labelHidden icon={<LockKeyhole className="size-5" strokeWidth={1.75} />}
                autoComplete="current-password" maxLength={100}
                placeholder={t("Contraseña")}
                required
            />

            <p className="-my-2 text-right"><Link className="inline-flex min-h-11 items-center rounded text-base font-medium text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand" href={open ? "/forgot-password" : `/forgot-password?${navigation.query}`}>{t("¿Olvidaste tu contraseña?")}</Link></p>

            {error && (
                <div
                    role="alert" tabIndex={-1} ref={errorRef}
                    className="
                        rounded-md
                        bg-danger-50
                        p-3
                        text-sm
                        text-danger-600
                    "
                >
                    {error}
                </div>
            )}

            <Button type="submit" disabled={loading} className="relative min-h-12 rounded-xl! px-12! text-base! focus-visible:outline-brand!">
                {loading ? t("Iniciando sesión…") : t("Iniciar sesión")}
                <ArrowRight aria-hidden="true" className="absolute top-1/2 right-4 size-6 -translate-y-1/2" strokeWidth={1.75} />
            </Button>
            </fieldset>
            <p className="mt-2 flex items-center gap-4 text-sm text-[#e2f2f1] before:h-px before:flex-1 before:bg-field after:h-px after:flex-1 after:bg-field">{t("¿Aún no tienes cuenta?")}</p>
            <Link href={open ? "/register" : `/register?${navigation.query}`}
                className="flex min-h-12 items-center justify-center rounded-xl border border-field text-base font-semibold hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">{t("Crear cuenta gratis")}</Link>
        </form>
    );
}
