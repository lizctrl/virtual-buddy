"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import Input from "@/app/components/ui/Input";
import Button from "@/app/components/ui/Button";
import BookingReturnNotice from "./BookingReturnNotice";
import { apiPost } from "@/app/lib/api/client";

import { authNavigation } from "@/app/lib/auth-navigation";

interface LoginForm {
    email: string;
    password: string;
}

export default function LoginForm({ navigation }: { navigation: ReturnType<typeof authNavigation> }) {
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
            const result = await apiPost("/api/v1/auth/login", form);

            if (!result.ok) {
                setError(
                    result.message || "No se pudo iniciar sesión."
                );

                return;
            }

            router.push(destination);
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
                label="Correo electrónico"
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
                label="Contraseña"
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
            >
                {loading
                    ? "Iniciando sesión…"
                    : "Iniciar sesión"
                }
            </Button>

            </fieldset>
            {!navigation.service && <p className="text-center text-sm"><Link className="font-semibold text-brand-800 underline" href={`/login?intent=${navigation.intent === "business" ? "booking" : "business"}`}>{navigation.intent === "business" ? "Quiero reservar una cita" : "Quiero entrar a gestionar mi negocio"}</Link></p>}
            {navigation.intent === "business" && <p className="text-center text-xs text-neutral-600">Al ingresar irás al panel de tus negocios.</p>}
            <p className="text-center text-sm">
                ¿Todavía no tienes cuenta?{" "}

                <Link
                    href={`/register?${navigation.query}`}
                    className="inline-flex min-h-11 items-center font-medium text-brand-600 underline"
                >
                    Crear cuenta
                </Link>
            </p>
        </form>
    );
}
