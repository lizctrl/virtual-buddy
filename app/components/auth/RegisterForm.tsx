"use client";

import { type FormEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole, Mail, Phone, UserRound } from "lucide-react";
import Link from "next/link";
import { preloadAlerts, showServiceFailure } from "@/app/components/ui/alerts";
import Input from "@/app/components/ui/Input";
import Button from "@/app/components/ui/Button";
import BookingReturnNotice from "./BookingReturnNotice";
import { apiPost } from "@/app/lib/api/client";
import LegalAcceptanceFields, { legalPayload } from "@/app/components/legal/LegalAcceptanceFields";
import { authNavigation, rememberLoginEmail, type AccountIntent } from "@/app/lib/auth-navigation";
import { t } from "@/app/lib/i18n";
import { emailTaken } from "@/app/lib/api/error-messages";

const empty = { name: "", last_name: "", email: "", phone: "", password: "" };
type Step = 1 | 2;
type Problem = { message: string; field?: "email" | "password" };

/** Dos pasos cortos: acceso y datos. `open`: la persona llegó sin decir a qué viene; solo entonces se le pregunta.
 *  Los campos no son controlados: se leen del formulario, así no se pierde lo escrito o autocompletado antes de que cargue la página. */
export default function RegisterForm({ navigation, open = false }: { navigation: ReturnType<typeof authNavigation>; open?: boolean }) {
    const [step, setStep] = useState<Step>(1);
    // The first field takes focus only after moving between steps, never on load.
    const [moved, setMoved] = useState(false);
    // Briefly deaf to the pointer after moving: a double click must never reach the consent box.
    const [settling, setSettling] = useState(false);
    const [form, setForm] = useState(empty);
    const [intent, setIntent] = useState<AccountIntent | null>(open ? null : navigation.intent);
    const [accepted, setAccepted] = useState(false);
    const [error, setError] = useState<Problem | null>(null);
    const [loading, setLoading] = useState(false);
    const submitting = useRef(false);
    const formRef = useRef<HTMLFormElement>(null);
    const errorRef = useRef<HTMLDivElement>(null);
    const router = useRouter();
    useEffect(preloadAlerts, []);
    const target = authNavigation(navigation.service, intent);
    useEffect(() => { if (error) errorRef.current?.focus(); }, [error, step]);
    useEffect(() => {
        if (!settling) return;
        const timer = setTimeout(() => setSettling(false), 500);
        return () => clearTimeout(timer);
    }, [settling]);

    function written() {
        const data = new FormData(formRef.current!);
        const values = { ...form };
        for (const key of Object.keys(empty) as (keyof typeof empty)[]) if (data.has(key)) values[key] = String(data.get(key));
        return { values, chosen: (data.get("intent") as AccountIntent | null) ?? intent };
    }

    function show(next: Step) {
        const { values, chosen } = written();
        setForm(values);
        setIntent(chosen);
        setMoved(true);
        setSettling(true);
        setStep(next);
    }

    // The second step is a history entry, so the browser's Back returns to the first one. One lasting listener: Next
    // re-renders while popstate is being delivered, and a listener replaced at that moment never hears it.
    const onHistory = useEffectEvent((event: PopStateEvent) => {
        const next: Step = event.state?.registerStep === 2 ? 2 : 1;
        // After a reload the entry may say 2 with nothing written yet.
        if (next === step || (next === 2 && !written().values.password)) return;
        setError(previous => previous?.field ? previous : null);
        show(next);
    });
    useEffect(() => {
        const listener = (event: PopStateEvent) => onHistory(event);
        window.addEventListener("popstate", listener);
        return () => window.removeEventListener("popstate", listener);
    }, []);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) return;
        setError(null);
        const { values } = written();

        if (step === 1) {
            // Password managers can fill a value that skips the browser's own length check.
            if (values.password.length < 8 || values.password.length > 100) {
                setError({ message: t("Usa una contraseña de entre 8 y 100 caracteres."), field: "password" });
                return;
            }
            show(2);
            if (window.history.state?.registerStep !== 2) window.history.pushState({ registerStep: 2 }, "");
            return;
        }

        submitting.current = true;
        setLoading(true);
        try {
            const result = await apiPost("/api/v1/auth/register", { ...values, ...legalPayload(accepted) });
            if (!result.ok) {
                if (await showServiceFailure(t("No pudimos crear tu cuenta"), result)) return;
                const taken = result.message === emailTaken;
                setError({ message: result.message || t("No se pudo crear la cuenta."), field: taken ? "email" : undefined });
                if (taken && window.history.state?.registerStep === 2) window.history.back();
                return;
            }
            router.push(target.destination);
            router.refresh();
        } catch {
            setError({ message: t("No se pudo conectar con el servidor. Inténtalo de nuevo.") });
        } finally {
            submitting.current = false;
            setLoading(false);
        }
    }

    const invalid = (field: Problem["field"]) => error?.field === field ? { "aria-invalid": true, "aria-describedby": "register-error" } : {};
    const loginHref = open ? "/login" : `/login?${target.query}`;
    return (
        <form
            ref={formRef}
            // POST so a submit before hydration never puts the password in the URL.
            method="post"
            onSubmit={handleSubmit}
            onChange={() => error && setError(null)}
            className={`flex flex-col gap-4 ${settling ? "pointer-events-none" : ""}`}
            aria-busy={loading}
        >
            <p id="register-step" className="mb-2 text-base text-muted">{t("Paso {step} de 2", { step })}</p>
            {step === 1 && <BookingReturnNotice service={navigation.service} registration />}
            <fieldset disabled={loading} className="contents">
            {step === 1 ? <>
                {open && <fieldset className="min-w-0">
                    <legend className="mb-2 text-sm font-semibold">{t("¿Qué quieres hacer primero?")}</legend>
                    <div className="grid grid-cols-2 gap-1 rounded-xl border border-field p-1">
                        {([["business", t("Crear mi negocio")], ["booking", t("Reservar una cita")]] as const).map(([value, label]) =>
                            <label key={value} className="relative flex min-h-11 cursor-pointer items-center justify-center rounded-lg px-2 text-center text-sm font-semibold leading-tight transition-colors hover:bg-white/8 has-checked:bg-brand has-checked:text-on-brand! has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand">
                                <input type="radio" name="intent" value={value} defaultChecked={intent === value} required className="sr-only" />{label}
                            </label>)}
                    </div>
                </fieldset>}
                <Input key="email" id="email" name="email" type="email" label={t("Correo electrónico")} icon={<Mail className="size-5" strokeWidth={1.75} />} autoComplete="email" maxLength={254}
                    placeholder={t("nombre@correo.com")} autoFocus={moved} defaultValue={form.email} required {...invalid("email")} />
                <Input key="password" id="password" name="password" type="password" label={t("Contraseña (mínimo 8)")} icon={<LockKeyhole className="size-5" strokeWidth={1.75} />} placeholder={t("8 caracteres o más")} autoComplete="new-password" minLength={8} maxLength={100}
                    defaultValue={form.password} required {...invalid("password")} />
            </> : <>
                <Input key="name" id="name" name="name" label={t("Nombre")} icon={<UserRound className="size-5" strokeWidth={1.75} />} autoComplete="given-name" maxLength={100}
                    autoFocus aria-describedby="register-step" defaultValue={form.name} required />
                <Input key="last_name" id="last_name" name="last_name" label={t("Apellidos")} icon={<UserRound className="size-5" strokeWidth={1.75} />} autoComplete="family-name" maxLength={100}
                    defaultValue={form.last_name} required />
                <Input key="phone" id="phone" name="phone" type="tel" label={t("Teléfono")} icon={<Phone className="size-5" strokeWidth={1.75} />} autoComplete="tel" maxLength={50}
                    defaultValue={form.phone} required />
                <LegalAcceptanceFields value={accepted} onChange={setAccepted} />
            </>}

            {error && <div id="register-error" role="alert" tabIndex={-1} ref={errorRef} className="rounded-md bg-danger-50 p-3 text-sm text-danger-600">
                {error.message}
                {error.field === "email" && <>{" "}<Link href={loginHref} onClick={() => rememberLoginEmail(form.email)} className="inline-block py-1 font-bold underline">{t("Iniciar sesión con este correo")}</Link></>}
            </div>}

            <Button type="submit" disabled={loading} className="mt-1 min-h-12 rounded-xl! text-base! focus-visible:outline-brand!">
                {step === 1 ? t("Continuar") : loading ? t("Creando cuenta…") : t("Crear cuenta")}
            </Button>
            </fieldset>
            <div className="flex -mb-2 min-h-11 items-center justify-center text-center text-base">
                {step === 1
                    ? <p className="flex flex-wrap items-center justify-center gap-x-3">{t("¿Ya tienes cuenta?")}{" "}<Link href={loginHref} className="inline-flex min-h-11 items-center rounded font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand">{t("Iniciar sesión")}</Link></p>
                    : <button type="button" disabled={loading} onClick={() => window.history.back()} className="min-h-11 cursor-pointer rounded px-3 font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-brand">{t("Volver")}</button>}
            </div>
        </form>
    );
}
