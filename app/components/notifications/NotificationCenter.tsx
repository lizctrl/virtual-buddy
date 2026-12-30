"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { showFailure } from "@/app/components/ui/alerts";
import { apiGet, apiPatch, type ApiResult, type Pagination } from "@/app/lib/api/client";
import { t } from "@/app/lib/i18n";
import type { Notice, NoticeBusiness, UnreadCounts } from "@/app/lib/notifications";

interface Summary { unread: UnreadCounts; businesses: NoticeBusiness[]; manages: boolean; newestId: number | null }
export interface NoticePage { notifications: Notice[]; pagination: Pagination }
export type NoticeChange = { read?: boolean; archived?: boolean };
interface Inbox extends Summary { latest: number[]; hasMore: boolean; total: number }

export const pageSize = 20;
const request = (query: string) => `/api/v1/notification?appointment=true&sortBy=createTime&sortOrder=desc&limit=${pageSize}${query && `&${query}`}`;
/** Al volver a la pestaña o cambiar de página se consulta de nuevo, como máximo una vez por minuto. */
const freshFor = 60_000;

interface Center {
    viewerId: number | null;
    /** Cada aviso existe una sola vez: la campana y la página muestran el mismo estado. */
    rows: Record<number, Notice>;
    inbox: Inbox | null;
    error: { message: string; status: number } | null;
    refresh: (maxAge?: number) => void;
    load: (query: string) => Promise<ApiResult<NoticePage>>;
    /** Explica el fallo por su cuenta. True si se guardó. */
    change: (ids: number[] | "all", change: NoticeChange) => Promise<boolean>;
    opened: number | null;
    /** Abrir un aviso lo marca como leído; nunca toca su cita. */
    open: (id: number | null) => void;
}
const CenterContext = createContext<Center | null>(null);
export function useNotificationCenter() {
    const center = useContext(CenterContext);
    if (!center) throw new Error("NotificationCenter is missing");
    return center;
}

type Store = { userId: number | null; rows: Record<number, Notice>; inbox: Inbox | null; error: Center["error"] };
const empty = (userId: number | null): Store => ({ userId, rows: {}, inbox: null, error: null });

export default function NotificationCenter({ userId, path, children }: { userId: number | null; path: string; children?: ReactNode }) {
    const [saved, setStore] = useState<Store>(() => empty(userId));
    // Al cambiar de cuenta no queda nada de la anterior.
    const store = saved.userId === userId ? saved : empty(userId);
    const [opened, setOpened] = useState<number | null>(null);
    const [lastPath, setLastPath] = useState(path);
    if (path !== lastPath) {
        setLastPath(path);
        if (lastPath === "/notifications") setOpened(null);
    }
    const loadedAt = useRef(0);
    const asking = useRef<number | null>(null);
    /** Sube con cada cambio: una respuesta pedida antes ya no sabe qué se leyó. */
    const version = useRef(0);

    const update = useCallback((apply: (store: Store) => Store) => setStore(previous => apply(previous.userId === userId ? previous : empty(userId))), [userId]);
    const merge = useCallback((store: Store, notices: Notice[], stale: boolean) => {
        const rows = { ...store.rows };
        for (const notice of notices) {
            const known = rows[notice.id];
            rows[notice.id] = stale && known ? { ...notice, read: known.read, archived: known.archived } : notice;
        }
        return rows;
    }, []);

    const refresh = useCallback((maxAge = 0) => {
        if (userId === null || asking.current === userId || Date.now() - loadedAt.current < maxAge) return;
        asking.current = userId;
        const asked = version.current;
        void apiGet<NoticePage & Summary>(request("summary=true")).then(result => {
            if (asking.current === userId) asking.current = null;
            if (!result.ok) return update(store => ({ ...store, error: { message: result.message, status: result.status } }));
            loadedAt.current = Date.now();
            const { notifications, pagination, unread, businesses, manages, newestId } = result.data;
            const stale = asked !== version.current;
            update(store => ({
                ...store, error: null, rows: merge(store, notifications, stale),
                inbox: { latest: notifications.map(notice => notice.id), hasMore: pagination.hasNextPage, total: pagination.totalItems, businesses, manages, newestId, unread: stale && store.inbox ? store.inbox.unread : unread }
            }));
        });
    }, [userId, update, merge]);

    useEffect(() => { loadedAt.current = 0; refresh(); }, [refresh]);
    useEffect(() => { refresh(freshFor); }, [path, refresh]);
    useEffect(() => {
        const returned = () => { if (document.visibilityState === "visible") refresh(freshFor); };
        document.addEventListener("visibilitychange", returned);
        window.addEventListener("focus", returned);
        return () => { document.removeEventListener("visibilitychange", returned); window.removeEventListener("focus", returned); };
    }, [refresh]);

    const load = useCallback(async (query: string) => {
        const asked = version.current;
        const result = await apiGet<NoticePage>(request(query));
        if (result.ok) update(store => ({ ...store, rows: merge(store, result.data.notifications, asked !== version.current) }));
        return result;
    }, [update, merge]);

    async function change(ids: number[] | "all", next: NoticeChange) {
        const newestId = store.inbox?.newestId;
        if (ids === "all" && !newestId) return true;
        const touched = (ids === "all" ? Object.values(store.rows).filter(row => row.id <= newestId! && !row.archived) : ids.flatMap(id => store.rows[id] ?? []));
        const apply = (rows: Notice[], changes: NoticeChange) => update(store => ({ ...store, rows: { ...store.rows, ...Object.fromEntries(rows.map(row => [row.id, { ...store.rows[row.id] ?? row, ...changes }])) } }));
        version.current++;
        apply(touched, next);
        const result = await apiPatch<{ unread: UnreadCounts }>("/api/v1/notification", ids === "all" ? { all: true, upToId: newestId, ...next } : { ids, ...next });
        version.current++;
        if (!result.ok) {
            update(store => ({ ...store, rows: { ...store.rows, ...Object.fromEntries(touched.map(row => [row.id, row])) } }));
            await showFailure(t("No pudimos actualizar tus notificaciones"), result);
            return false;
        }
        update(store => ({ ...store, inbox: store.inbox && { ...store.inbox, unread: result.data.unread } }));
        // Lo que vuelve a la bandeja puede no estar en la primera página ya cargada.
        if (next.archived === false) refresh();
        return true;
    }

    function open(id: number | null) {
        setOpened(id);
        if (id !== null && store.rows[id] && !store.rows[id].read) void change([id], { read: true });
    }

    return <CenterContext.Provider value={{ viewerId: userId, rows: store.rows, inbox: store.inbox, error: store.error, refresh, load, change, opened, open }}>{children}</CenterContext.Provider>;
}
