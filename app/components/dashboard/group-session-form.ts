import { maxDuration } from "@/app/lib/calendar";

/** Preview only: the scheduling API remains authoritative when saving. */
export function groupSessionPreview(start: string, duration: string, capacity: string) {
    const minutes = Number(duration);
    const places = Number(capacity);
    const validDuration = duration.trim() !== "" && Number.isInteger(minutes) && minutes >= 1 && minutes <= maxDuration;
    const validCapacity = capacity.trim() !== "" && Number.isInteger(places) && places >= 1 && places <= 2_147_483_647;
    const validStart = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(start);
    const [hour, minute] = start.split(":").map(Number);
    const end = hour * 60 + minute + minutes;
    const validEnd = validStart && validDuration && end <= 1440;
    const endTime = validEnd ? `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}` : "";
    return { validDuration, validCapacity, validStart, validEnd, endTime };
}
