"use client";

import { useId, useRef, useState } from "react";
import { BlockedChip } from "@/app/components/dashboard/ClientBlock";
import AppIcon from "@/app/components/ui/AppIcon";
import Input from "@/app/components/ui/Input";
import RowCircle from "@/app/components/ui/RowCircle";
import { apiPost } from "@/app/lib/api/client";
import { personName, validEmail } from "@/app/lib/appointment-client";
import type { ExternalPerson, KnownClient } from "../business-clients";
import { ClientKind } from "../BookingOrigin";
import { failedNotice } from "../PanelSection";
import { panelSecondary } from "../panel-styles";
import { searchPeople, type AppointmentDraft, type ChosenClient, type Problem } from "./new-appointment";

const kinds = [
    { key: "account", icon: "app", title: "Usuario de Virtual Buddy", text: "El cliente ya tiene una cuenta en Virtual Buddy" },
    { key: "external", icon: "profile", title: "Cliente externo", text: "Registra una cita para alguien que no utiliza Virtual Buddy" }
] as const;
const option = "flex min-h-14 w-full min-w-0 items-center gap-3 px-3 py-2 text-left hover:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:opacity-60";
const shown = 5;

function Person({ name, line, external }: { name: string; line?: string | null; external: boolean }) {
    return <><RowCircle small icon="profile" name={name} /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold break-words text-ink">{name}</span>
        {line && <span className="block text-sm text-muted [overflow-wrap:anywhere]">{line}</span>}<ClientKind external={external} /></span></>;
}

/** Para quién es la cita. Las cuentas que el negocio no conoce solo se encuentran con el correo completo. */
export default function ClientStep({ businessId, draft, people, problem, onChange }: {
    businessId: number; draft: AppointmentDraft; people: { clients: KnownClient[]; external: ExternalPerson[] } | null; problem: Problem | null; onChange: (change: Partial<AppointmentDraft>) => void;
}) {
    const id = useId();
    const [query, setQuery] = useState("");
    const [looking, setLooking] = useState(false);
    const [lookup, setLookup] = useState<{ email: string; client?: { name: string; email: string; blocked: boolean } | null; error?: string } | null>(null);
    const request = useRef(0);
    const external = draft.type === "external";
    const errorOf = (field: Problem["field"]) => problem?.field === field ? problem.message : undefined;
    const choose = (client: ChosenClient) => {
        onChange({ client });
        requestAnimationFrame(() => document.getElementById(`${id}-change`)?.focus());
    };

    const typed = query.trim();
    const matches = typed && people ? searchPeople(people.clients, client => personName({ user: client }), typed) : [];
    const email = typed.toLowerCase();
    const known = people?.clients.some(client => client.email.toLowerCase() === email);
    const found = lookup?.email === email ? lookup : null;
    // Un nombre ya registrado se ofrece antes de crear otro igual.
    const existing = external && draft.name.trim().length > 1 && people ? searchPeople(people.external, person => person.name, draft.name).slice(0, 3) : [];

    async function findAccount() {
        const current = ++request.current;
        setLooking(true);
        const result = await apiPost<{ client: { name: string; email: string; blocked: boolean } | null }>(`/api/v1/business/${businessId}/client-lookup`, { email });
        if (current !== request.current) return;
        setLooking(false);
        setLookup(result.ok ? { email, client: result.data.client } : { email, error: result.message });
    }

    return <section aria-labelledby={`${id}-title`} className="space-y-3">
        <h3 id={`${id}-title`} className="text-base font-semibold text-ink">¿Para quién es la cita?</h3>
        {draft.client ? <div className="flex min-w-0 items-center gap-3 rounded-control border border-line bg-white p-3">
            <Person name={draft.client.name} line={draft.client.type === "account" ? draft.client.email : draft.client.phone || draft.client.email} external={draft.client.type === "external"} />
            <button id={`${id}-change`} type="button" className={panelSecondary} aria-label={`Cambiar cliente: ${draft.client.name}`} onClick={() => {
                onChange({ client: null });
                requestAnimationFrame(() => document.getElementById(`${id}-${external ? "name" : "search"}`)?.focus());
            }}>Cambiar</button>
        </div> : <>
            <div role="radiogroup" aria-labelledby={`${id}-title`} className="grid grid-cols-2 gap-2">{kinds.map(kind => <label key={kind.key} className="relative flex cursor-pointer">
                <input type="radio" name={`${id}-kind`} checked={draft.type === kind.key} onChange={() => onChange({ type: kind.key })} className="peer sr-only" />
                <span className="flex min-w-0 flex-1 flex-col rounded-control border border-line bg-white p-3 transition-colors duration-150 hover:border-neutral-300 peer-checked:border-brand peer-checked:bg-brand-soft peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
                    <AppIcon name={kind.icon} className="mb-2 size-5 text-brand-strong" /><span className="text-sm leading-snug font-semibold text-ink">{kind.title}</span><span className="mt-1 text-xs text-neutral-700">{kind.text}</span></span>
            </label>)}</div>

            {!external ? <div className="space-y-2">
                <div><Input id={`${id}-search`} type="search" aria-label="Buscar cliente por nombre o correo" placeholder="Buscar cliente por nombre o correo" autoComplete="off" value={query} maxLength={254}
                    error={errorOf("client")} data-problem={errorOf("client") && ""} onChange={event => { request.current++; setLooking(false); setQuery(event.target.value); }}
                    onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); if (validEmail(email) && !known && !looking) void findAccount(); } }} className="text-sm" /></div>
                {!typed && <p className="text-xs text-muted">Busca entre tus clientes. Si todavía no ha reservado contigo, escribe su correo completo.</p>}
                {typed && !people && <p role="status" className="text-sm text-muted">Cargando tus clientes…</p>}
                {matches.length > 0 && <ul aria-label="Clientes encontrados" className="divide-y divide-line overflow-hidden rounded-control border border-line">{matches.slice(0, shown).map(client => {
                    const name = personName({ user: client });
                    return <li key={client.id}><button type="button" className={option} disabled={!!client.block} onClick={() => choose({ type: "account", id: client.id, name, email: client.email })}>
                        <Person name={name} line={client.email} external={false} />{client.block && <BlockedChip />}</button></li>;
                })}</ul>}
                {matches.length > shown && <p className="text-xs text-muted">Hay {matches.length - shown} más. Escribe un poco más del nombre.</p>}
                {typed && people && !matches.length && !validEmail(email) && <p role="status" className="text-sm text-neutral-700">No está entre tus clientes. Escribe su correo completo para buscar su cuenta.</p>}
                {validEmail(email) && !known && people && (!found ? <button type="button" className={`${panelSecondary} w-full`} disabled={looking} onClick={() => void findAccount()}>{looking ? "Buscando…" : "Buscar cuenta con ese correo"}</button>
                    : found.error ? <p role="alert" className={failedNotice}>{found.error}</p>
                    : found.client ? <button type="button" className={`${option} rounded-control border border-line`} disabled={found.client.blocked} onClick={() => choose({ type: "account", name: found.client!.name, email: found.client!.email })}>
                        <Person name={found.client.name} line={found.client.email} external={false} />{found.client.blocked && <BlockedChip />}</button>
                    : <div role="status" className="space-y-2 text-sm text-neutral-700"><p>No encontramos una cuenta con ese correo.</p>
                        <button type="button" className={panelSecondary} onClick={() => onChange({ type: "external", email })}>Registrar como cliente externo</button></div>)}
            </div> : <div className="space-y-3">
                <Input id={`${id}-name`} label="Nombre" autoComplete="off" value={draft.name} maxLength={100} required error={errorOf("client")} data-problem={errorOf("client") && ""} onChange={event => onChange({ name: event.target.value })} className="text-sm" />
                {existing.length > 0 && <div className="space-y-1.5"><p id={`${id}-existing`} className="text-xs text-muted">¿Es alguna de estas personas?</p>
                    <ul aria-labelledby={`${id}-existing`} className="divide-y divide-line overflow-hidden rounded-control border border-line">{existing.map(person => <li key={person.id}><button type="button" className={option} onClick={() => choose({ type: "external", ...person })}>
                        <Person name={person.name} line={person.phone || person.email} external /></button></li>)}</ul></div>}
                <div className="grid grid-cols-1 gap-3 min-[24rem]:grid-cols-2">
                    <Input label="Teléfono (opcional)" type="tel" autoComplete="off" value={draft.phone} maxLength={50} error={errorOf("phone")} data-problem={errorOf("phone") && ""} onChange={event => onChange({ phone: event.target.value })} className="text-sm" />
                    <Input label="Correo (opcional)" type="email" autoComplete="off" value={draft.email} maxLength={254} error={errorOf("email")} data-problem={errorOf("email") && ""} onChange={event => onChange({ email: event.target.value })} className="text-sm" />
                </div>
            </div>}
        </>}
        {external && <p className="text-xs text-muted">Esta cita se registrará en la agenda de tu negocio. El cliente no necesita una cuenta en Virtual Buddy.</p>}
    </section>;
}
