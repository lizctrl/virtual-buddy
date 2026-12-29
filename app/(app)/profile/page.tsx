"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAppAccount } from "@/app/components/layout/AppLayout";
import AppIcon from "@/app/components/ui/AppIcon";
import Input from "@/app/components/ui/Input";
import PanelSection, { failedNotice, savedNotice } from "@/app/components/dashboard/PanelSection";
import { panelPrimary, panelSecondary } from "@/app/components/dashboard/panel-styles";
import { apiGet, apiPost, apiPut } from "@/app/lib/api/client";
import { profileFields } from "@/app/lib/profile-form";
import { parseProfilePicture } from "@/app/lib/profile-picture";
import WhatsappReminders from "@/app/components/ui/WhatsappReminders";
import type { User } from "@/app/types/types";
import RequestFeedback from "@/app/components/ui/RequestFeedback";

function ProfileAvatar({ picture, initials }: { picture: string; initials: string }) {
    const [failed, setFailed] = useState(false);

    return (
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-xl font-bold text-brand-800">
            {picture && !failed ? (
                // User-supplied image URLs are loaded directly by the browser.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={picture} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="size-full object-cover" />
            ) : (
                <span aria-hidden="true">{initials}</span>
            )}
        </div>
    );
}

function AccountDetails({ user, onSave }: { user: User; onSave: (user: User) => void }) {
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const submitting = useRef(false);
    const editButton = useRef<HTMLButtonElement>(null);
    const form = useRef<HTMLFormElement>(null);
    const [fieldErrors, setFieldErrors] = useState<ReturnType<typeof profileFields>["errors"]>({});
    const errorAlert = useRef<HTMLParagraphElement>(null);
    useEffect(() => { if (error) errorAlert.current?.focus(); }, [error]);

    function edit(open: boolean) {
        setEditing(open);
        setError("");
        setNotice("");
        setFieldErrors({});
        if (!open) requestAnimationFrame(() => editButton.current?.focus());
    }

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submitting.current) return;
        const fields = profileFields(new FormData(event.currentTarget));
        setFieldErrors(fields.errors);
        setError("");
        const first = Object.keys(fields.errors)[0];
        if (first) {
            requestAnimationFrame(() => form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus());
            return;
        }
        submitting.current = true;
        setSaving(true);
        try {
            const result = await apiPut<{ user: User }>(`/api/v1/user/${user.id}`, fields.data);
            if (!result.ok) {
                setError(result.message);
                requestAnimationFrame(() => errorAlert.current?.focus());
                return;
            }
            onSave(result.data.user);
            setEditing(false);
            setNotice("Datos guardados.");
            requestAnimationFrame(() => editButton.current?.focus());
        } finally { setSaving(false); submitting.current = false; }
    }

    return (
        <PanelSection id="account-details-title" icon="profile" tone="petrol" title="Tus datos" text="Los negocios los usan para tus citas."
            aside={!editing && <button ref={editButton} type="button" className={panelSecondary} onClick={() => edit(true)}><AppIcon name="edit" className="size-4 shrink-0" />Editar datos</button>}>
            {editing ? (
                <form ref={form} onSubmit={save} aria-busy={saving} aria-describedby={error ? "account-save-error" : undefined} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2"><Input id="account-name" name="name" label="Nombre" defaultValue={user.name}
                        error={fieldErrors.name} onChange={() => setFieldErrors(previous => ({ ...previous, name: undefined }))}
                        autoComplete="given-name" autoFocus required maxLength={100} disabled={saving} className="w-full min-w-0 text-sm" />
                    <Input id="account-last-name" name="last_name" label="Apellidos" defaultValue={user.last_name}
                        error={fieldErrors.last_name} onChange={() => setFieldErrors(previous => ({ ...previous, last_name: undefined }))}
                        autoComplete="family-name" maxLength={100} disabled={saving} className="w-full min-w-0 text-sm" /></div>
                    <Input id="account-phone" name="phone" label="Teléfono" defaultValue={user.phone}
                        error={fieldErrors.phone} onChange={() => setFieldErrors(previous => ({ ...previous, phone: undefined }))}
                        type="tel" autoComplete="tel" maxLength={50} disabled={saving} className="w-full min-w-0 text-sm" />
                    <p className="text-sm text-neutral-600">Entras con <strong className="font-semibold break-all text-ink">{user.email}</strong>. El correo no se cambia aquí.</p>
                    {error && <p id="account-save-error" ref={errorAlert} tabIndex={-1} role="alert" className={failedNotice}>{error}</p>}
                    <div className="flex flex-wrap gap-2">
                        <button type="submit" className={panelPrimary} disabled={saving}>{saving ? "Guardando…" : "Guardar datos"}</button>
                        <button type="button" className={panelSecondary} disabled={saving} onClick={() => edit(false)}>Cancelar edición</button>
                    </div>
                </form>
            ) : (
                <dl className="divide-y divide-line">
                    {[["Nombre", `${user.name} ${user.last_name}`.trim()], ["Correo para entrar", user.email], ["Teléfono", user.phone || "Sin registrar"]].map(([label, value]) =>
                        <div key={label} className="py-3 first:pt-0 last:pb-0">
                            <dt className="text-sm text-neutral-600">{label}</dt>
                            <dd className="mt-0.5 font-semibold text-ink [overflow-wrap:anywhere]">{value}</dd>
                        </div>)}
                </dl>
            )}
            {notice && <p role="status" className={`mt-4 ${savedNotice}`}>{notice}</p>}
        </PanelSection>
    );
}

export default function ProfilePage() {
    const { updateAccount } = useAppAccount();
    const [user, setUser] = useState<User | null>(null);
    const [savedPicture, setSavedPicture] = useState("");
    const [picture, setPicture] = useState("");
    const [error, setError] = useState<{ message: string; status: number } | null>(null);
    const [saveError, setSaveError] = useState("");
    const [notice, setNotice] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [retry, setRetry] = useState(0);
    const submitting = useRef(false);
    const pictureError = useRef<HTMLParagraphElement>(null);
    const pictureForm = useRef<HTMLFormElement>(null);
    const [invalidPicture, setInvalidPicture] = useState(false);
    useEffect(() => { if (saveError) pictureError.current?.focus(); }, [saveError]);

    useEffect(() => {
        let active = true;
        async function load() {
            const account = await apiGet<User>("/api/v1/auth/me");
            if (!active) return;
            if (!account.ok) {
                setError({ message: account.message, status: account.status });
                setLoading(false);
                return;
            }

            const result = await apiGet<{ profiles: { picture: string }[] }>(
                "/api/v1/profile?picture=true&state=true&sortBy=id&sortOrder=desc&limit=1"
            );
            if (!active) return;
            if (result.ok) {
                const image = result.data.profiles[0]?.picture ?? "";
                setSavedPicture(image);
                setPicture(image);
                setUser(account.data);
            } else {
                setError({ message: result.message, status: result.status });
            }
            setLoading(false);
        }
        void load();
        return () => { active = false; };
    }, [retry]);

    function editPicture(value: string) {
        setPicture(value);
        setInvalidPicture(false);
        setNotice("");
        setSaveError("");
    }

    async function handleSave(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!user || submitting.current || picture.trim() === savedPicture) return;
        const value = parseProfilePicture(picture);
        if (value === null) {
            setInvalidPicture(true);
            setSaveError("Usa una dirección de imagen que empiece con https:// o http://.");
            requestAnimationFrame(() => pictureError.current?.focus());
            return;
        }

        submitting.current = true;
        setSaving(true);
        setSaveError("");
        setNotice("");
        try {
            const result = await apiPost<{ profile: { picture: string } }>("/api/v1/profile", { picture: value });
            if (result.ok) {
                setSavedPicture(result.data.profile.picture);
                setPicture(result.data.profile.picture);
                setNotice("Foto guardada.");
            } else {
                setSaveError(result.message);
                requestAnimationFrame(() => pictureError.current?.focus());
            }
        } finally { setSaving(false); submitting.current = false; }
    }

    const pictureDirty = picture.trim() !== savedPicture;
    function focusPicture() { requestAnimationFrame(() => pictureForm.current?.querySelector<HTMLInputElement>("input")?.focus()); }

    const name = user ? `${user.name} ${user.last_name}`.trim() : "";
    const initials = name.split(/\s+/).slice(0, 2).map(part => Array.from(part)[0] ?? "").join("").toLocaleUpperCase("es-CR") || "?";
    const preview = parseProfilePicture(picture) ?? (parseProfilePicture(savedPicture) || "");

    return (
        <section lang="es" aria-labelledby="profile-title" className="space-y-4">
            <header className="mb-5">
                <h1 id="profile-title" tabIndex={-1} className="text-2xl font-bold text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600">Mi perfil</h1>
                <p className="mt-1 text-sm text-muted">Tus datos y tu foto.</p>
            </header>
            {(loading || error) && <RequestFeedback loading="Cargando tu perfil…"
                error={error && (error.status === 401 ? "Inicia sesión para ver tu perfil." : `No se pudo cargar tu perfil. ${error.message}`)}
                onRetry={() => { setError(null); setLoading(true); setRetry(n => n + 1); }} successFocusId="profile-title" />}
            {error?.status === 401 && <Link href="/login" className={panelSecondary}>Iniciar sesión</Link>}

            {user && <div className="grid min-w-0 gap-4 xl:grid-cols-2">
                <AccountDetails user={user} onSave={account => { setUser(account); updateAccount(account); }} />

                <PanelSection id="profile-picture-title" icon="photo" tone="sand" title="Tu foto" text="Si no pones una, se ven tus iniciales.">
                    <div className="flex min-w-0 flex-wrap items-center gap-4">
                        <ProfileAvatar key={preview} picture={preview} initials={initials} />
                        <div className="min-w-0 flex-1 basis-40">
                            <p className="text-lg font-bold text-ink [overflow-wrap:anywhere]">{name}</p>
                            <p role="status" className="text-sm text-neutral-600">{pictureDirty ? "Vista previa: todavía no está guardada." : "Así se ve en tu perfil."}</p>
                        </div>
                    </div>
                    <form ref={pictureForm} onSubmit={handleSave} aria-busy={saving} aria-describedby={saveError ? "picture-save-error" : undefined} className="mt-4 space-y-3 border-t border-line pt-4">
                        <div>
                            <Input id="picture" name="picture" type="url" label="Enlace de la imagen" placeholder="https://…"
                                aria-invalid={invalidPicture || undefined} maxLength={2048} value={picture} onChange={event => editPicture(event.target.value)} disabled={saving}
                                aria-describedby={saveError ? "profile-picture-hint picture-save-error" : "profile-picture-hint"} className="w-full min-w-0 text-sm" />
                            <p id="profile-picture-hint" className="mt-1 text-xs text-neutral-600">Pega el enlace de una imagen que ya esté en internet.</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button type="submit" className={panelPrimary} disabled={saving || !pictureDirty}>
                                {saving ? "Guardando…" : "Guardar foto"}
                            </button>
                            {!!picture && (
                                <button type="button" className={panelSecondary} disabled={saving} onClick={() => { editPicture(""); focusPicture(); }}>
                                    Usar iniciales
                                </button>
                            )}
                            {pictureDirty && <button type="button" className={panelSecondary} disabled={saving}
                                onClick={() => { editPicture(savedPicture); focusPicture(); }}>Deshacer</button>}
                        </div>
                        {notice && <p role="status" className={savedNotice}>{notice}</p>}
                        {saveError && <p id="picture-save-error" ref={pictureError} tabIndex={-1} role="alert" className={failedNotice}>{saveError}</p>}
                    </form>
                </PanelSection>
                {/* A new phone needs a new acceptance. */}
                <WhatsappReminders key={user.phone} />
            </div>}
        </section>
    );
}
