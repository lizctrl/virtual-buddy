"use client";

import {
    ChangeEvent,
    FormEvent,
    useEffect, useRef, useState
} from "react";

import { useRouter } from "next/navigation";
import Link from "next/link";

import Input from "@/app/components/ui/Input";
import Button from "@/app/components/ui/Button";
import BookingReturnNotice from "./BookingReturnNotice";
import { apiPost } from "@/app/lib/api/client";

import LegalAcceptanceFields, { legalPayload } from "@/app/components/legal/LegalAcceptanceFields";
import { authNavigation, type AccountIntent } from "@/app/lib/auth-navigation";

interface RegisterForm {
    name: string;
    last_name: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword: string;
}

const initialForm: RegisterForm = {
    name: "",
    last_name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: ""
};

export default function RegisterForm({ navigation }: { navigation: ReturnType<typeof authNavigation> }) {
    const [intent, setIntent] = useState<AccountIntent>(navigation.intent);
    const currentNavigation = authNavigation(navigation.service, intent);
    const submitting = useRef(false);
    const router = useRouter();

    const [form, setForm] =
        useState<RegisterForm>(initialForm);

    const [accepted, setAccepted] = useState(false);

    const [error, setError] =
        useState<string | null>(null);

    const [loading, setLoading] =
        useState(false);
    const errorRef = useRef<HTMLDivElement>(null);
    useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);

    function handleChange(
        event: ChangeEvent<HTMLInputElement>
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
        setError(null);

        if (form.password !== form.confirmPassword) {
            setError("Las contraseñas no coinciden.");
            return;
        }

        submitting.current = true;
        setLoading(true);

        try {
            const result = await apiPost("/api/v1/auth/register", {
                name: form.name,
                last_name: form.last_name,
                email: form.email,
                phone: form.phone,
                password: form.password,
                ...legalPayload(accepted)
            });

            if (!result.ok) {
                setError(
                    result.message || "No se pudo crear la cuenta."
                );

                return;
            }

            router.push(currentNavigation.destination);
            router.refresh();

        } catch {
            setError("No se pudo conectar con el servidor. Inténtalo de nuevo.");
        } finally {
            submitting.current = false;
            setLoading(false);
        }
    }

    const mismatch = error === "Las contraseñas no coinciden.";
    return (
        <form
            // POST so a submit before hydration never puts the password in the URL.
            method="post"
            onSubmit={handleSubmit}
            className="flex flex-col gap-3"
            aria-busy={loading}
        >
            <BookingReturnNotice service={navigation.service} registration />
            {!navigation.service &&
                <fieldset disabled={loading} className="min-w-0">
                    <legend className="sr-only">¿Qué quieres hacer primero?</legend>
                    <div className="grid grid-cols-2 gap-1 rounded-xl bg-brand-100 p-1">
                        {([["business", "Crear mi negocio"], ["booking", "Reservar una cita"]] as const).map(([value, label]) =>
                            <label key={value} className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg px-2 text-center text-sm font-semibold leading-tight text-neutral-700 transition-colors hover:text-brand-deep has-checked:bg-white has-checked:text-brand-deep has-checked:shadow-card has-focus-visible:outline-2 has-focus-visible:outline-brand-700">
                                <input type="radio" name="intent" value={value} checked={intent === value} onChange={() => setIntent(value)} className="sr-only" />{label}
                            </label>)}
                    </div>
                </fieldset>}
            <fieldset disabled={loading} className="contents">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                    id="name"
                    name="name"
                    icon="profile" label="Nombre" autoComplete="given-name" maxLength={100}
                    value={form.name}
                    onChange={handleChange}
                    required
                />

                <Input
                    id="last_name"
                    name="last_name"
                    icon="profile" label="Apellidos" autoComplete="family-name" maxLength={100}
                    value={form.last_name}
                    onChange={handleChange}
                    required
                />
            </div>

            <div className="grid gap-3 lg:[@media(max-height:45rem)]:grid-cols-2">
            <Input id="email" name="email" type="email" icon="email" label="Correo electrónico" autoComplete="email" maxLength={254}
                placeholder="nombre@correo.com" value={form.email} onChange={handleChange} required />
            <Input id="phone" name="phone" type="tel" icon="phone" label="Teléfono" autoComplete="tel" maxLength={50}
                value={form.phone} onChange={handleChange} required />
            </div>
            <Input id="password" name="password" type="password" icon="lock" label="Contraseña (mínimo 8)" autoComplete="new-password" minLength={8} maxLength={100}
                value={form.password} onChange={handleChange} required />
            <Input id="confirmPassword" name="confirmPassword" type="password" icon="lock" label="Confirmar contraseña" autoComplete="new-password" minLength={8} maxLength={100}
                aria-invalid={mismatch || undefined} aria-describedby={mismatch ? "register-error" : undefined}
                value={form.confirmPassword} onChange={handleChange} required />

            <LegalAcceptanceFields value={accepted} onChange={setAccepted} />

            {error && (
                <div
                    id="register-error" role="alert" tabIndex={-1} ref={errorRef}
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
                    ? "Creando cuenta…"
                    : "Crear cuenta"
                }
            </Button>

            </fieldset>
            <p className="text-center text-sm">
                ¿Ya tienes cuenta?{" "}

                <Link
                    href={`/login?${currentNavigation.query}`}
                    className="inline-flex min-h-11 items-center font-bold text-brand-800 underline"
                >
                    Iniciar sesión
                </Link>
            </p>
        </form>
    );
}
