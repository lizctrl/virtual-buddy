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

import { legalVersions } from "@/app/lib/legal";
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

    // Never pre-checked, and one box per document: each acceptance is its own decision.
    const [accepted, setAccepted] = useState({ privacy: false, terms: false });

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
                privacyVersion: accepted.privacy ? legalVersions.privacy : null,
                termsVersion: accepted.terms ? legalVersions.terms : null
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

    return (
        <form
            // POST so a submit before hydration never puts the password in the URL.
            method="post"
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
            aria-busy={loading}
        >
            <BookingReturnNotice service={navigation.service} registration />
            {!navigation.service &&
                <fieldset disabled={loading} className="grid gap-2 rounded-xl border border-indigo-100 p-3">
                    <legend className="px-1 text-sm font-semibold">¿Qué quieres hacer primero?</legend>
                    {([ ["booking", "Reservar una cita"], ["business", "Crear mi negocio"] ] as const).map(([value, label]) =>
                        <label key={value} className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm focus-within:ring-2 focus-within:ring-indigo-600">
                            <input type="radio" name="intent" value={value} checked={intent === value} onChange={() => setIntent(value)} />{label}
                        </label>)}
                    <p className="text-xs text-slate-600">Puedes hacer ambas cosas con la misma cuenta.</p>
                </fieldset>}
            <fieldset disabled={loading} className="contents">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                    id="name"
                    name="name"
                    label="Nombre" autoComplete="given-name" maxLength={100}
                    value={form.name}
                    onChange={handleChange}
                    required
                />

                <Input
                    id="last_name"
                    name="last_name"
                    label="Apellidos" autoComplete="family-name" maxLength={100}
                    value={form.last_name}
                    onChange={handleChange}
                    required
                />
            </div>

            <Input
                id="email"
                name="email"
                type="email"
                label="Correo electrónico" autoComplete="email" maxLength={254}
                placeholder="nombre@correo.com"
                value={form.email}
                onChange={handleChange}
                required
            />

            <Input
                id="phone"
                name="phone"
                type="tel"
                label="Teléfono" autoComplete="tel" maxLength={50}
                value={form.phone}
                onChange={handleChange}
                required
            />

            <Input
                id="password"
                name="password"
                type="password"
                label="Contraseña (8 a 100 caracteres)" autoComplete="new-password" minLength={8} maxLength={100}
                value={form.password}
                onChange={handleChange}
                required
            />

            <Input
                id="confirmPassword"
                aria-invalid={error === "Las contraseñas no coinciden." || undefined}
                aria-describedby={error === "Las contraseñas no coinciden." ? "register-error" : undefined}
                name="confirmPassword"
                type="password"
                label="Confirmar contraseña" autoComplete="new-password" minLength={8} maxLength={100}
                value={form.confirmPassword}
                onChange={handleChange}
                required
            />

            <div className="grid gap-1">
                {([
                    ["privacy", "Acepto la", "política de privacidad", "/privacy"],
                    ["terms", "Acepto las", "condiciones de uso", "/terms"]
                ] as const).map(([key, lead, name, href]) =>
                    <div key={key} className="flex min-h-11 items-center gap-3 text-sm">
                        <input id={`accept-${key}`} type="checkbox" required checked={accepted[key]}
                            onChange={event => setAccepted(previous => ({ ...previous, [key]: event.target.checked }))}
                            className="size-5 shrink-0 accent-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700" />
                        <p>
                            <label htmlFor={`accept-${key}`}>{lead} {name}.</label>{" "}
                            <Link href={href} target="_blank" className="inline-flex min-h-11 items-center font-medium text-indigo-700 underline"
                                aria-label={`Leer ${name} (se abre en otra pestaña)`}>Leer</Link>
                        </p>
                    </div>)}
            </div>

            {error && (
                <div
                    id="register-error" role="alert" tabIndex={-1} ref={errorRef}
                    className="
                        rounded-md
                        bg-red-50
                        p-3
                        text-sm
                        text-red-600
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
                    ? "Creando cuenta…"
                    : "Crear cuenta"
                }
            </Button>

            </fieldset>
            <p className="text-center text-sm">
                ¿Ya tienes cuenta?{" "}

                <Link
                    href={`/login?${currentNavigation.query}`}
                    className="font-medium text-blue-600"
                >
                    Iniciar sesión
                </Link>
            </p>
        </form>
    );
}
