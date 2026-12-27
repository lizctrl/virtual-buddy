import { businessInitials, coverHex } from "@/app/lib/business-cover";

/** Iniciales con el color que eligió el negocio. */
export default function BusinessIdentity({ name, color }: { name: string; color?: string | null }) {
    return <span aria-hidden="true" style={{ backgroundColor: coverHex(color) }}
        className="flex size-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold tracking-wide text-white">{businessInitials(name)}</span>;
}
