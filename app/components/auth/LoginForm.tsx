"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import Input from "@/app/components/ui/Input";
import Button from "@/app/components/ui/Button";
import BookingReturnNotice from "./BookingReturnNotice";
import { apiGet, apiPost } from "@/app/lib/api/client";

import { authNavigation } from "@/app/lib/auth-navigation";

interface LoginForm {
    email: string;
    password: string;
}

/** `open`: the person came without saying what for, so an account that has a business goes to its panel. */
export default function LoginForm({ navigation, open = false }: { navigation: ReturnType<typeof authNavigation>; open?: boolean }) {
    const destination = navigation.destination;
    const submitting = useRef(false);
    const router = useRouter();

    const [form, setForm] = useState<LoginForm>({
        email: "",
        password: ""
    });

    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const errorRef = useRef<HTMLDivElement>(null);
    useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);

    function handleChange(
        event: React.ChangeEvent<HTMLInputElement>
    ) {
        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value
        }));
    }

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (submitting.current) return;
        submitting.current = true;
        setError(null);
        setLoading(true);

        try {
            const result = await apiPost<{ user: { id: number } }>("/api/v1/auth/login", form);

            if (!result.ok) {
                setError(
                    result.message || "No se pudo iniciar sesión."
                );

                return;
            }

            // If this lookup fails, the usual destination still works.
            const owned = open ? await apiGet<{ businesses: unknown[] }>(`/api/v1/business?ownerId=${result.data.user.id}&state=true&limit=1`).catch(() => null) : null;
            router.push(owned?.ok && owned.data.businesses.length ? "/dashboard" : destination);
            router.refresh();

        } catch {
            setError("No se pudo conectar con el servidor. Inténtalo de nuevo.");
        } finally {
            submitting.current = false;
            setLoading(false);
        }
    }

    return (
        <form
            // POST so a submit before hydration never puts the password in the URL.
            method="post"
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
            aria-busy={loading}
        >
            <BookingReturnNotice service={navigation.service} />
            <fieldset disabled={loading} className="contents">
            <Input
                id="email"
                name="email"
                type="email"
                icon="email" label="Correo electrónico"
                autoComplete="email" maxLength={254}
                placeholder="nombre@correo.com"
                value={form.email}
                onChange={handleChange}
                required
            />

            <Input
                id="password"
                name="password"
                type="password"
                icon="lock" label="Contraseña"
                autoComplete="current-password" maxLength={100}
                placeholder="Escribe tu contraseña"
                value={form.password}
                onChange={handleChange}
                required
            />

            <p className="-mt-2 text-right text-sm"><Link className="inline-flex min-h-11 items-center font-semibold text-brand-800 underline" href={`/forgot-password?${navigation.query}`}>¿Olvidaste tu contraseña?</Link></p>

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

            <Button
                type="submit"
                disabled={loading}
                className="min-h-12 bg-brand-deep text-base! hover:bg-brand-950!"
            >
                {loading
                    ? "Iniciando sesión…"
                    : "Iniciar sesión"
                }
            </Button>

            </fieldset>
            <p className="text-center text-sm">
                ¿Todavía no tienes cuenta?{" "}

                <Link
                    href={`/register?${navigation.query}`}
                    className="inline-flex min-h-11 items-center font-bold text-brand-800 underline"
                >
                    Crear cuenta
                </Link>
            </p>
        </form>
    );
}
