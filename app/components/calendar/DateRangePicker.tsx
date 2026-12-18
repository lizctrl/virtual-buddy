import DatePicker from "./DatePicker";
import { useId } from "react";
import { CalendarKeyboardHelp } from "./MonthGrid";

export default function DateRangePicker({ start, end, onChange, disabled, namePrefix = "block" }: {
    start: string; end: string; onChange: (start: string, end: string) => void; disabled: boolean;
    namePrefix?: string;
}) {
    const helpId = useId();
    return <div className="space-y-2">
        <p className="text-xs text-neutral-600">Selecciona el primer y el último día. Ambos quedan incluidos.</p>
        <div className="grid min-w-0 gap-3 xl:grid-cols-2">
            <DatePicker label="Desde" name={`${namePrefix}Start`} value={start} onChange={day => onChange(day, end)} disabled={disabled} required range={{ start, end }} keyboardHelpId={helpId} />
            <DatePicker label="Hasta (inclusive)" name={`${namePrefix}End`} value={end} onChange={day => onChange(start, day)} disabled={disabled} required range={{ start, end }} keyboardHelpId={helpId} />
        </div>
        <CalendarKeyboardHelp id={helpId} />
    </div>;
}
