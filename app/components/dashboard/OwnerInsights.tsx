"use client";

import { useEffect, useState } from "react";
import RequestFeedback from "@/app/components/ui/RequestFeedback";
import { apiGet } from "@/app/lib/api/client";
import { calendarTimeZone, parseDay } from "@/app/lib/calendar";
import { awayAfterDays, freeTimeDays, type CancellationRate, type OwnerInsights } from "@/app/lib/owner-insights-types";
import { displayMoney } from "@/app/lib/service-pricing";
import { dateFormat, formatLocale, t } from "@/app/lib/i18n";
import PanelSection from "./PanelSection";

const weekday = dateFormat({ weekday: "long", timeZone: "UTC" });
const shortDay = dateFormat({ weekday: "short", day: "numeric", timeZone: "UTC" });
const visitDay = dateFormat({ day: "numeric", month: "long", year: "numeric", timeZone: calendarTimeZone });
const muted = "text-sm text-neutral-600";

export function duration(minutes: number) {
    const hours = Math.floor(minutes / 60), rest = minutes % 60;
    return [hours > 0 && `${hours} h`, rest > 0 && `${rest} min`].filter(Boolean).join(" ") || "0 h";
}

export type InsightsState = {
    /** Lo que no depende de las fechas sigue a la vista mientras se consultan otras. */
    now: OwnerInsights | null;
    /** Solo la respuesta de las fechas elegidas. */
    data?: OwnerInsights; error?: string; retry: () => void;
};

export function useOwnerInsights(businessId: number, from: string, to: string, enabled: boolean, /** Al cambiar consulta de nuevo y conserva lo anterior a la vista. */ version = 0): InsightsState {
    const [attempt, setAttempt] = useState(0);
    const key = `${businessId}:${from}:${to}:${attempt}`;
    const [result, setResult] = useState<{ key: string; data?: OwnerInsights; error?: string } | null>(null);
    const [latest, setLatest] = useState<{ businessId: number; data: OwnerInsights } | null>(null);
    useEffect(() => {
        if (!enabled) return;
        let active = true;
        apiGet<OwnerInsights>(`/api/v1/owner/insights?${new URLSearchParams({ businessId: String(businessId), from, to })}`).then(response => {
            if (!active) return;
            if (response.ok) setLatest({ businessId, data: response.data });
            setResult(response.ok ? { key, data: response.data } : { key, error: response.message });
        });
        return () => { active = false; };
    }, [businessId, from, to, key, enabled, version]);
    const current = result?.key === key ? result : null;
    return {
        now: current?.data ?? (latest?.businessId === businessId ? latest.data : null),
        data: current?.data, error: current?.error, retry: () => setAttempt(value => value + 1)
    };
}

function FreeTime({ days }: { days: OwnerInsights["freeTime"] }) {
    const total = days.reduce((sum, day) => sum + day.minutes, 0);
    const most = days.reduce((best, day) => day.minutes > best.minutes ? day : best, days[0]);
    // Con más de dos días empatados, la frase no ayuda a elegir.
    const widest = days.filter(day => day.minutes === most.minutes).map(day => weekday.format(parseDay(day.date)!));
    if (!total) return <p className={muted}>{t("No quedan horas libres en estos días. Si quieres recibir más citas, agrega horas en Disponibilidad.")}</p>;
    return <>
        <p className="text-2xl font-bold tracking-tight text-ink tabular-nums">{duration(total)}</p>
        {widest.length < 3 && <p className={muted}>{widest.length === 1 ? `${t("El día con más espacio es el")} ` : `${t("Los días con más espacio son")} `}<strong className="font-semibold text-ink">{widest.join(t(" y "))}</strong>.</p>}
        <ul className="mt-3 space-y-1.5">{days.map((day, index) => <li key={day.date} className="grid grid-cols-[4.5rem_minmax(0,1fr)_5.5rem] items-center gap-2 text-sm">
            <span className="text-neutral-700">{index ? shortDay.format(parseDay(day.date)!) : t("Hoy")}</span>
            <span aria-hidden="true" className="h-2.5 rounded-full bg-neutral-100">
                {day.minutes > 0 && <span className="block h-full min-w-1.5 rounded-full bg-brand" style={{ width: `${day.minutes / most.minutes * 100}%` }} />}
            </span>
            <span className="text-right font-medium text-ink tabular-nums">{day.minutes ? duration(day.minutes) : <span className="font-normal text-neutral-600">{t("Nada libre")}</span>}</span>
        </li>)}</ul>
    </>;
}

function AwayClients({ clients }: { clients: OwnerInsights["awayClients"] }) {
    if (!clients.total) return <p className={muted}>{t("No tienes clientes por recuperar en este momento.")}</p>;
    return <>
        <p className="text-2xl font-bold tracking-tight text-ink tabular-nums">{clients.total}</p>
        <p className={muted}>{clients.total === 1 ? t("cliente sin otra cita") : t("clientes sin otra cita")}</p>
        <ul className="mt-2 divide-y divide-line">{clients.rows.map(client => <li key={client.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2 text-sm">
            <span className="min-w-0"><span className="font-medium text-ink">{client.name}</span> <span className="block text-neutral-600">{client.service}</span></span>
            <span className="text-neutral-600"><span className="sr-only">{t("Última cita:")} </span><time dateTime={client.lastVisit}>{visitDay.format(new Date(client.lastVisit))}</time></span>
        </li>)}</ul>
        {clients.total > clients.rows.length && <p className="mt-2 text-sm text-neutral-600">{t("Y {count} más.", { count: clients.total - clients.rows.length })}</p>}
    </>;
}

/** Lo que el negocio puede hacer hoy: llenar horas y recuperar clientes. */
export function InsightCards({ insights }: { insights: InsightsState }) {
    const { now, error, retry } = insights;
    if (!now) return <RequestFeedback loading={t("Buscando horas libres y clientes por recuperar…")} error={error} onRetry={retry} />;
    return <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <PanelSection id="statistics-free" icon="hours" tone="petrol" title={t("Horas libres")} text={t("Lo que aún pueden reservarte en los próximos {freeTimeDays} días.", { freeTimeDays })}>
            <FreeTime days={now.freeTime} />
        </PanelSection>
        <PanelSection id="statistics-away" icon="clients" tone="sand" title={t("Clientes que no han vuelto")} text={t("Su última cita fue hace más de {awayAfterDays} días.", { awayAfterDays })}>
            <AwayClients clients={now.awayClients} />
        </PanelSection>
    </div>;
}

const percent = (rate: CancellationRate) => `${rate.percentage!.toLocaleString(formatLocale())}%`;

/** Va debajo del número de canceladas. Sin citas no hay porcentaje que mostrar. */
export function CancellationNote({ data }: { data?: OwnerInsights }) {
    if (!data || data.cancellations.percentage === null) return null;
    const { previous, previousDays } = data.cancellations;
    return <span className="mt-1 block text-xs"><strong className="font-semibold text-brand-700">{percent(data.cancellations)}</strong> {t("de las citas")}{previous.percentage !== null && <span className="block">{previousDays === 1 ? t("El día anterior") : t("En los {previousDays} días anteriores", { previousDays })}: {percent(previous)}</span>}</span>;
}

export function TopServices({ insights: { data, error, retry } }: { insights: InsightsState }) {
    return <>
        <h3 className="mt-5 border-t border-line pt-4 font-semibold text-ink">{t("Servicios que más dejan")}</h3>
        {!data ? <div className="mt-2"><RequestFeedback loading={t("Sumando tus servicios…")} error={error} onRetry={retry} /></div>
            : !data.services.length ? <p className="mt-1 text-sm text-neutral-600">{t("No hay citas confirmadas con precio en estas fechas.")}</p>
                : data.services.map(group => {
                    const most = Number(group.rows[0].amount);
                    return <div key={group.currency} className="mt-2">
                        {data.services.length > 1 && <h4 className="text-sm font-semibold text-neutral-600">{group.currency === "CRC" ? t("Colones") : group.currency === "USD" ? t("Dólares") : group.currency}</h4>}
                        <ol className="divide-y divide-line">{group.rows.map(service => <li key={service.id} className="py-2.5 text-sm">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                                <span className="min-w-0"><span className="font-medium text-ink">{service.name}</span> <span className="text-neutral-600">· {service.bookings} {service.bookings === 1 ? t("cita") : t("citas")}</span></span>
                                <span className="font-semibold text-ink tabular-nums">{displayMoney(service.amount, group.currency)}</span>
                            </div>
                            <span aria-hidden="true" className="mt-1.5 block h-2 rounded-full bg-neutral-100">
                                {Number(service.amount) > 0 && <span className="block h-full min-w-1.5 rounded-full bg-brand" style={{ width: `${Number(service.amount) / most * 100}%` }} />}
                            </span>
                        </li>)}</ol>
                        {group.total > group.rows.length && <p className="text-sm text-neutral-600">{t("Se muestran los {count} primeros de {total}.", { count: group.rows.length, total: group.total })}</p>}
                    </div>;
                })}
    </>;
}
