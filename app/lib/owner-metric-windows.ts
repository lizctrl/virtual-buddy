import { calendarDate, calendarInstant, dayKey, parseDay } from './calendar';
export function ownerMetricWindows(now = new Date()) {
    const today = calendarDate(now), date = parseDay(today)!;
    const weekStart = new Date(+date - ((date.getUTCDay() + 6) % 7) * 86400000);
    const monthStart = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
    const monthEnd = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
    const window = (start: Date, end: Date) => ({ from: dayKey(start), to: dayKey(end),
        range: { gte: calendarInstant(dayKey(start), '00:00'), lt: calendarInstant(dayKey(end), '00:00') } });
    return { today: window(date, new Date(+date + 86400000)), week: window(weekStart, new Date(+weekStart + 7 * 86400000)), month: window(monthStart, monthEnd) };
}
