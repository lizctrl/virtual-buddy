"use client";

import { Inbox, ListChecks, MailCheck, Search, SearchX, SlidersHorizontal, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { panelCount, panelFilter, panelSecondary } from "@/app/components/dashboard/panel-styles";
import PageLayout, { PageHeader, PageToolbar } from "@/app/components/layout/PageLayout";
import ActionsMenu from "@/app/components/notifications/ActionsMenu";
import { useNotificationCenter, type NoticeChange } from "@/app/components/notifications/NotificationCenter";
import NotificationDetail from "@/app/components/notifications/NotificationDetail";
import NotificationItem from "@/app/components/notifications/NotificationItem";
import { useDismiss } from "@/app/components/notifications/use-dismiss";
import AppIcon from "@/app/components/ui/AppIcon";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import Select from "@/app/components/ui/Select";
import { calendarDate } from "@/app/lib/calendar";
import { dayTitle, notificationKinds, type NotificationKind } from "@/app/lib/notifications";
import { useUrlPlace } from "@/app/lib/url-place";

const scopes = { all: "todas", personal: "personales", business: "negocios" };
const scopeLabels = { all: "Todas", personal: "Personales", business: "Mis negocios" };
const views = { inbox: "bandeja", unread: "sin-leer", archived: "archivadas" };
const kindPlaces: Record<"all" | NotificationKind, string> = { all: "todos", booking: "nuevas", scheduled: "agendadas", confirmed: "confirmadas", cancelled: "canceladas", rescheduled: "reprogramadas", updated: "actualizadas", other: "otras" };

function Empty({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text?: string; children?: ReactNode }) {
    return <div className="flex flex-col items-center rounded-card border border-line bg-white px-4 py-8 text-center">
        <span aria-hidden="true" className="mb-3 grid size-10 place-items-center rounded-control bg-brand-soft text-brand-strong"><Icon className="size-5" strokeWidth={1.75} /></span>
        <h2 className="text-base font-semibold text-ink">{title}</h2>
        {text && <p className="mt-1 text-sm text-muted">{text}</p>}
        {children && <div className="mt-3">{children}</div>}
    </div>;
}

function Loading() {
    return <div role="status"><span className="sr-only">Cargando notificaciones…</span>
        <div aria-hidden="true" className="divide-y divide-line rounded-card border border-line bg-white motion-safe:animate-pulse">{[0, 1, 2, 3].map(row => <div key={row} className="flex gap-3 p-4">
            <span className="size-10 shrink-0 rounded-control bg-neutral-100" /><span className="flex-1 space-y-2"><span className="block h-4 w-2/5 rounded bg-neutral-100" /><span className="block h-3 w-3/5 rounded bg-neutral-100" /><span className="block h-3 w-1/3 rounded bg-neutral-100" /></span></div>)}</div></div>;
}

export default function NotificationsPage() {
    const { viewerId, rows, inbox, error, refresh, load, change, opened, open } = useNotificationCenter();
    const [scope, setScope] = useUrlPlace<keyof typeof scopes>("ver", scopes, "all");
    const [view, setView] = useUrlPlace<keyof typeof views>("estado", views, "inbox");
    const [kind, setKind] = useUrlPlace<"all" | NotificationKind>("tipo", kindPlaces, "all");
    const businesses = (inbox?.businesses ?? []).filter(business => scope === "all" || business[scope]);
    const [businessId, setBusinessId] = useUrlPlace<string>("negocio", { "": "", ...Object.fromEntries((inbox?.businesses ?? []).map(({ id }) => [id, String(id)])) }, "");
    const [text, setText] = useState("");
    const [search, setSearch] = useState("");
    useEffect(() => {
        const timer = window.setTimeout(() => setSearch(text.trim()), 300);
        return () => window.clearTimeout(timer);
    }, [text]);

    const query = new URLSearchParams({
        ...(scope !== "all" && { scope }), ...(view === "unread" && { unread: "true" }), ...(view === "archived" && { archived: "true" }),
        ...(kind !== "all" && { kind }), ...(businessId && { businessId }), ...(search && { search })
    }).toString();
    const [attempt, setAttempt] = useState(0);
    const key = `${query}#${attempt}`;
    /** Páginas de esta consulta. Sin filtros, la primera es la misma que muestra la campana. */
    const [pages, setPages] = useState<{ key: string; ids: number[]; hasMore?: boolean; failure?: { message: string; status: number } } | null>(null);
    const current = pages?.key === key ? pages : null;
    // Los filtros solo existen cuando ya se sabe quién consulta.
    const ready = inbox !== null;
    useEffect(() => {
        if (!query || !ready) return;
        let active = true;
        void load(query).then(result => {
            if (active) setPages(result.ok ? { key, ids: result.data.notifications.map(notice => notice.id), hasMore: result.data.pagination.hasNextPage }
                : { key, ids: [], failure: { message: result.message, status: result.status } });
        });
        return () => { active = false; };
    }, [query, key, ready, load]);

    const loaded = query ? current && !current.failure : inbox;
    const failure = query && current?.failure ? current.failure : !inbox ? error : null;
    const hasMore = current?.hasMore ?? (query ? false : inbox?.hasMore ?? false);
    const list = [...new Set([...(query ? [] : inbox?.latest ?? []), ...(current?.ids ?? [])])].flatMap(id => rows[id] ?? [])
        .filter(notice => notice.archived === (view === "archived"))
        .sort((a, b) => Date.parse(b.createTime) - Date.parse(a.createTime) || b.id - a.id);

    const [loadingMore, setLoadingMore] = useState(false);
    const [notice, setNotice] = useState<{ text: string; error?: boolean; undo?: () => void } | null>(null);
    useEffect(() => {
        if (!notice || notice.error) return;
        const timer = window.setTimeout(() => setNotice(null), 8000);
        return () => window.clearTimeout(timer);
    }, [notice]);

    async function more() {
        // Se continúa desde el aviso más antiguo ya recibido: archivar o recibir uno nuevo no salta ninguno.
        const known = [...new Set([...(query ? [] : inbox?.latest ?? []), ...(current?.ids ?? [])])].flatMap(id => rows[id] ?? []);
        const oldest = known.reduce((first, row) => row.createTime < first ? row.createTime : first, known[0].createTime);
        const params = new URLSearchParams(query);
        params.set("createTimeTo", oldest);
        for (const row of known) if (row.createTime === oldest) params.append("excludedId", String(row.id));
        setLoadingMore(true);
        const result = await load(params.toString());
        setLoadingMore(false);
        if (!result.ok) return setNotice({ text: result.message, error: true });
        const { notifications, pagination } = result.data;
        setPages(previous => ({ key, ids: [...(previous?.key === key ? previous.ids : []), ...notifications.map(row => row.id)], hasMore: pagination.hasNextPage }));
        requestAnimationFrame(() => { if (notifications[0]) document.getElementById(`notice-${notifications[0].id}`)?.focus(); });
    }

    const [selecting, setSelecting] = useState(false);
    const [chosen, setChosen] = useState<Set<number>>(new Set());
    const selected = list.filter(row => chosen.has(row.id)).map(row => row.id);
    const stopSelecting = () => { setSelecting(false); setChosen(new Set()); };
    /** Cambiar lo que se ve descarta la selección: nunca actúa sobre algo que ya no está a la vista. */
    const filter = (apply: () => void) => () => { setChosen(new Set()); setNotice(null); apply(); };

    async function mark(ids: number[], next: NoticeChange) {
        setNotice(null);
        const message = await change(ids, next);
        if (message) return setNotice({ text: message, error: true });
        setChosen(new Set());
        if (next.archived === undefined) return;
        const many = ids.length > 1;
        setNotice({
            text: next.archived ? many ? `${ids.length} notificaciones archivadas.` : "Notificación archivada." : many ? `${ids.length} notificaciones de vuelta en la bandeja.` : "De vuelta en la bandeja.",
            undo: () => { setNotice(null); void change(ids, { archived: !next.archived }).then(failed => { if (failed) setNotice({ text: failed, error: true }); }); }
        });
    }
    function archive(ids: number[], archived: boolean) {
        // La fila desaparece: el foco sigue en la lista.
        const index = list.findIndex(row => row.id === ids[0]);
        const next = list.slice(index + 1).find(row => !ids.includes(row.id)) ?? list.slice(0, index).reverse().find(row => !ids.includes(row.id));
        if (opened !== null && ids.includes(opened)) open(null);
        void mark(ids, { archived });
        requestAnimationFrame(() => document.getElementById(next ? `notice-${next.id}` : "notifications-title")?.focus({ preventScroll: true }));
    }
    function closeDetail() {
        const id = opened;
        open(null);
        requestAnimationFrame(() => (document.getElementById(`notice-${id}`) ?? document.getElementById("notifications-title"))?.focus({ preventScroll: true }));
    }

    const { open: showFilters, setOpen: setShowFilters, root: filterRoot, trigger: filterTrigger, onKeyDown: filterKeys } = useDismiss();
    const active = [kind !== "all", businessId !== ""].filter(Boolean).length;
    const filtered = active > 0 || view === "unread" || search !== "";
    const clear = filter(() => { setText(""); setSearch(""); setKind("all"); setBusinessId(""); setView("inbox"); });
    const unread = inbox?.unread.total ?? 0;
    const detail = opened === null ? undefined : rows[opened];
    const today = calendarDate(new Date());
    const days = Map.groupBy(list, row => calendarDate(new Date(row.createTime)));
    const manages = inbox?.manages || (inbox?.businesses ?? []).some(business => business.business);
    const allChosen = list.length > 0 && selected.length === list.length;

    return <PageLayout className="space-y-5!">
        <PageHeader id="notifications-title" title="Notificaciones" description={manages ? "Mantente al día con tus citas y negocios." : "Mantente al día con tus citas."}
            secondaryActions={inbox && <>
                <p role="status" className="text-sm text-muted max-sm:w-full">{unread ? `${unread} sin leer` : "Todo leído"}</p>
                {unread > 0 && <button type="button" className={panelSecondary} onClick={() => { setNotice(null); void change("all", { read: true }).then(failed => { if (failed) setNotice({ text: failed, error: true }); }); }}>
                    <AppIcon name="success" className="size-4 shrink-0" />Marcar todas como leídas</button>}
                <ActionsMenu bordered label="Más opciones de notificaciones" actions={[view === "archived" ? { label: "Volver a la bandeja", run: filter(() => setView("inbox")) } : { label: "Ver archivadas", run: filter(() => setView("archived")) }]} />
            </>} />

        {inbox && <PageToolbar label="Filtrar notificaciones"
            start={manages && <div role="group" aria-label="Qué notificaciones ver" className="flex min-w-0 gap-1 max-sm:w-full">{(Object.keys(scopes) as (keyof typeof scopes)[]).map(item => <button key={item} type="button" aria-pressed={scope === item}
                onClick={filter(() => { setScope(item); setBusinessId(""); })} className={`${panelFilter} whitespace-nowrap max-sm:flex-1 max-sm:justify-center max-sm:px-1.5`}>{scopeLabels[item]}
                {inbox.unread[item === "all" ? "total" : item] > 0 && <span className={`${panelCount} max-[28rem]:hidden`}>{inbox.unread[item === "all" ? "total" : item]}<span className="sr-only"> sin leer</span></span>}</button>)}</div>}
            end={<>
                <div className="relative min-w-0 flex-1 basis-24 max-[22rem]:basis-full sm:w-48 sm:flex-none"><Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
                    <input type="search" aria-label="Buscar notificaciones" placeholder="Buscar…" maxLength={100} value={text} onChange={event => { setChosen(new Set()); setText(event.target.value); }}
                        className="min-h-(--app-control) w-full min-w-0 rounded-control border border-field bg-white pr-2 pl-9 text-sm text-ink outline-none hover:border-neutral-500 focus:border-brand focus:ring-3 focus:ring-brand/20" /></div>
                {view !== "archived" && <button type="button" aria-pressed={view === "unread"} onClick={filter(() => setView(view === "unread" ? "inbox" : "unread"))} className={`${panelFilter} whitespace-nowrap max-sm:px-2`}>Sin leer</button>}
                <div ref={filterRoot} onKeyDown={filterKeys} className="relative">
                    <button ref={filterTrigger} type="button" aria-expanded={showFilters} aria-controls="notification-filters" onClick={() => setShowFilters(!showFilters)} className={panelSecondary}>
                        <SlidersHorizontal aria-hidden="true" className="size-4 shrink-0" /><span className="max-sm:sr-only">Filtros</span>{active > 0 && <span className="rounded-full bg-brand-soft px-1.5 text-xs leading-5 text-brand-strong tabular-nums">{active}<span className="sr-only"> activos</span></span>}</button>
                    <div id="notification-filters" hidden={!showFilters} className="absolute top-full right-0 z-30 mt-2 w-64 space-y-2 rounded-card border border-line bg-white p-3 shadow-popover">
                        {businesses.length > 1 && <Select aria-label="Negocio" value={businessId} className="w-full text-sm" options={[{ label: "Todos los negocios", value: "" }, ...businesses.map(({ id, name }) => ({ label: name, value: String(id) }))]}
                            onChange={event => filter(() => setBusinessId(event.target.value))()} />}
                        <Select aria-label="Tipo de notificación" value={kind} className="w-full text-sm" options={[{ label: "Todos los tipos", value: "all" }, ...Object.entries(notificationKinds).map(([value, label]) => ({ value, label }))]}
                            onChange={event => filter(() => setKind(event.target.value as NotificationKind | "all"))()} />
                    </div>
                </div>
                <button type="button" aria-pressed={selecting} disabled={!list.length && !selecting} onClick={() => selecting ? stopSelecting() : setSelecting(true)} title={selecting ? "Terminar la selección" : "Seleccionar varias"}
                    className={`${panelFilter} border-line`}><ListChecks aria-hidden="true" className="size-4 shrink-0" /><span className="max-sm:sr-only">{selecting ? "Listo" : "Seleccionar"}</span></button>
            </>} />}

        {view === "archived" && <p className="flex flex-wrap items-center gap-x-2 text-sm text-neutral-700">Estás viendo las archivadas. Sus citas no cambiaron.
            <button type="button" onClick={filter(() => setView("inbox"))} className="min-h-11 rounded font-medium text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-brand lg:min-h-8">Volver a la bandeja</button></p>}

        <div className="flex min-w-0 items-start gap-5">
            <div className="@container min-w-0 flex-1 space-y-5">
                {selecting && list.length > 0 && <div role="group" aria-label="Notificaciones seleccionadas" className={`flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2 rounded-card px-3 sm:px-4 ${selected.length ? "sticky top-0 z-20 border border-brand bg-white py-2 shadow-card" : ""}`}>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink lg:min-h-9"><input type="checkbox" checked={allChosen} ref={input => { if (input) input.indeterminate = selected.length > 0 && !allChosen; }}
                        onChange={() => setChosen(allChosen ? new Set() : new Set(list.map(row => row.id)))} className="size-[1.125rem] cursor-pointer" />Seleccionar {list.length === 1 ? "la que ves" : `las ${list.length} que ves`}</label>
                    {selected.length > 0 && <><p role="status" className="text-sm font-semibold text-ink">{selected.length} {selected.length === 1 ? "seleccionada" : "seleccionadas"}</p>
                        <div className="gap-2 max-sm:grid max-sm:w-full max-sm:grid-cols-2 sm:ml-auto sm:flex sm:flex-wrap">
                            <button type="button" className={panelSecondary} onClick={() => void mark(selected, { read: true })}>Marcar leídas</button>
                            <button type="button" className={panelSecondary} onClick={() => void mark(selected, { read: false })}>Marcar no leídas</button>
                            <button type="button" className={panelSecondary} onClick={() => archive(selected, view !== "archived")}>{view === "archived" ? "Devolver" : "Archivar"}</button>
                            <button type="button" className={`${panelFilter} justify-center`} onClick={() => setChosen(new Set())}>Cancelar</button></div></>}
                </div>}

                {failure ? <><RequestFeedback loading="Cargando notificaciones…" successFocusId="notifications-title"
                    error={failure.status === 401 ? "Inicia sesión para ver tus notificaciones." : `No se pudieron cargar las notificaciones. ${failure.message}`}
                    onRetry={() => query && inbox ? setAttempt(value => value + 1) : refresh()} />
                    {failure.status === 401 && <Link href="/login" className={panelSecondary}>Iniciar sesión</Link>}</>
                    : !loaded ? <Loading />
                        : !list.length && !hasMore ? view === "archived" && !kind.replace("all", "") && !businessId && !search ? <Empty icon={Inbox} title="No hay notificaciones archivadas" />
                            : view === "unread" && !active && !search ? <Empty icon={MailCheck} title="Todo leído" text="No tienes notificaciones pendientes de leer." />
                                : filtered ? <Empty icon={SearchX} title="No encontramos notificaciones"><button type="button" className={panelSecondary} onClick={clear}>Limpiar filtros</button></Empty>
                                    : <Empty icon={Inbox} title="Estás al día" text="No tienes notificaciones en este momento." />
                            : <>
                                {[...days].map(([day, notices]) => <section key={day} aria-labelledby={`notices-${day}`}>
                                    <h2 id={`notices-${day}`} className="mb-2 px-1 text-[0.8125rem] font-medium text-muted">{dayTitle(day, today)}</h2>
                                    <ul className="divide-y divide-line rounded-card border border-line bg-white">{notices.map(row => <NotificationItem key={row.id} notice={row} viewerId={viewerId!} showScope={manages} current={opened === row.id}
                                        selecting={selecting} selected={chosen.has(row.id)} onSelect={value => setChosen(previous => { const next = new Set(previous); if (value) next.add(row.id); else next.delete(row.id); return next; })}
                                        onOpen={() => open(row.id)} onRead={read => void mark([row.id], { read })} onArchive={archived => archive([row.id], archived)} />)}</ul>
                                </section>)}
                                {hasMore && <div className="text-center"><button type="button" className={panelSecondary} disabled={loadingMore} onClick={() => void more()}>{loadingMore ? "Cargando…" : "Mostrar más"}</button></div>}
                            </>}
            </div>
            {detail && <NotificationDetail notice={detail} viewerId={viewerId!} onClose={closeDetail} onRead={read => void mark([detail.id], { read })} onArchive={archived => archive([detail.id], archived)} />}
        </div>

        {notice && <div role={notice.error ? "alert" : "status"} className={`fixed inset-x-4 bottom-4 z-50 mx-auto flex w-fit max-w-md items-center gap-3 rounded-control border bg-white py-1.5 pr-2 pl-4 text-sm shadow-popover ${notice.error ? "border-danger-200 text-danger-800" : "border-line text-ink"}`}>
            <p className="py-1.5">{notice.text}</p>
            {notice.undo && <button type="button" onClick={notice.undo} className="min-h-11 rounded-control px-2 font-semibold text-brand-strong hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-brand lg:min-h-9">Deshacer</button>}
            {notice.error && <button type="button" aria-label="Cerrar aviso" onClick={() => setNotice(null)} className="grid size-11 place-items-center rounded-control hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-brand lg:size-9"><AppIcon name="close" className="size-4" /></button>}
        </div>}
    </PageLayout>;
}
