import { Bell, CalendarClock, CalendarPlus, CalendarRange, CalendarX, CircleCheck, RefreshCw } from "lucide-react";
import type { NotificationKind } from "@/app/lib/notifications";

/** El color va solo en el icono y siempre acompaña un título. */
const looks = {
    booking: { icon: CalendarClock, tone: "bg-pending-100/60 text-pending-900" },
    scheduled: { icon: CalendarPlus, tone: "bg-brand-soft text-brand-strong" },
    confirmed: { icon: CircleCheck, tone: "bg-success-100 text-success-700" },
    cancelled: { icon: CalendarX, tone: "bg-danger-100 text-danger-700" },
    rescheduled: { icon: CalendarRange, tone: "bg-group-100 text-group-900" },
    updated: { icon: RefreshCw, tone: "bg-brand-soft text-brand-strong" },
    other: { icon: Bell, tone: "bg-neutral-100 text-neutral-700" }
} satisfies Record<NotificationKind, unknown>;

export default function NotificationIcon({ kind, small = false }: { kind: NotificationKind; small?: boolean }) {
    const { icon: Icon, tone } = looks[kind];
    return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-control ${small ? "size-8" : "size-10"} ${tone}`}><Icon className={small ? "size-4" : "size-5"} strokeWidth={1.75} /></span>;
}
