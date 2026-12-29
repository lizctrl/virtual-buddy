"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import AppIcon from "@/app/components/ui/AppIcon";
import Input from "@/app/components/ui/Input";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import RowCircle from "@/app/components/ui/RowCircle";
import { apiGet, apiPost } from "@/app/lib/api/client";
import { BlockedChip } from "./ClientBlock";
import ConfirmDialog from "./ConfirmDialog";
import { panelFilter, panelSecondary } from "./panel-styles";

interface Client {
    id: number;
    name: string;
    last_name: string;
    email: string;
    block: { reason: string | null } | null;
}
type Moderation = { moderation: { reason: string | null } };

const fullName = (client: Client) => `${client.name} ${client.last_name}`.trim();
const plain = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es-CR");

export default function BusinessModeration({ businessId, businessName }: { businessId: number; businessName: string }) {
    return <ModerationPanel key={businessId} businessId={businessId} businessName={businessName} />;
}

function ModerationPanel({ businessId, businessName }: { businessId: number; businessName: string }) {
    const [clients, setClients] = useState<Client[] | null>(null);
    const [search, setSearch] = useState("");
    const [onlyBlocked, setOnlyBlocked] = useState(false);
    const [blocking, setBlocking] = useState<Client | null>(null);
    const [saving, setSaving] = useState<number | null>(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [retry, setRetry] = useState(0);
    const [loadError, setLoadError] = useState<{ message: string; status: number } | null>(null);
    // Un objeto nuevo por cambio; el efecto enfoca cuando la lista ya está actualizada.
    const [focusClient, setFocusClient] = useState<{ id: number } | null>(null);
    const submitting = useRef(false);
    const panel = useRef<HTMLElement>(null);
    const title = useRef<HTMLHeadingElement>(null);
    const errorRef = useRef<HTMLParagraphElement>(null);
    const reason = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        let active = true;
        apiGet<{ clients: Client[] }>(`/api/v1/business/${businessId}/clients`).then(result => {
            if (!active) return;
            if (result.ok) setClients(result.data.clients);
            else setLoadError({ message: result.message, status: result.status });
        });
        return () => { active = false; };
    }, [businessId, retry]);

    useEffect(() => {
        // La tarjeta desaparece si se desbloquea dentro del filtro «Bloqueados».
        if (focusClient) (panel.current?.querySelector<HTMLButtonElement>(`[data-moderation-client="${focusClient.id}"] button`) ?? title.current)?.focus();
    }, [focusClient]);

    function changed(client: Client, block: Client["block"]) {
        setClients(previous => previous?.map(item => item.id === client.id ? { ...item, block } : item) ?? null);
        setBlocking(null);
        setNotice(block ? `${fullName(client)} ya no podrá reservar en tu negocio. Sus citas actuales siguen en pie.` : `${fullName(client)} puede volver a reservar.`);
        setFocusClient({ id: client.id });
    }

    async function requestBlock(client: Client) {
        const text = reason.current?.value.trim();
        if (!text) return { ok: false as const, data: null, code: null, status: 400, message: "Escribe un motivo para bloquear al cliente." };
        return apiPost<Moderation>("/api/v1/moderation", { businessId, userId: client.id, status: "banned", reason: text });
    }

    async function unblock(client: Client) {
        if (submitting.current) return;
        submitting.current = true;
        setSaving(client.id);
        setError("");
        setNotice("");
        const result = await apiPost<Moderation>("/api/v1/moderation", { businessId, userId: client.id, status: "active" });
        submitting.current = false;
        setSaving(null);
        if (result.ok) return changed(client, null);
        setError(result.message);
        requestAnimationFrame(() => errorRef.current?.focus());
    }

    const query = plain(search.trim());
    const blockedCount = clients?.filter(client => client.block).length ?? 0;
    const visible = clients?.filter(client => (!onlyBlocked || client.block) && plain(`${fullName(client)} ${client.email}`).includes(query)) ?? [];

    return (
        <section ref={panel} aria-labelledby="moderation-title" aria-busy={saving !== null || (!clients && !loadError)} className="relative min-w-0 space-y-4">
            <h2 id="moderation-title" ref={title} tabIndex={-1} className="sr-only">Clientes de {businessName}</h2>
            {!clients && <RequestFeedback key={retry} loading="Cargando clientes…" error={loadError?.message} successFocusId="moderation-title"
                onRetry={loadError && [401, 403, 404].includes(loadError.status) ? undefined : () => { setLoadError(null); setRetry(n => n + 1); }} />}
            {loadError?.status === 401 && <Link href="/login?intent=business" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-800 underline">Iniciar sesión para gestionar el negocio</Link>}
            {!!clients?.length && <div className="flex flex-wrap items-center justify-between gap-3">
                <ul aria-label="Filtrar clientes" className="flex flex-wrap gap-2">
                    {[{ blocked: false, name: "Todos", count: clients.length }, { blocked: true, name: "Bloqueados", count: blockedCount }].map(item => {
                        const active = onlyBlocked === item.blocked;
                        return <li key={item.name}><button type="button" aria-pressed={active} onClick={() => { setNotice(""); setOnlyBlocked(item.blocked); }}
                            className={`${panelFilter} ${active ? "bg-brand text-white" : "border border-line bg-white text-neutral-800 hover:bg-brand-50"}`}>
                            {item.name}<span className={`shrink-0 rounded-full px-2 text-xs leading-5 tabular-nums ${active ? "bg-white text-brand-800" : "bg-neutral-100 text-neutral-700"}`}>{item.count}</span>
                        </button></li>;
                    })}
                </ul>
                <div className="w-full sm:w-72"><Input id="moderation-search" type="search" aria-label="Buscar cliente" placeholder="Buscar por nombre o correo"
                    value={search} onChange={event => { setNotice(""); setSearch(event.target.value); }} className="w-full bg-white text-sm" /></div>
            </div>}
            {error && <p ref={errorRef} role="alert" tabIndex={-1} className="rounded-2xl bg-danger-50 px-4 py-2.5 text-sm break-words text-danger-800 focus-visible:outline-2 focus-visible:outline-danger-700">{error}</p>}
            {notice && <p role="status" className="flex items-center gap-2 rounded-2xl bg-success-100 px-4 py-2.5 text-sm font-semibold text-success-900"><AppIcon name="success" className="size-4 shrink-0 stroke-[2.5]" />{notice}</p>}

            {clients && <section aria-labelledby="moderation-list-title" className="min-w-0 rounded-card border border-line/70 bg-brand-50 p-3 sm:p-5">
                <div className="mb-3 flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-white text-brand"><AppIcon name={onlyBlocked ? "block" : "clients"} className="size-5" /></span>
                    <div className="min-w-0"><h3 id="moderation-list-title" className="text-lg leading-tight font-bold text-ink">{onlyBlocked ? "Clientes bloqueados" : "Tus clientes"}</h3>
                        <p role="status" className="text-sm text-neutral-600">{visible.length} {visible.length === 1 ? "persona" : "personas"}</p></div>
                </div>
                {!visible.length && <p className="rounded-2xl border border-dashed border-line bg-white px-4 py-6 text-center text-sm text-neutral-600">
                    {query ? "No encontramos clientes con esa búsqueda." : onlyBlocked ? "No tienes clientes bloqueados." : "Los clientes aparecerán cuando tengan una reserva en este negocio."}
                </p>}
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {visible.map(client => (
                        <li key={client.id} data-moderation-client={client.id} className="flex min-w-0 flex-col rounded-2xl border border-line bg-white p-4">
                            <div className="mb-3 flex items-center gap-3">
                                <RowCircle small icon="profile" name={fullName(client)} />
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold break-words text-ink">{fullName(client)}</p>
                                    <p className="text-sm text-neutral-600 [overflow-wrap:anywhere]">{client.email}</p>
                                </div>
                            </div>
                            {client.block?.reason && <p className="mb-3 rounded-xl bg-blocked-100 px-3 py-2 text-sm break-words whitespace-pre-wrap text-blocked-900"><span className="font-semibold">Motivo:</span> {client.block.reason}</p>}
                            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                                {client.block ? <BlockedChip /> : <span className="text-sm text-neutral-600">Puede reservar</span>}
                                {client.block ? <button type="button" className={`${panelSecondary} lg:min-h-9`} aria-label={`Desbloquear cliente: ${fullName(client)}`} disabled={saving !== null}
                                    onClick={() => void unblock(client)}>{saving === client.id ? "Guardando…" : "Desbloquear"}</button>
                                    : <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line bg-white px-3 text-sm font-semibold text-blocked-900 hover:border-blocked-200 hover:bg-blocked-100 focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-50 lg:min-h-9" aria-label={`Bloquear cliente: ${fullName(client)}`} disabled={saving !== null}
                                        onClick={() => { setError(""); setNotice(""); setBlocking(client); }}><AppIcon name="block" className="size-4" />Bloquear</button>}
                            </div>
                        </li>
                    ))}
                </ul>
            </section>}

            {blocking && <ConfirmDialog look="warning" title="¿Bloquear a este cliente?" icon="block" action="Bloquear" busyAction="Bloqueando…" danger
                request={() => requestBlock(blocking)} onClose={() => setBlocking(null)}
                onDone={() => changed(blocking, { reason: reason.current?.value.trim() ?? null })}
                field={<div className="mt-4 text-left">
                    <label htmlFor="block-reason" className="block text-sm font-semibold">Motivo del bloqueo</label>
                    <textarea ref={reason} id="block-reason" rows={2} maxLength={500} required aria-describedby="block-reason-help" placeholder="Ej. Inasistencias repetidas"
                        className="mt-1 w-full rounded-control border border-field bg-white p-3 text-sm focus-visible:outline-2 focus-visible:outline-brand-600" />
                    <p id="block-reason-help" className="text-xs text-neutral-600">Solo tú ves este motivo.</p>
                </div>}>
                <p className="rounded-lg bg-neutral-50 p-3 font-semibold break-words">{fullName(blocking)}</p>
                <p className="text-neutral-600">No podrá hacer reservas nuevas. Las citas que ya tiene se conservan.</p>
            </ConfirmDialog>}
        </section>
    );
}
