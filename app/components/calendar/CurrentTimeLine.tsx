"use client";

import { useSyncExternalStore } from "react";
import { dateFormat, t } from "@/app/lib/i18n";
import { calendarDate, calendarInstant, calendarTimeZone } from "@/app/lib/calendar";

const clock = dateFormat({ hour: "numeric", minute: "2-digit", timeZone: calendarTimeZone });
const subscribe = (notify: () => void) => { const timer = setInterval(notify, 60_000); return () => clearInterval(timer); };

export default function CurrentTimeLine({ day, minuteHeight }: { day: string; minuteHeight: number }) {
    // Server snapshot is empty, so hydration never depends on the wall clock.
    const minute = useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 60_000), () => null);
    if (minute === null) return null;
    const now = new Date(minute * 60_000);
    if (calendarDate(now) !== day) return null;
    const time = clock.format(now);
    const elapsed = (+now - +calendarInstant(day, "00:00")) / 60_000;
    return <div aria-label={t("Hora actual {time}, Costa Rica", { time })} style={{ top: elapsed * minuteHeight }}
        className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-danger-600">
        <span className="absolute right-1 rounded bg-danger-700 px-1 text-xs font-semibold text-on-brand">{time}</span>
    </div>;
}
