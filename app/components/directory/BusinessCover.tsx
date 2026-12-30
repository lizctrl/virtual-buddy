import type { ReactNode } from "react";
import { Camera, Dumbbell, Flower2, GraduationCap, PawPrint, Scissors, Sparkles, Stethoscope, Wrench } from "lucide-react";
import { BusinessMark } from "./BusinessIdentity";
import { coverHex, isCoverArt, type BusinessCoverFields, type CoverArt } from "@/app/lib/business-cover";

const arts = { barberia: Scissors, unas: Sparkles, spa: Flower2, salud: Stethoscope, ejercicio: Dumbbell, mascotas: PawPrint, clases: GraduationCap, reparaciones: Wrench, fotografia: Camera } satisfies Record<CoverArt, typeof Scissors>;

export function CoverArtIcon({ art, className }: { art: CoverArt; className: string }) {
    const Icon = arts[art];
    return <Icon aria-hidden="true" className={className} strokeWidth={1.5} />;
}

/** Portada del negocio. La misma en Inicio, en la vista previa y en la página pública. */
export default function BusinessCover({ name, cover, logo, title, bandAction, actions, children }: {
    name: string; cover: BusinessCoverFields; logo?: string | null; title: ReactNode; bandAction?: ReactNode; actions?: ReactNode; children?: ReactNode;
}) {
    const color = { backgroundColor: coverHex(cover.coverColor) };
    return <div className="min-w-0 rounded-card border border-line bg-surface shadow-card">
        <div className="relative h-16 overflow-hidden rounded-t-[calc(var(--radius-card)-1px)] text-white sm:h-20" style={color}>
            {isCoverArt(cover.coverArt) && <>
                <CoverArtIcon art={cover.coverArt} className="absolute -bottom-5 right-[38%] size-24 -rotate-12 opacity-30 sm:-bottom-6 sm:right-[14%] sm:size-44 sm:opacity-25" />
                <CoverArtIcon art={cover.coverArt} className="absolute right-[42%] top-3 size-14 rotate-12 opacity-15 max-sm:hidden" />
            </>}
            {bandAction && <div className="absolute right-3 top-3">{bandAction}</div>}
        </div>
        <div className="flex min-w-0 flex-wrap items-start gap-x-4 gap-y-3 px-4 pb-4 sm:px-5 sm:pb-5">
            <span aria-hidden="true" className="relative -mt-8 flex size-18 shrink-0 items-center justify-center rounded-2xl border-4 border-surface text-xl font-semibold text-white sm:-mt-10 sm:size-22 sm:text-2xl" style={color}><BusinessMark name={name} logo={logo} /></span>
            <div className={`min-w-0 flex-1 basis-52 sm:pt-3 ${actions ? "max-sm:order-last max-sm:basis-full" : "pt-3"}`}>
                {title}
                {cover.tagline && <p className="mt-1 text-base break-words text-neutral-700">{cover.tagline}</p>}
                {children}
            </div>
            {actions && <div className="ml-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2 pt-1 sm:pt-3">{actions}</div>}
        </div>
    </div>;
}
