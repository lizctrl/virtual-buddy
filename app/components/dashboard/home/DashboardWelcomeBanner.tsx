"use client";

import { ChevronsUpDown } from "lucide-react";
import { useSyncExternalStore, type CSSProperties } from "react";
import BusinessIdentity from "@/app/components/directory/BusinessIdentity";
import AppIcon from "@/app/components/ui/AppIcon";
import { coverHex, isBannerStyle, type BusinessBannerFields, type BusinessCoverFields } from "@/app/lib/business-cover";
import { calendarTimeZone } from "@/app/lib/calendar";
import { dateFormat, t } from "@/app/lib/i18n";
import { centered, positionStyle, type ImagePosition } from "@/app/lib/image-file";

/** 5:00 a 11:59 días, 12:00 a 18:59 tardes y el resto noches. */
export const greetingAt = (hour: number) => hour >= 5 && hour < 12 ? t("Buenos días") : hour >= 12 && hour < 19 ? t("Buenas tardes") : t("Buenas noches");
const subscribeMinute = (update: () => void) => {
    const timer = window.setInterval(update, 30_000);
    // Una pestaña dormida no corre el reloj: al volver se corrige enseguida.
    document.addEventListener("visibilitychange", update);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", update); };
};
/** Usa la hora del dispositivo y cambia sola, sin recargar. */
export const useGreeting = () => useSyncExternalStore(subscribeMinute, () => greetingAt(new Date().getHours()), () => t("Hola"));
const today = dateFormat({ weekday: "long", day: "numeric", month: "long", timeZone: calendarTimeZone });

export const bannerPosition = (fields: BusinessBannerFields): ImagePosition => ({
    x: fields.bannerX ?? centered.x, y: fields.bannerY ?? centered.y, zoom: fields.bannerZoom ?? centered.zoom
});

/** Fondo del banner. Sin imagen siempre es un dibujo de Virtual Buddy con el color del negocio, nunca una foto ajena. */
export function BannerBackground({ fields, image }: { fields: BusinessCoverFields & BusinessBannerFields; image: string | null }) {
    const chosen = isBannerStyle(fields.bannerStyle) ? fields.bannerStyle : "gradient";
    if (chosen === "minimal") return null;
    const color = coverHex(fields.coverColor);
    if (chosen === "image" && image) return <div aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-[inherit] bg-[#10282d]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="" draggable={false} className="size-full" style={positionStyle(bannerPosition(fields))} />
        {/* Con cualquier foto, el texto blanco queda sobre un fondo oscuro. */}
        <div className="absolute inset-0 bg-[#10282d]/70 @3xl:bg-transparent @3xl:bg-linear-to-r @3xl:from-[#10282d]/85 @3xl:from-0% @3xl:via-[#10282d]/72 @3xl:via-65% @3xl:to-[#10282d]/20" />
    </div>;
    const flat = chosen === "solid";
    return <div aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-[inherit]"
        style={{ backgroundColor: color, backgroundImage: flat ? undefined : `linear-gradient(115deg, transparent 30%, rgb(10 24 28 / 0.42))` } as CSSProperties}>
        {chosen === "waves" && <svg viewBox="0 0 800 200" preserveAspectRatio="xMaxYMid slice" className="absolute inset-y-0 right-0 h-full w-full" fill="white">
            <path fillOpacity=".06" d="M0 150c120-60 230-10 340-40s170-90 280-70 120 60 180 40v120H0z" />
            <path fillOpacity=".07" d="M160 200c90-70 190-20 300-60s200-90 340-40v100z" />
            <path fillOpacity=".08" d="M380 200c80-60 170-10 250-50s120-50 170-30v80z" /></svg>}
        {chosen === "rings" && <svg viewBox="0 0 400 200" preserveAspectRatio="xMaxYMid slice" className="absolute inset-y-0 right-0 h-full w-full" fill="none" stroke="white" strokeOpacity=".16" strokeWidth="1.5">
            {[40, 75, 110, 145, 180].map(radius => <circle key={radius} cx="350" cy="110" r={radius} />)}</svg>}
        {chosen === "grid" && <div className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/.1)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/.1)_1px,transparent_1px)] mask-l-from-10% mask-l-to-90% bg-size-[32px_32px]" />}
    </div>;
}

export default function DashboardWelcomeBanner({ userName, name, fields, logo, image, open, businesses, selected, onSelect, onEdit, compact = false }: {
    userName?: string | null; name: string; fields: BusinessCoverFields & BusinessBannerFields; logo: string | null; image: string | null;
    /** Estado real; sin dato todavía no se muestra. */ open?: boolean;
    businesses: { id: number; name: string }[]; selected: number; onSelect: (id: number) => void; onEdit?: () => void; compact?: boolean;
}) {
    const greeting = useGreeting();
    const person = userName?.trim();
    const light = fields.bannerStyle === "minimal";
    const date = today.format(new Date());
    return <section aria-labelledby="dashboard-greeting" className={`relative isolate min-w-0 rounded-card ${light ? "border border-line bg-surface shadow-card" : "text-white"}`}>
        <div className="absolute inset-0 -z-10 rounded-[inherit]"><BannerBackground fields={fields} image={image} /></div>
        <div className={`flex min-w-0 flex-col justify-center gap-4 p-5 ${compact ? "@3xl:px-6 @3xl:py-5" : "@3xl:min-h-48 @3xl:gap-5 @3xl:p-7"}`}>
            <div className={`min-w-0 @3xl:max-w-[62%] ${onEdit ? "pr-12 @3xl:pr-0" : ""}`}>
                <h2 id="dashboard-greeting" className="text-2xl leading-tight font-semibold [overflow-wrap:anywhere] @3xl:text-[2rem]">{person ? t("¡{greeting}, {person}!", { greeting, person }) : t("¡{greeting}!", { greeting })}</h2>
                <p className={`mt-1.5 text-sm [overflow-wrap:anywhere] @3xl:text-base ${light ? "text-muted" : ""}`}>{t("Aquí tienes un resumen de {name}.", { name })} <span className="block">{date[0].toUpperCase() + date.slice(1)}</span></p>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-3">
                <div className={`relative flex min-h-13 max-w-full min-w-0 items-center gap-3 rounded-control bg-surface py-1.5 pr-3 pl-1.5 text-ink ${light ? "border border-line" : ""} has-[select:focus-visible]:outline-2 has-[select:focus-visible]:outline-offset-2 has-[select:focus-visible]:outline-current`}>
                    <BusinessIdentity name={name} color={fields.coverColor} logo={logo} small />
                    <p className="min-w-0 text-base font-semibold [overflow-wrap:anywhere] @3xl:text-lg">{name}</p>
                    {businesses.length > 1 && <>
                        <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-muted" />
                        <select aria-label={t("Cambiar de negocio")} value={selected} onChange={event => onSelect(Number(event.target.value))} className="absolute inset-0 size-full cursor-pointer text-base opacity-0">
                            {businesses.map(business => <option key={business.id} value={business.id}>{business.name}</option>)}
                        </select>
                    </>}
                </div>
                {open !== undefined && <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${open ? "bg-success-100 text-success-900" : "bg-pending-100 text-pending-900"}`}>
                    <span aria-hidden="true" className={`size-1.5 rounded-full ${open ? "bg-success" : "bg-pending-500"}`} />{open ? t("Negocio activo") : t("Reservas en pausa")}</span>}
            </div>
        </div>
        {onEdit && <button type="button" onClick={onEdit} className="absolute top-3 right-3 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control bg-surface px-3 text-sm font-semibold text-ink shadow-card hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current lg:pointer-fine:min-h-10">
            <AppIcon name="edit" className="size-4 shrink-0" /><span className="sr-only @3xl:not-sr-only">{t("Editar banner")}</span></button>}
    </section>;
}
