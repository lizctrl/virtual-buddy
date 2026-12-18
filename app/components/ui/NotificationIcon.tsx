import { Bell, CalendarPlus, Check, X, RefreshCw } from "lucide-react";
export type NotificationKind = "bell" | "booking" | "confirmed" | "cancelled" | "updated";
const icons = { bell: Bell, booking: CalendarPlus, confirmed: Check, cancelled: X, updated: RefreshCw };
export default function NotificationIcon({ kind = "bell", className = "size-5" }: { kind?: NotificationKind; className?: string }) {
    const Icon = icons[kind];
    return <Icon aria-hidden="true" className={className} strokeWidth={1.75} />;
}
