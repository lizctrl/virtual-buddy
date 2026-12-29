"use client";

import { useState } from "react";
import { businessInitials, coverHex } from "@/app/lib/business-cover";

/** El logo, o las iniciales si no hay o no se pudo cargar. Va dentro de un cuadro que recorta sus esquinas. */
export function BusinessMark({ name, logo }: { name: string; logo?: string | null }) {
    const [failed, setFailed] = useState("");
    if (!logo || failed === logo) return businessInitials(name);
    // La API ya lo entrega pequeño y optimizado.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logo} alt="" draggable={false} onError={() => setFailed(logo)} className="size-full rounded-[inherit] bg-white object-cover" />;
}

/** Logo del negocio, o sus iniciales con el color que eligió. La misma identidad en todas las pantallas. */
export default function BusinessIdentity({ name, color, logo, large = false, small = false }: {
    name: string; color?: string | null; logo?: string | null; /** 64 px desde tablet, para el encabezado de la reserva. */ large?: boolean; /** 40 px. */ small?: boolean;
}) {
    return <span aria-hidden="true" style={{ backgroundColor: coverHex(color) }}
        className={`flex shrink-0 items-center justify-center text-sm font-bold tracking-wide text-white ${small ? "size-10 rounded-control" : "size-12 rounded-xl"} ${large ? "sm:size-16 sm:text-xl" : ""}`}><BusinessMark name={name} logo={logo} /></span>;
}
