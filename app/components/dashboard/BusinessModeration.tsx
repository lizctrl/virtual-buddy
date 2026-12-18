"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import Input from "@/app/components/ui/Input";
import { apiGet, apiPost } from "@/app/lib/api/client";
import { panelPrimary, panelSecondary } from "./panel-styles";
import RequestFeedback from "@/app/components/ui/RequestFeedback";

interface Client {
    id: number;
    name: string;
    last_name: string;
    email: string;
    block: { reason: string | null } | null;
}

export default function BusinessModeration({ businessId, businessName }: { businessId: number; businessName: string }) {
    return <ModerationPanel key={businessId} businessId={businessId} businessName={businessName} />;
}

function ModerationPanel({ businessId, businessName }: { businessId: number; businessName: string }) {
    const [clients, setClients] = useState<Client[] | null>(null);
    const [search, setSearch] = useState("");
    const [selected, setSelected] = useState<number | null>(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [invalidReason, setInvalidReason] = useState(false);
    const [notice, setNotice] = useState("");
    const [retry, setRetry] = useState(0);
    const [loadError, setLoadError] = useState<{ message: string; status: number } | null>(null);
    const submitting = useRef(false);
    const panel = useRef<HTMLElement>(null);
    const errorRef = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement | null>(null);

    function reportError(message: string) {
        setError(message);
        requestAnimationFrame(() => errorRef.current?.focus());
    }

    function closeBlock() {
        setSelected(null);
        setError("");
        setInvalidReason(false);
        requestAnimationFrame(() => trigger.current?.focus());
    }

    useEffect(() => {
        let active = true;
        apiGet<{ clients: Client[] }>(`/api/v1/business/${businessId}/clients`).then(result => {
            if (!active) return;
            if (result.ok) setClients(result.data.clients);
            else setLoadError({ message: result.message, status: result.status });
        });
        return () => { active = false; };
    }, [businessId, retry]);

    async function setStatus(userId: number, status: "banned" | "active", reason?: string) {
        if (submitting.current) return;
        submitting.current = true;
        setSaving(true);
        setError("");
        setInvalidReason(false);
        setNotice("");
        try {
            const result = await apiPost<{ moderation: { reason: string | null } }>("/api/v1/moderation", { businessId, userId, status, reason });
            if (!result.ok) {
                reportError(result.message);
                return;
            }

            const block = status === "banned" ? { reason: result.data.moderation.reason } : null;
            setClients(previous => previous?.map(client => client.id === userId ? { ...client, block } : client) ?? null);
            setSelected(null);
            setNotice(status === "banned" ? "Cliente bloqueado para nuevas reservas." : "Cliente desbloqueado.");
            requestAnimationFrame(() => panel.current?.querySelector<HTMLButtonElement>(`[data-moderation-client="${userId}"] button`)?.focus());
        } finally {
            submitting.current = false;
            setSaving(false);
        }
    }

    function block(event: FormEvent<HTMLFormElement>, id: number) {
        event.preventDefault();
        const reason = String(new FormData(event.currentTarget).get("reason") ?? "").trim();
        if (!reason) {
            setInvalidReason(true);
            reportError("Escribe un motivo para bloquear al cliente.");
            return;
        }
        void setStatus(id, "banned", reason);
    }

    const query = search.trim().toLocaleLowerCase("es-CR");
    const visible = clients?.filter(client => `${client.name} ${client.last_name} ${client.email}`.toLocaleLowerCase("es-CR").includes(query)) ?? [];

    return (
        <section ref={panel} aria-labelledby="moderation-title" aria-busy={saving || (!clients && !loadError)} className="min-w-0 rounded-2xl border border-brand-100 bg-[#F5F9F8] shadow-sm">
            <header className="rounded-t-2xl border-b border-brand-100 bg-white px-4 py-4 sm:px-6">
                <h2 id="moderation-title" tabIndex={-1} className="font-bold break-words text-neutral-900 focus-visible:outline-2 focus-visible:outline-brand-600">Moderación · {businessName}</h2>
                <p className="mt-1 text-sm text-neutral-600">Bloquea futuras reservas de clientes de este negocio. Las citas existentes siguen en la agenda.</p>
            </header>
            <div className="space-y-3 p-4 sm:p-5">
                {!!clients?.length && (
                    <div className="max-w-sm">
                        <Input id="moderation-search" type="search" label="Buscar cliente" placeholder="Nombre o correo"
                            value={search} disabled={saving} onChange={event => { setSearch(event.target.value); setSelected(null); }}
                            className="w-full bg-white text-sm" />
                    </div>
                )}
                {error && (
                    <div id="moderation-action-error" ref={errorRef} role="alert" tabIndex={-1} className="flex flex-wrap items-center gap-2 rounded-lg bg-danger-50 p-3 text-sm break-words text-danger-800 focus-visible:outline-2 focus-visible:outline-brand-600">
                        <p>{error}</p>
                    </div>
                )}
                {notice && <p role="status" className="rounded-lg bg-success-50 p-3 text-sm text-success-800">{notice}</p>}
                {!clients && <RequestFeedback key={retry} loading="Cargando clientes…" error={loadError?.message} successFocusId="moderation-title"
                    onRetry={loadError && [401, 403, 404].includes(loadError.status) ? undefined : () => { setLoadError(null); setRetry(n => n + 1); }} />}
                {loadError?.status === 401 && <Link href="/login?intent=business" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-800 underline">Iniciar sesión para gestionar el negocio</Link>}
                {clients && visible.length === 0 && (
                    <p className="rounded-xl bg-white p-4 text-sm text-neutral-600">
                        {query ? "No encontramos clientes con esa búsqueda." : "Los clientes aparecerán cuando tengan una reserva en este negocio."}
                    </p>
                )}
                <ul className="space-y-2">
                    {visible.map(client => (
                        <li key={client.id} data-moderation-client={client.id} className="min-w-0 rounded-xl border border-brand-100 bg-white p-3 sm:p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="font-semibold break-words text-neutral-900">{client.name} {client.last_name}</p>
                                        {client.block && <span className="rounded-full bg-danger-100 px-2 py-0.5 text-xs font-semibold text-danger-900">Bloqueado</span>}
                                    </div>
                                    <p className="text-sm break-all text-neutral-600">{client.email}</p>
                                    {client.block && <p className="mt-2 text-sm break-words whitespace-pre-wrap text-neutral-700">Motivo interno · {client.block.reason || "Sin motivo registrado"}</p>}
                                </div>
                                {client.block ? (
                                    <button type="button" className={panelSecondary} disabled={saving}
                                        onClick={() => setStatus(client.id, "active")}>Desbloquear</button>
                                ) : (
                                    <button type="button" className={panelSecondary} aria-expanded={selected === client.id} disabled={saving}
                                        onClick={event => { if (selected === client.id) closeBlock(); else { trigger.current = event.currentTarget; setError(""); setInvalidReason(false); setNotice(""); setSelected(client.id); } }}>
                                        Bloquear cliente
                                    </button>
                                )}
                            </div>
                            {selected === client.id && !client.block && (
                                <form onSubmit={event => block(event, client.id)} aria-busy={saving} aria-describedby={error ? "moderation-action-error" : undefined} className="mt-3 space-y-2 rounded-lg border border-danger-100 bg-danger-50/60 p-3">
                                    <label htmlFor={`block-reason-${client.id}`} className="block text-sm font-semibold text-neutral-900">Motivo del bloqueo</label>
                                    <textarea id={`block-reason-${client.id}`} name="reason" rows={2} maxLength={500} required autoFocus disabled={saving}
                                        aria-invalid={invalidReason || undefined} aria-describedby={`block-reason-help-${client.id}${invalidReason ? " moderation-action-error" : ""}`}
                                        onChange={() => { if (invalidReason) { setInvalidReason(false); setError(""); } }}
                                        placeholder="Ej. Inasistencias repetidas" className="w-full rounded-md border border-neutral-300 bg-white p-2 text-sm" />
                                    <p id={`block-reason-help-${client.id}`} className="text-xs text-neutral-600">El motivo solo se muestra en el panel del negocio.</p>
                                    <div className="flex flex-wrap gap-2">
                                        <button type="submit" className={panelPrimary} disabled={saving}>{saving ? "Guardando…" : "Confirmar bloqueo"}</button>
                                        <button type="button" className={panelSecondary} disabled={saving} onClick={closeBlock}>Cancelar</button>
                                    </div>
                                </form>
                            )}
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
