import type { ReactNode } from "react";
import { CoverArtIcon } from "@/app/components/directory/BusinessCover";
import AppIcon from "@/app/components/ui/AppIcon";
import { coverHex, type CoverArt, type CoverColor } from "@/app/lib/business-cover";
import { step } from "./motion";
import { dayPeriod, msg, t } from "@/app/lib/i18n";
import styles from "./landing.module.css";

/** Muestras fijas, con nombres inventados: no consultan datos ni se pueden pulsar; solo se animan.
 *  Un lector de pantalla oye la descripción en vez de los datos de ejemplo. */
function Sample({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
    return <div role="img" aria-label={t("Ejemplo: {label}", { label })} className={`min-w-0 ${className}`}>{children}</div>;
}

/** [es del cliente, hora, 0 (a. m.) o 12 (p. m.), texto] */
const chat: [boolean, string, number, string][] = [
    [true, "9:02", 0, msg("Hola, ¿tiene campo el jueves?")], [false, "9:47", 0, msg("Déjeme revisar")], [true, "9:49", 0, msg("¿A las 10 se puede?")], [false, "11:15", 0, msg("A esa hora ya está ocupado")],
    [true, "11:20", 0, msg("¿Y a las 10:30?")], [false, "2:38", 12, msg("Sí, ¿a nombre de quién?")]
];

/** El mismo teléfono de la demostración, con contenido fijo. */
function Phone({ label, children }: { label: string; children: ReactNode }) {
    return <Sample label={label} className={`${styles.device} mx-auto w-full max-w-80 rounded-[2.9rem] p-2.5 text-sm text-ink`}>
        <div className={`${styles.thread} flex h-132 flex-col max-md:h-104 rounded-[2.3rem] bg-canvas px-4 pb-5 pt-3`}><span className="mx-auto block h-5 w-20 shrink-0 rounded-full bg-[#15191a]" />{children}</div>
    </Sample>;
}

export function ChatSample() {
    return <Phone label={t("mensajes entre un cliente y un negocio, de 9:02 a. m. a 2:38 p. m., y la cita aún sin confirmar.")}>
        <p className="mt-3 flex items-center gap-2.5 border-b border-line pb-3 font-semibold"><span className="flex size-8 items-center justify-center rounded-full bg-neutral-200 text-xs">LM</span>Laura Mena</p>
        <div className="mt-3 flex flex-1 flex-col justify-between">
            {chat.map(([client, time, half, text], index) => <p key={time} style={step(index)} className={`${client ? styles.fromLeft : styles.fromRight} w-fit max-w-[88%] rounded-2xl px-3.5 py-2 ${index === 2 || index === 3 ? "max-md:hidden" : ""} ${client ? "rounded-bl-sm border border-line bg-surface" : "ml-auto rounded-br-sm bg-neutral-200"}`}>{t(text)}<span className="mt-0.5 block text-right text-xs text-neutral-700">{time} {dayPeriod(half)}</span></p>)}
        </div>
    </Phone>;
}

export function BookedSample() {
    return <Phone label={t("la misma cita, elegida y confirmada en la app.")}>
        <p className="mt-3 flex items-center gap-2.5 border-b border-line pb-3 font-semibold"><span className="flex size-8 items-center justify-center rounded-full text-xs text-white" style={{ backgroundColor: coverHex("terracota") }}>EA</span>Estudio Aurora</p>
        <div className="mt-4 space-y-2.5">
            {[[t("Servicio"), t("Corte clásico")], [t("Día"), t("Jueves 14")], [t("Hora"), `10:30 ${dayPeriod(0)}`]].map(([label, value], index) => <p key={label} style={step(index)} className={`${styles.booked} flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3.5 max-md:py-2.5`}><span className="text-muted">{label}</span><strong className="text-base">{value}</strong></p>)}
        </div>
        <p className={`${styles.confirmed} mt-4 flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl bg-success text-xl font-bold text-on-brand`}><span className="flex size-16 items-center justify-center rounded-full bg-surface text-success"><AppIcon name="success" className="size-9" /></span>{t("Cita confirmada")}</p>
    </Phone>;
}

const found: [CoverArt, CoverColor, string, string][] = [["barberia", "terracota", "Estudio Aurora", "Escazú, San José"], ["mascotas", "bosque", "Patitas Felices", "Heredia, Heredia"], ["spa", "violeta", "Casa Calma", "Liberia, Guanacaste"]];

export function ExploreSample() {
    return <Sample label={t("la búsqueda de negocios por nombre y lugar, con tres resultados.")}>
        <p className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted shadow-card"><AppIcon name="explore" className="size-4.5 text-brand-700" />{t("Busca un negocio o un servicio")}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {found.map(([art, color, name, place], index) => <div key={name} className="flex items-center gap-3 overflow-clip rounded-xl border border-line bg-surface text-ink sm:block">
                <span className={`relative flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden text-white sm:h-18 sm:w-full ${styles.uncover}`} style={{ ...step(index), backgroundColor: coverHex(color) }}><CoverArtIcon art={art} className="size-9" /></span>
                <p className="min-w-0 text-xs text-muted sm:p-3"><strong className="block text-sm text-ink">{name}</strong>{place}</p>
            </div>)}
        </div>
    </Sample>;
}

/** Mañana, tarde y noche. */
const open = [[1, 1, 1, 1, 1, 1], [1, 1, 0, 1, 1, 0], [0, 0, 0, 1, 1, 0]];

export function HoursSample() {
    return <Sample label={t("una semana con las mañanas, tardes y noches en que atiende el negocio.")}>
        <div className="grid grid-cols-[auto_repeat(6,minmax(0,1fr))] items-center gap-1.5 text-center text-xs font-semibold text-neutral-700">
            <span />{[t("Lun"), t("Mar"), t("Mié"), t("Jue"), t("Vie"), t("Sáb")].map(day => <span key={day}>{day}</span>)}
            {open.flatMap((row, part) => [<span key={part} className="pr-1 text-left">{[t("Mañana||parte del día"), t("Tarde"), t("Noche")][part]}</span>, ...row.map((on, day) => <span key={`${part}-${day}`} style={step(day + part)} className={`${on ? styles.fill : ""} flex h-11 items-center justify-center rounded-lg ${on ? "bg-success-200 text-success-800" : "border border-dashed border-neutral-300 bg-surface"}`}>{on ? <AppIcon name="success" className="size-4" /> : null}</span>)])}
        </div>
    </Sample>;
}

export function SeatsSample() {
    return <Sample label={t("una clase de doce cupos con nueve ocupados.")} className="rounded-xl border border-line bg-surface p-4 text-ink shadow-card">
        <p className="flex justify-between gap-2 text-sm"><strong>{t("Clase funcional")}</strong><span className="text-muted">{t("9 de 12")}</span></p>
        <div className="mt-3 grid grid-cols-6 gap-2">
            {Array.from({ length: 12 }, (_, index) => <span key={index} style={step(index % 6)} className={`${index < 9 ? styles.fill : ""} mx-auto flex size-9 items-center max-[360px]:size-7 justify-center rounded-full ${index < 9 ? "bg-brand text-on-brand" : "border-2 border-dashed border-neutral-300"}`}>{index < 9 && <AppIcon name="profile" className="size-4" />}</span>)}
        </div>
    </Sample>;
}

export function CalendarSample() {
    return <Sample label={t("la cita dentro del calendario personal del cliente.")} className="overflow-clip rounded-xl border border-line bg-surface text-ink shadow-card">
        <p className="border-b border-line px-4 py-2.5 text-sm font-bold">{t("Jueves 14")}</p>
        <div className="space-y-2 p-4 text-xs">
            <p className="rounded-lg bg-neutral-100 px-3 py-2 text-neutral-700">{t("9:00 · Reunión")}</p>
            <p className={`${styles.pop} rounded-lg border-l-4 border-brand bg-brand-100 px-3 py-2.5 text-sm font-bold text-brand-900`}>{t("10:30 · Corte clásico")}<span className="block text-xs font-normal">Estudio Aurora</span></p>
        </div>
    </Sample>;
}

const clients: [string, number][] = [["Laura Mena", 4], ["Diego Rojas", 3], ["Mariana Solís", 2]];

export function ClientsSample() {
    return <Sample label={t("tres clientes con la cantidad de citas de cada uno.")} className="rounded-xl border border-line bg-surface px-4 py-2 text-sm text-ink shadow-card">
        {clients.map(([name, total], index) => <p key={name} style={step(index)} className={`${styles.pop} flex items-center gap-3 border-b border-line py-2 last:border-0`}><span className="flex size-8 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-deep">{name.split(" ").map(word => word[0]).join("")}</span><strong className="flex-1">{name}</strong><span className="text-xs text-muted">{total} {t("citas")}</span></p>)}
    </Sample>;
}
