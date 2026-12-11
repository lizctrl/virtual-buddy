import { parseDay } from "./calendar";

/** Presentation validation only; the server still decides current availability. */
export function manualDateError(value: string, required: boolean, availableDays?: readonly string[]): string {
    if (!value) return required ? "Selecciona una fecha." : "";
    if (!parseDay(value)) return "Escribe una fecha válida.";
    if (availableDays && !availableDays.includes(value)) return "No hay horarios disponibles para esa fecha. Elige uno de los días disponibles.";
    return "";
}

export function manualDateSelectionError(draft: string, selected: string, required: boolean, availableDays?: readonly string[]): string {
    return manualDateError(draft, required, availableDays)
        || (draft && draft !== selected ? "Confirma la fecha seleccionándola en el calendario o vuelve a escribirla." : "");
}
