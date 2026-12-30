import { currentLocale, msg } from "@/app/lib/i18n";
/** [clave del horario, nombre]. El nombre se muestra con `t`. */
export const daysOfWeek = [
    ["Monday", msg("Lunes")], ["Tuesday", msg("Martes")], ["Wednesday", msg("Miércoles")], ["Thursday", msg("Jueves")],
    ["Friday", msg("Viernes")], ["Saturday", msg("Sábado")], ["Sunday", msg("Domingo")]
];

/** Un día dentro de una frase: en español va en minúscula; en inglés, no. */
export const dayWord = (name: string) => currentLocale() === "en" ? name : name.toLowerCase();
