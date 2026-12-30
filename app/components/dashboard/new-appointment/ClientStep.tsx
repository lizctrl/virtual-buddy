"use client";

import { Check, Search } from "lucide-react";
import { useId, useRef, useState } from "react";
import { BlockedChip } from "@/app/components/dashboard/ClientBlock";
import AppIcon from "@/app/components/ui/AppIcon";
import Input from "@/app/components/ui/Input";
import RowCircle from "@/app/components/ui/RowCircle";
import { apiPost } from "@/app/lib/api/client";
import { personName, validEmail } from "@/app/lib/appointment-client";
import type { BusinessPeople } from "../business-clients";
import { ClientKind } from "../BookingOrigin";
import { failedNotice } from "../PanelSection";
import { panelSecondary } from "../panel-styles";
import { FieldLabel } from "./fields";
import { t } from "@/app/lib/i18n";
import { contactErrors, recentAccounts, searchPeople, type AppointmentDraft, type ChosenClient } from "./new-appointment";

const kinds = [
    { key: "account", icon: "profile", get title() { return t("Usuario de Virtual Buddy"); }, get text() { return t("El cliente ya tiene una cuenta en Virtual Buddy."); } },
    { key: "external", icon: "addPerson", get title() { return t("Cliente externo"); }, get text() { return t("Registra una cita para alguien que no utiliza Virtual Buddy."); } }
] as const;
const option = "flex min-h-14 w-full min-w-0 items-center gap-3 px-3 py-2 text-left hover:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:opacity-60";
const list = "divide-y divide-line overflow-hidden rounded-control border border-line bg-surface";
const Registered = () => <span className="shrink-0 rounded-full bg-success-100 px-2.5 py-1 text-xs font-medium text-success-800">{t("Registrado")}</span>;
const shown = 5;

function Person({ name, line }: { name: string; line?: string | null }) {
    return <><RowCircle small icon="profile" name={name} /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold break-words text-ink">{name}</span>
        {line && <span className="block text-label text-muted [overflow-wrap:anywhere]">{line}</span>}</span></>;
}

/** Para quién es la cita. Las cuentas que el negocio no conoce solo se encuentran con el correo completo. */
export default function ClientStep({ businessId, draft, people, recent, onChange }: {
    businessId: number; draft: AppointmentDraft; people: BusinessPeople | null; /** Cuentas de las últimas citas, sin orden de nombre. */ recent: (number | null)[]; onChange: (change: Partial<AppointmentDraft>) => void;
}) {
    const id = useId();
    const [query, setQuery] = useState("");
    const [looking, setLooking] = useState(false);
    const [lookup, setLookup] = useState<{ email: string; client?: { name: string; email: string; blocked: boolean } | null; error?: string } | null>(null);
    const request = useRef(0);
    const external = draft.type === "external";
    const [left, setLeft] = useState({ phone: false, email: false });
    const errors = contactErrors(draft);
    const choose = (client: ChosenClient) => {
        onChange({ client });
        requestAnimationFrame(() => document.getElementById(`${id}-change`)?.focus());
    };

    const typed = query.trim();
    const matches = !people ? [] : typed ? searchPeople(people.clients, client => personName({ user: client }), typed) : recentAccounts(people.clients, recent);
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

    return <section aria-labelledby={`${id}-title`} className="space-y-4">
        <h3 id={`${id}-title`} className="text-base font-semibold text-ink">{t("¿Para quién es la cita?")}</h3>
        {draft.client ? <div className="flex min-w-0 items-center gap-3 rounded-control border border-line bg-surface p-3">
            <span className="flex min-w-0 flex-1 items-center gap-3"><RowCircle small icon="profile" name={draft.client.name} /><span className="min-w-0"><span className="block text-sm font-semibold break-words text-ink">{draft.client.name}</span>
                {(draft.client.type === "account" ? draft.client.email : draft.client.phone || draft.client.email) && <span className="block text-label text-muted [overflow-wrap:anywhere]">{draft.client.type === "account" ? draft.client.email : draft.client.phone || draft.client.email}</span>}
                <ClientKind external={external} /></span></span>
            <button id={`${id}-change`} type="button" className={panelSecondary} aria-label={t("Cambiar cliente: {name}", { name: draft.client.name })} onClick={() => {
                onChange({ client: null });
                requestAnimationFrame(() => document.getElementById(`${id}-${external ? "name" : "search"}`)?.focus());
            }}>{t("Cambiar")}</button>
        </div> : <>
            <div role="radiogroup" aria-labelledby={`${id}-title`} className="grid grid-cols-2 gap-3 sm:gap-4">{kinds.map(kind => <label key={kind.key} className="relative flex cursor-pointer">
                <input type="radio" name={`${id}-kind`} checked={draft.type === kind.key} onChange={() => onChange({ type: kind.key })} className="peer sr-only" />
                <span className="flex min-w-0 flex-1 flex-col rounded-xl border border-line bg-surface p-3 transition-colors duration-150 hover:border-neutral-300 peer-checked:border-brand peer-checked:bg-brand-50 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand sm:p-4">
                    <AppIcon name={kind.icon} className="mb-1.5 size-5 text-ink" /><span className="text-sm leading-snug font-semibold text-ink">{kind.title}</span><span className="mt-0.5 text-label text-muted">{kind.text}</span></span>
                <span aria-hidden="true" className="absolute top-3 right-3 grid size-5 place-items-center rounded-full border border-field text-transparent peer-checked:border-brand peer-checked:bg-brand peer-checked:text-on-brand sm:top-4 sm:right-4"><Check className="size-3" strokeWidth={3} /></span>
            </label>)}</div>

            {!external ? <div className="space-y-2">
                <div><FieldLabel htmlFor={`${id}-search`} required>{t("Buscar cliente")}</FieldLabel>
                    <div className="relative"><Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 z-10 size-[1.125rem] -translate-y-1/2 text-muted" strokeWidth={1.75} />
                        <Input id={`${id}-search`} type="search" placeholder={t("Buscar por nombre o correo...")} autoComplete="off" value={query} maxLength={254} aria-describedby={`${id}-search-help`}
                            onChange={event => { request.current++; setLooking(false); setQuery(event.target.value); }}
                            onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); if (validEmail(email) && !known && !looking) void findAccount(); } }} className="pl-10 text-sm" /></div></div>
                {typed && !people && <p role="status" className="text-sm text-muted">{t("Cargando tus clientes…")}</p>}
                {matches.length > 0 && <ul aria-label={typed ? t("Clientes encontrados") : t("Clientes recientes")} className={list}>{matches.slice(0, shown).map(client => {
                    const name = personName({ user: client });
                    return <li key={client.id}><button type="button" className={option} disabled={!!client.block} onClick={() => choose({ type: "account", id: client.id, name, email: client.email })}>
                        <Person name={name} line={client.email} />{client.block ? <BlockedChip /> : <Registered />}</button></li>;
                })}</ul>}
                <p id={`${id}-search-help`} className={typed ? "sr-only" : "text-label text-muted"}>{t("¿Todavía no ha reservado contigo? Escribe su correo completo.")}</p>
                {matches.length > shown && <p className="text-label text-muted">{t("Hay {count} más. Escribe un poco más del nombre.", { count: matches.length - shown })}</p>}
                {typed && people && !matches.length && !validEmail(email) && <p role="status" className="text-sm text-neutral-700">{t("No está entre tus clientes. Escribe su correo completo para buscar su cuenta.")}</p>}
                {validEmail(email) && !known && people && (!found ? <button type="button" className={`${panelSecondary} w-full`} disabled={looking} onClick={() => void findAccount()}>{looking ? t("Buscando…") : t("Buscar cuenta con ese correo")}</button>
                    : found.error ? <p role="alert" className={failedNotice}>{found.error}</p>
                    : found.client ? <button type="button" className={`${option} rounded-control border border-line`} disabled={found.client.blocked} onClick={() => choose({ type: "account", name: found.client!.name, email: found.client!.email })}>
                        <Person name={found.client.name} line={found.client.email} />{found.client.blocked ? <BlockedChip /> : <Registered />}</button>
                    : <div role="status" className="space-y-2 text-sm text-neutral-700"><p>{t("No encontramos una cuenta con ese correo.")}</p>
                        <button type="button" className={panelSecondary} onClick={() => onChange({ type: "external", email })}>{t("Registrar como cliente externo")}</button></div>)}
            </div> : <div className="space-y-3">
                <div><FieldLabel htmlFor={`${id}-name`} required>{t("Nombre del cliente")}</FieldLabel>
                    <Input id={`${id}-name`} autoComplete="off" value={draft.name} maxLength={100} required onChange={event => onChange({ name: event.target.value })} className="text-sm" /></div>
                {existing.length > 0 && <div className="space-y-1.5"><p id={`${id}-existing`} className="text-label text-muted">{t("¿Es alguna de estas personas?")}</p>
                    <ul aria-labelledby={`${id}-existing`} className={list}>{existing.map(person => <li key={person.id}><button type="button" className={option} onClick={() => choose({ type: "external", ...person })}>
                        <Person name={person.name} line={person.phone || person.email} /></button></li>)}</ul></div>}
                <div className="grid grid-cols-1 gap-3 min-[24rem]:grid-cols-2 sm:gap-4">
                    <Input label={t("Teléfono (opcional)")} type="tel" autoComplete="off" value={draft.phone} maxLength={50} error={left.phone && errors.phone || undefined} onBlur={() => setLeft(value => ({ ...value, phone: true }))} onChange={event => onChange({ phone: event.target.value })} className="text-sm" />
                    <Input label={t("Correo (opcional)")} type="email" autoComplete="off" value={draft.email} maxLength={254} error={left.email && errors.email || undefined} onBlur={() => setLeft(value => ({ ...value, email: true }))} onChange={event => onChange({ email: event.target.value })} className="text-sm" />
                </div>
            </div>}
        </>}
        {external && <p className="text-label text-muted">{t("Esta cita se registrará en la agenda de tu negocio. El cliente no necesita una cuenta en Virtual Buddy.")}</p>}
    </section>;
}
