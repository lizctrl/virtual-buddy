"use client";

import { useSyncExternalStore } from "react";
import { calendarDate, calendarTimeZone } from "@/app/lib/calendar";

const clock = new Intl.DateTimeFormat("es-CR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: calendarTimeZone });
const subscribe = (notify: () => void) => { const timer = setInterval(notify, 60_000); return () => clearInterval(timer); };

export default function CurrentTimeLine({ day, minuteHeight }: { day: string; minuteHeight: number }) {
    // Server snapshot is empty, so hydration never depends on the wall clock.
    const minute = useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 60_000), () => null);
    if (minute === null) return null;
    const now = new Date(minute * 60_000);
    if (calendarDate(now) !== day) return null;
    const time = clock.format(now);
    const [hours, minutes] = time.split(":").map(Number);
    return <div aria-label={`Hora actual ${time}, Costa Rica`} style={{ top: (hours * 60 + minutes) * minuteHeight }}
        className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-danger-600">
        <span className="absolute right-1 rounded bg-danger-700 px-1 text-[10px] font-semibold text-white">{time}</span>
    </div>;
}
