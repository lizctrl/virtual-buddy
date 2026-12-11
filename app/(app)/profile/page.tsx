"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAppAccount } from "@/app/components/layout/AppLayout";
import AppIcon from "@/app/components/ui/AppIcon";
import Input from "@/app/components/ui/Input";
import { panelPrimary, panelSecondary } from "@/app/components/dashboard/panel-styles";
import { apiGet, apiPost, apiPut } from "@/app/lib/api/client";
import { profileFields } from "@/app/lib/profile-form";
import { parseProfilePicture } from "@/app/lib/profile-picture";
import type { User } from "@/app/types/types";
import RequestFeedback from "@/app/components/ui/RequestFeedback";

function ProfileAvatar({ picture, initials }: { picture: string; initials: string }) {
    const [failed, setFailed] = useState(false);

    return (
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-white bg-indigo-100 text-xl font-bold text-indigo-800 shadow-sm sm:size-24">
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
            setNotice("Datos de la cuenta guardados.");
            requestAnimationFrame(() => editButton.current?.focus());
        } finally { setSaving(false); submitting.current = false; }
    }

    return (
        <section aria-labelledby="account-details-title" className="min-w-0 rounded-xl border border-indigo-100 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 id="account-details-title" className="font-bold text-slate-900">Datos de la cuenta</h3>
                {!editing && (
                    <button ref={editButton} type="button" className={panelSecondary} onClick={() => edit(true)}>Editar datos</button>
                )}
            </div>
            {editing ? (
                <form ref={form} onSubmit={save} aria-busy={saving} aria-describedby={error ? "account-save-error" : undefined} className="mt-3 space-y-3">
                    <Input id="account-name" name="name" label="Nombre" defaultValue={user.name}
                        error={fieldErrors.name} onChange={() => setFieldErrors(previous => ({ ...previous, name: undefined }))}
                        autoComplete="given-name" autoFocus required maxLength={100} disabled={saving} className="w-full min-w-0 text-sm" />
                    <Input id="account-last-name" name="last_name" label="Apellidos" defaultValue={user.last_name}
                        error={fieldErrors.last_name} onChange={() => setFieldErrors(previous => ({ ...previous, last_name: undefined }))}
                        autoComplete="family-name" maxLength={100} disabled={saving} className="w-full min-w-0 text-sm" />
                    <Input id="account-phone" name="phone" label="Teléfono" defaultValue={user.phone}
                        error={fieldErrors.phone} onChange={() => setFieldErrors(previous => ({ ...previous, phone: undefined }))}
                        type="tel" autoComplete="tel" maxLength={50} disabled={saving} className="w-full min-w-0 text-sm" />
                    <div className="text-sm">
                        <p className="text-xs font-medium text-slate-600">Correo de inicio de sesión</p>
                        <p className="mt-1 break-all text-slate-900">{user.email}</p>
                    </div>
                    {error && <p id="account-save-error" ref={errorAlert} tabIndex={-1} role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 focus-visible:outline-2 focus-visible:outline-indigo-600">{error}</p>}
                    <div className="flex flex-wrap gap-2">
                        <button type="submit" className={panelPrimary} disabled={saving}>{saving ? "Guardando…" : "Guardar datos"}</button>
                        <button type="button" className={panelSecondary} disabled={saving} onClick={() => edit(false)}>Cancelar edición</button>
                    </div>
                </form>
            ) : (
                <dl className="mt-3 divide-y divide-slate-100 text-sm">
                    <div className="pb-3">
                        <dt className="text-xs font-medium text-slate-600">Nombre completo</dt>
                        <dd className="mt-1 font-semibold break-words text-slate-900">{user.name} {user.last_name}</dd>
                    </div>
                    <div className="py-3">
                        <dt className="text-xs font-medium text-slate-600">Correo electrónico</dt>
                        <dd className="mt-1 font-semibold break-all text-slate-900">{user.email}</dd>
                    </div>
                    <div className="pt-3">
                        <dt className="text-xs font-medium text-slate-600">Teléfono</dt>
                        <dd className="mt-1 font-semibold break-words text-slate-900">{user.phone || "Sin registrar"}</dd>
                    </div>
                </dl>
            )}
            {notice && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
        </section>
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
                setNotice("Perfil guardado.");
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
        <>
            <section lang="es" aria-labelledby="profile-title" className="mx-auto max-w-5xl rounded-2xl border border-indigo-100 bg-[#f5f4fb] shadow-sm">
                <header className="flex items-center gap-3 rounded-t-2xl border-b border-indigo-100 bg-white px-4 py-4 sm:px-6">
                    <span className="rounded-xl bg-indigo-100 p-2.5 text-indigo-700"><AppIcon name="profile" /></span>
                    <div>
                        <h1 id="profile-title" tabIndex={-1} className="text-lg font-bold text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-600">Mi perfil</h1>
                        <p className="mt-0.5 text-xs text-slate-600">Edita tus datos y personaliza tu foto.</p>
                    </div>
                </header>

                <div className="space-y-4 p-3 sm:p-5">
                    {(loading || error) && <RequestFeedback loading="Cargando tu perfil…"
                        error={error && (error.status === 401 ? "Inicia sesión para ver tu perfil." : `No se pudo cargar tu perfil. ${error.message}`)}
                        onRetry={() => { setError(null); setLoading(true); setRetry(n => n + 1); }} successFocusId="profile-title" />}
                    {error?.status === 401 && <Link href="/login" className={panelSecondary}>Iniciar sesión</Link>}

                    {user && (
                        <>
                            <div className="relative isolate flex min-w-0 flex-wrap items-center gap-4 overflow-hidden rounded-xl bg-indigo-950 px-4 py-5 text-white sm:px-6">
                                <svg aria-hidden="true" viewBox="0 0 240 128" className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden h-full text-indigo-300 opacity-35 sm:block" fill="none" stroke="currentColor" strokeWidth="1.5">
                                    <path d="M84 128V70a52 52 0 0 1 104 0v58m-89 0V70a37 37 0 0 1 74 0v58m-59 0V70a22 22 0 0 1 44 0v58M205 0v25a30 30 0 0 0 30 30h5m-20-55v25a15 15 0 0 0 15 15h5" />
                                    <circle cx="43" cy="47" r="8" /><path d="M33 92h20M43 82v20" strokeLinecap="round" />
                                </svg>
                                <ProfileAvatar key={preview} picture={preview} initials={initials} />
                                <div className="min-w-0">
                                    <p className="text-xs font-bold tracking-widest text-indigo-200 uppercase">Mi cuenta</p>
                                    <h2 className="mt-1 text-2xl font-bold break-words">{name}</h2>
                                    <p className="mt-1 text-sm break-all text-indigo-100">{user.email}</p>
                                </div>
                            </div>

                            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
                                <AccountDetails user={user} onSave={account => { setUser(account); updateAccount(account); }} />

                                <section className="min-w-0 rounded-xl border border-indigo-100 bg-white p-4 sm:p-5">
                                    <h3 className="font-bold text-slate-900">Foto de perfil</h3>
                                    <p id="profile-picture-hint" className="mt-1 text-sm text-slate-600">Pega el enlace de una imagen para previsualizarla en tu tarjeta.</p>

                                    <form ref={pictureForm} onSubmit={handleSave} aria-busy={saving} aria-describedby={saveError ? "picture-save-error" : undefined} className="mt-4 space-y-3">
                                        <Input id="picture" name="picture" type="url" label="Enlace de la imagen" placeholder="https://…"
                                            aria-invalid={invalidPicture || undefined} maxLength={2048} value={picture} onChange={event => editPicture(event.target.value)} disabled={saving}
                                            aria-describedby={saveError ? "profile-picture-hint picture-save-error" : "profile-picture-hint"} className="w-full min-w-0 text-sm" />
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
                                                onClick={() => { editPicture(savedPicture); focusPicture(); }}>Restaurar foto guardada</button>}
                                        </div>
                                        {pictureDirty && <p role="status" className="text-xs text-indigo-900">Vista previa sin guardar. Guarda la foto para aplicar el cambio a tu perfil.</p>}
                                        {notice && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
                                        {saveError && <p id="picture-save-error" ref={pictureError} tabIndex={-1} role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 focus-visible:outline-2 focus-visible:outline-indigo-600">{saveError}</p>}
                                    </form>
                                </section>
                            </div>
                        </>
                    )}
                </div>
            </section>
        </>
    );
}
