"use client";

import { cardIcon, cardTones } from "./PanelSection";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PageToolbar } from "@/app/components/layout/PageLayout";
import AppIcon from "@/app/components/ui/AppIcon";
import Input from "@/app/components/ui/Input";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import RowCircle from "@/app/components/ui/RowCircle";
import { plainName } from "@/app/lib/appointment-client";
import { ClientKind } from "./BookingOrigin";
import { loadPeople, type ExternalPerson, type KnownClient } from "./business-clients";
import { BlockedChip, quietButton } from "./ClientBlock";
import { moderateClient } from "./client-moderation";
import ClientHistory from "./ClientHistory";
import type { ChosenClient } from "./new-appointment/new-appointment";
import { t } from "@/app/lib/i18n";
import { panelCount, panelFilter } from "./panel-styles";

type Client = KnownClient;

const fullName = (client: Client) => `${client.name} ${client.last_name}`.trim();
type Show = "all" | "account" | "external" | "blocked";
const titles: Record<Show, string> = { get all() { return t("Tus clientes"); }, get account() { return t("Usuarios de Virtual Buddy"); }, get external() { return t("Clientes externos"); }, get blocked() { return t("Clientes bloqueados"); } };
const emptyText: Record<Show, string> = { get all() { return t("Los clientes aparecerán cuando tengan una cita en este negocio."); }, get account() { return t("Todavía no tienes clientes con cuenta."); }, get external() { return t("Todavía no tienes clientes externos."); }, get blocked() { return t("No tienes clientes bloqueados."); } };
/** Las dos clases de cliente en una sola lista, por nombre. */
type Row = { key: string; name: string; contact: string; client?: Client; chosen: ChosenClient };
const rowsOf = (clients: Client[], external: ExternalPerson[]): Row[] => [
    ...clients.map(client => ({ key: `account-${client.id}`, name: fullName(client), contact: client.email, client, chosen: { type: "account" as const, id: client.id, name: fullName(client), email: client.email } })),
    ...external.map(person => ({ key: `external-${person.id}`, name: person.name, contact: [person.phone, person.email].filter(Boolean).join(" · "), chosen: { type: "external" as const, ...person } }))
].sort((a, b) => a.name.localeCompare(b.name, "es"));

interface Props {
    businessId: number; businessName: string; ownerId: number; /** Cambia cuando se agendó una cita. */ refresh?: number;
    onNew: (client: ChosenClient) => void; onOpen: (day: string, id: number) => void;
}
export default function BusinessModeration(props: Props) {
    return <ModerationPanel key={props.businessId} {...props} />;
}

function ModerationPanel({ businessId, businessName, ownerId, refresh = 0, onNew, onOpen }: Props) {
    const [external, setExternal] = useState<ExternalPerson[]>([]);
    const [history, setHistory] = useState<Row | null>(null);
    const [clients, setClients] = useState<Client[] | null>(null);
    const [search, setSearch] = useState("");
    const [show, setShow] = useState<Show>("all");
    const [saving, setSaving] = useState<number | null>(null);
    const [retry, setRetry] = useState(0);
    const [loadError, setLoadError] = useState<{ message: string; status: number } | null>(null);
    // Un objeto nuevo por cambio; el efecto enfoca cuando la lista ya está actualizada.
    const [focusClient, setFocusClient] = useState<{ id: number } | null>(null);
    const submitting = useRef(false);
    const panel = useRef<HTMLElement>(null);
    const title = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        let active = true;
        loadPeople(businessId).then(result => {
            if (!active) return;
            if (result.ok) { setClients(result.data.clients); setExternal(result.data.external); }
            else setLoadError({ message: result.message, status: result.status });
        });
        return () => { active = false; };
    }, [businessId, retry, refresh]);

    useEffect(() => {
        // La tarjeta desaparece si se desbloquea dentro del filtro «Bloqueados».
        if (focusClient) (panel.current?.querySelector<HTMLButtonElement>(`[data-moderation-client="${focusClient.id}"] [data-block]`) ?? title.current)?.focus();
    }, [focusClient]);

    async function toggleBlock(client: Client) {
        if (submitting.current) return;
        submitting.current = true;
        if (client.block) setSaving(client.id);
        try {
            const saved = await moderateClient({
                businessId, userId: client.id, name: fullName(client), blocked: !!client.block,
                onSaved: block => { setSaving(null); setClients(previous => previous?.map(item => item.id === client.id ? { ...item, block } : item) ?? null); }
            });
            if (saved) setFocusClient({ id: client.id });
        } finally { submitting.current = false; setSaving(null); }
    }

    const query = plainName(search);
    const rows = rowsOf(clients ?? [], external);
    const inShow = (row: Row, group: Show) => group === "all" || (group === "blocked" ? !!row.client?.block : group === "external" ? !row.client : !!row.client);
    const visible = rows.filter(row => inShow(row, show) && plainName(`${row.name} ${row.contact}`).includes(query));

    return (
        <section ref={panel} aria-labelledby="moderation-title" aria-busy={saving !== null || (!clients && !loadError)} className="relative min-w-0 space-y-4">
            <h2 id="moderation-title" ref={title} tabIndex={-1} className="sr-only">{t("Clientes de {name}", { name: businessName })}</h2>
            {!clients && <RequestFeedback key={retry} loading={t("Cargando clientes…")} error={loadError?.message} successFocusId="moderation-title"
                onRetry={loadError && [401, 403, 404].includes(loadError.status) ? undefined : () => { setLoadError(null); setRetry(n => n + 1); }} />}
            {loadError?.status === 401 && <Link href="/login?intent=business" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-800 underline">{t("Iniciar sesión para gestionar el negocio")}</Link>}
            {!!rows.length && <PageToolbar label={t("Filtrar y buscar clientes")} start={<ul aria-label={t("Filtrar clientes")} className="flex flex-wrap gap-1">
                    {([["all", t("Todos")], ["account", t("Con cuenta")], ["external", t("Externos")], ["blocked", t("Bloqueados")]] as const).map(([key, name]) => <li key={key}><button type="button" aria-pressed={show === key} onClick={() => setShow(key)}
                        className={panelFilter}>{name}<span className={panelCount}>{rows.filter(row => inShow(row, key)).length}</span></button></li>)}
                </ul>} end={<div className="w-full sm:w-72"><Input id="moderation-search" type="search" aria-label={t("Buscar cliente")} placeholder={t("Buscar por nombre o contacto")}
                    value={search} onChange={event => setSearch(event.target.value)} className="w-full bg-surface text-sm" /></div>} />}

            {clients && <section aria-labelledby="moderation-list-title" className="min-w-0 rounded-card border border-line bg-surface p-4 shadow-card sm:p-5">
                <div className="mb-4 flex items-center gap-3">
                    <span className={`${cardIcon} ${cardTones.petrol}`}><AppIcon name={show === "blocked" ? "block" : "clients"} className="size-[1.125rem]" /></span>
                    <div className="min-w-0"><h3 id="moderation-list-title" className="text-lg leading-tight font-bold text-ink">{titles[show]}</h3>
                        <p role="status" className="text-sm text-neutral-600">{visible.length} {visible.length === 1 ? t("persona") : t("personas")}</p></div>
                </div>
                {!visible.length && <p className="rounded-xl border border-dashed border-line bg-surface px-4 py-6 text-center text-sm text-neutral-600">
                    {query ? t("No encontramos clientes con esa búsqueda.") : emptyText[show]}
                </p>}
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {visible.map(row => {
                        const { client, key, name, contact, chosen } = row;
                        return <li key={key} data-moderation-client={client?.id} className="flex min-w-0 flex-col rounded-xl border border-line bg-surface px-4 pt-4 pb-2">
                            <div className="mb-3 flex items-center gap-3">
                                <RowCircle small icon="profile" name={name} />
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold break-words text-ink">{name}</p>
                                    {contact && <p className="text-sm text-neutral-600 [overflow-wrap:anywhere]">{contact}</p>}
                                    <ClientKind external={!client} />
                                </div>
                                {client?.block && <BlockedChip />}
                            </div>
                            {client?.block?.reason && <p className="mb-3 rounded-xl bg-blocked-100 px-3 py-2 text-sm break-words whitespace-pre-wrap text-blocked-900"><span className="font-semibold">{t("Motivo:")}</span> {client.block.reason}</p>}
                            <div className="mt-auto flex border-t border-line pt-1.5">
                                {client && <button type="button" data-block className={`${quietButton} text-neutral-700 hover:bg-neutral-50`} aria-label={client.block ? t("Desbloquear cliente: {name}", { name }) : t("Bloquear cliente: {name}", { name })} disabled={saving !== null}
                                    onClick={() => void toggleBlock(client)}>{saving === client.id ? t("Guardando…") : client.block ? t("Desbloquear") : t("Bloquear")}</button>}
                                <button type="button" className={`${quietButton} text-neutral-700 hover:bg-neutral-50`} aria-label={t("Ver citas de {name}", { name })} aria-haspopup="dialog" onClick={() => setHistory(row)}>{t("Ver citas")}</button>
                                {!client?.block && <button type="button" className={`${quietButton} text-brand-strong hover:bg-brand-soft`} aria-label={t("Nueva cita para {name}", { name })} aria-haspopup="dialog" onClick={() => onNew(chosen)}>{t("Nueva cita")}</button>}
                            </div>
                        </li>;
                    })}
                </ul>
            </section>}

            {history && <ClientHistory businessId={businessId} ownerId={ownerId} client={history.chosen} blocked={!!history.client?.block} onClose={() => setHistory(null)}
                onNew={() => { setHistory(null); onNew(history.chosen); }} onOpen={(day, id) => { setHistory(null); onOpen(day, id); }} />}
        </section>
    );
}
