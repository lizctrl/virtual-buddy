"use client";

import { useState } from "react";
import DatePicker from "./DatePicker";
import TimePicker from "./TimePicker";

/** Serialize the same Costa Rica wall-clock value accepted by schedule-block. */
export default function DateTimePicker({ name, label, disabled }: { name: string; label: string; disabled: boolean }) {
    const [day, setDay] = useState("");
    const [time, setTime] = useState("09:00");
    return <div className="min-w-0 space-y-2">
        <DatePicker label={`${label}: fecha`} value={day} onChange={setDay} disabled={disabled} required />
        <TimePicker label={`${label}: hora`} value={time} onChange={setTime} disabled={disabled} />
        <input type="hidden" name={name} value={day && time ? `${day}T${time}` : ""} />
    </div>;
}
