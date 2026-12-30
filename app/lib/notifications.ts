import { personName } from "./appointment-client";
import { dateFormat, formatLocale, t } from "@/app/lib/i18n";
import { calendarDate, calendarTimeZone, parseDay } from "./calendar";

/** Los tipos que el sistema realmente guarda. Agregar uno exige que alguna operación lo escriba. */
export const notificationKinds = {
    get booking() { return t("Nuevas reservas"); }, get scheduled() { return t("Agendadas por el negocio"); }, get confirmed() { return t("Confirmadas"); }, get cancelled() { return t("Canceladas"); }, get rescheduled() { return t("Reprogramadas"); }, get updated() { return t("Actualizadas"); }, get other() { return t("Otras"); }
} as const;
export type NotificationKind = keyof typeof notificationKinds;
export const notificationScopes = ["personal", "business"] as const;
export type NotificationScope = typeof notificationScopes[number];

/** Título guardado de cada tipo; los que están en inglés son de versiones anteriores. */
export const kindTitles: Record<Exclude<NotificationKind, "other">, string[]> = {
    booking: ["New appointment booked"],
    scheduled: ["Cita agendada por el negocio"],
    confirmed: ["Cita confirmada", "Appointment confirmed"],
    cancelled: ["Cita cancelada", "Appointment cancelled", "Appointment rejected"],
    rescheduled: ["Cita reprogramada"],
    updated: ["Cita actualizada"]
};

export const plainText = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es-CR");
export const searchWords = (search: string) => plainText(search).trim().split(/\s+/).filter(Boolean).slice(0, 8);

export interface Notice {
    id: number;
    createTime: string;
    title: string;
    content: string;
    read: boolean;
    archived: boolean;
    appointment: {
        id: number; userId: number | null; status: string; dueDate: string; endsAt: string | null; description: string | null;
        venue: { name: string } | null;
        user: { name: string; last_name: string } | null;
        externalClient?: { name: string } | null;
        service: { name: string; catalog: { business: { id: number; name: string; ownerId: number | null; coverColor: string | null; logoVersion: string | null } } };
    };
}
export type UnreadCounts = Record<"total" | NotificationScope, number>;
export interface NoticeBusiness { id: number; name: string; business: boolean; personal: boolean }

export function noticeKind(title: string): NotificationKind {
    const plain = plainText(title.trim());
    return (Object.keys(kindTitles) as Exclude<NotificationKind, "other">[]).find(kind => kindTitles[kind].some(item => plainText(item) === plain)) ?? "other";
}

/** Qué pasó, dicho para quien lo lee: su propia cita o una de su negocio. */
export function describeNotice(notice: Notice, viewerId: number) {
    const { appointment } = notice;
    const { business } = appointment.service.catalog;
    const personal = appointment.userId === viewerId;
    const kind = noticeKind(notice.title);
    const waiting = kind === "booking" && appointment.status === "pending";
    const rejected = plainText(notice.title.trim()) === "appointment rejected";
    const title = {
        booking: waiting ? personal ? t("Tu reserva está por confirmar") : t("Nueva reserva por confirmar") : personal ? t("Hiciste una reserva") : t("Nueva reserva"),
        scheduled: personal ? t("{name} ha agendado una cita para ti", { name: business.name }) : t("Agendaste una cita"),
        confirmed: personal ? t("Tu cita está confirmada") : t("Cita confirmada"),
        cancelled: rejected ? personal ? t("Tu reserva fue rechazada") : t("Reserva rechazada") : personal ? t("Tu cita fue cancelada") : t("Cita cancelada"),
        rescheduled: personal ? t("Tu cita cambió de horario") : t("Cita reprogramada"),
        updated: personal ? t("Tu cita se actualizó") : t("Cita actualizada"),
        other: notice.title
    }[kind];
    const closed = ["cancelled", "rejected"].includes(appointment.status);
    const minutes = appointment.endsAt ? Math.round((+new Date(appointment.endsAt) - +new Date(appointment.dueDate)) / 60_000) : null;
    return {
        kind, title, personal, business, waiting,
        client: personName(appointment), service: appointment.service.name,
        duration: minutes && minutes > 0 ? `${minutes} min` : null,
        /** El aviso cuenta un momento; la cita pudo cambiar después. */
        later: kind !== "cancelled" && closed ? appointment.status === "rejected" ? t("Después se rechazó") : t("Después se canceló") : null,
        action: kind === "cancelled" || closed ? null : waiting && !personal ? t("Ver solicitud") : kind === "rescheduled" ? t("Consultar cita") : t("Ver cita"),
        day: calendarDate(new Date(appointment.dueDate)),
        /** Motivo y horarios de un cambio. Una confirmación solo repetiría los datos de la cita. */
        message: ["cancelled", "rescheduled", "other"].includes(kind) && !notice.content.startsWith("A client booked ")
            ? notice.content.replaceAll(" (hora de Costa Rica)", "").trim() : null
    };
}
export type NoticeView = ReturnType<typeof describeNotice>;

/** Mis citas o la agenda del negocio, en el día de la cita. Solo abre: nunca confirma ni cancela. */
export const noticeHref = (view: NoticeView) => view.personal ? `/my-appointments?vista=dia&dia=${view.day}` : `/dashboard?seccion=agenda&vista=dia&dia=${view.day}`;

export const noticeTime = dateFormat({ hour: "numeric", minute: "2-digit", hourCycle: "h12", timeZone: calendarTimeZone });
/** «29 de diciembre»; el año solo si no es el actual. */
export function noticeDate(date: Date) {
    const day = calendarDate(date), other = day.slice(0, 4) !== calendarDate(new Date()).slice(0, 4);
    return dateFormat({ day: "numeric", month: "long", ...(other && { year: "numeric" }), timeZone: calendarTimeZone }).format(date);
}

/** «Hoy», «Ayer» o «Lunes, 28 de diciembre», en hora de Costa Rica. El año solo si es otro. */
export function dayTitle(day: string, today: string) {
    const date = parseDay(day)!;
    const offset = Math.round((+date - +parseDay(today)!) / 86_400_000);
    if (offset === 0) return t("Hoy");
    if (offset === -1) return t("Ayer");
    const text = dateFormat({ weekday: "long", day: "numeric", month: "long", ...(day.slice(0, 4) !== today.slice(0, 4) && { year: "numeric" }), timeZone: "UTC" }).format(date);
    return text.charAt(0).toLocaleUpperCase(formatLocale()) + text.slice(1);
}
