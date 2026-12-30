import { dayPeriod, msg, t } from "@/app/lib/i18n";
import type { CoverArt, CoverColor } from "@/app/lib/business-cover";

/** Negocios inventados de la demostración. Las horas ocupadas nunca coinciden con las que se ofrecen. */
export interface DemoTrade {
    art: CoverArt; color: CoverColor; label: string; business: string; service: string; minutes: number;
    /** Citas que ya tenía el negocio: quién (o qué clase) y el detalle. */
    booked: [string, string][];
    /** Sesión grupal: cupos ocupados antes de reservar y total. */
    seats?: [number, number];
}
export const demoTrades: DemoTrade[] = [
    { art: "barberia", color: "terracota", get label() { return t("Barbería"); }, business: "Estudio Aurora", get service() { return t("Corte clásico"); }, minutes: 30, booked: [["Diego Rojas", msg("Corte y barba")], ["Mariana Solís", msg("Corte y peinado")], ["Andrés Mora", msg("Corte clásico")]] },
    { art: "unas", color: "rosa", get label() { return t("Uñas"); }, business: "Uñas Lucía", get service() { return t("Manicure en gel"); }, minutes: 60, booked: [["Sofía Vargas", msg("Pedicure")], ["Elena Castro", msg("Manicure en gel")], ["Paola Ruiz", msg("Diseño de uñas")]] },
    { art: "spa", color: "violeta", get label() { return t("Spa"); }, business: "Casa Calma", get service() { return t("Masaje relajante"); }, minutes: 60, booked: [["Carla Núñez", msg("Limpieza facial")], ["Luis Arce", msg("Masaje relajante")], ["Rebeca León", msg("Exfoliación")]] },
    { art: "ejercicio", color: "grafito", get label() { return t("Ejercicio"); }, business: "Punto Fuerte", get service() { return t("Clase funcional"); }, minutes: 45, seats: [8, 12], booked: [[msg("Yoga"), msg("12 de 12 cupos")], [msg("Ciclismo"), msg("9 de 12 cupos")], [msg("Estiramiento"), msg("6 de 12 cupos")]] },
    { art: "mascotas", color: "bosque", get label() { return t("Mascotas"); }, business: "Patitas Felices", get service() { return t("Baño y corte"); }, minutes: 60, booked: [["Karla Jiménez", msg("Baño")], ["Óscar Brenes", msg("Corte de uñas")], ["Natalia Soto", msg("Baño y corte")]] },
    { art: "clases", color: "azul", get label() { return t("Clases"); }, business: "Aula Viva", get service() { return t("Tutoría de mate"); }, minutes: 60, booked: [["Tomás Vega", msg("Inglés")], ["Inés Quirós", msg("Tutoría de mate")], ["Mateo Salas", msg("Guitarra")]] }
];
export const demoDays = [[msg("Lun"), 11, msg("Lunes")], [msg("Mar"), 12, msg("Martes")], [msg("Mié"), 13, msg("Miércoles")], [msg("Jue"), 14, msg("Jueves")], [msg("Vie"), 15, msg("Viernes")]] as const;
/** Minutos desde medianoche, para poder ordenar la agenda. */
export const freeTimes = [540, 630, 780, 840];
export const bookedTimes = [480, 690, 930];
export const demoTime = (minutes: number) => {
    const hour = Math.floor(minutes / 60);
    return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${dayPeriod(hour)}`;
};
