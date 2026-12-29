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
    { art: "barberia", color: "terracota", label: "Barbería", business: "Estudio Aurora", service: "Corte clásico", minutes: 30, booked: [["Diego Rojas", "Corte y barba"], ["Mariana Solís", "Corte y peinado"], ["Andrés Mora", "Corte clásico"]] },
    { art: "unas", color: "rosa", label: "Uñas", business: "Uñas Lucía", service: "Manicure en gel", minutes: 60, booked: [["Sofía Vargas", "Pedicure"], ["Elena Castro", "Manicure en gel"], ["Paola Ruiz", "Diseño de uñas"]] },
    { art: "spa", color: "violeta", label: "Spa", business: "Casa Calma", service: "Masaje relajante", minutes: 60, booked: [["Carla Núñez", "Limpieza facial"], ["Luis Arce", "Masaje relajante"], ["Rebeca León", "Exfoliación"]] },
    { art: "ejercicio", color: "grafito", label: "Ejercicio", business: "Punto Fuerte", service: "Clase funcional", minutes: 45, seats: [8, 12], booked: [["Yoga", "12 de 12 cupos"], ["Ciclismo", "9 de 12 cupos"], ["Estiramiento", "6 de 12 cupos"]] },
    { art: "mascotas", color: "bosque", label: "Mascotas", business: "Patitas Felices", service: "Baño y corte", minutes: 60, booked: [["Karla Jiménez", "Baño"], ["Óscar Brenes", "Corte de uñas"], ["Natalia Soto", "Baño y corte"]] },
    { art: "clases", color: "azul", label: "Clases", business: "Aula Viva", service: "Tutoría de mate", minutes: 60, booked: [["Tomás Vega", "Inglés"], ["Inés Quirós", "Tutoría de mate"], ["Mateo Salas", "Guitarra"]] }
];
export const demoDays = [["Lun", 11, "Lunes"], ["Mar", 12, "Martes"], ["Mié", 13, "Miércoles"], ["Jue", 14, "Jueves"], ["Vie", 15, "Viernes"]] as const;
/** Minutos desde medianoche, para poder ordenar la agenda. */
export const freeTimes = [540, 630, 780, 840];
export const bookedTimes = [480, 690, 930];
export const demoTime = (minutes: number) => {
    const hour = Math.floor(minutes / 60);
    return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hour < 12 ? "a. m." : "p. m."}`;
};
