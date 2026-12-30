"use client";

import { ChevronRight } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import { t } from "@/app/lib/i18n";
import { centered, positionStyle, type ImagePosition } from "@/app/lib/image-file";

const clamp = (value: number, from = 0, to = 100) => Math.round(Math.min(to, Math.max(from, value)));

/** Vista previa que se arrastra para elegir qué parte se ve. «Ajuste preciso» hace lo mismo con teclado. */
export default function ImagePositioner({ src, ratio, position, onChange, label, width = "" }: {
    src: string; ratio: string; position: ImagePosition; onChange: (position: ImagePosition) => void; label: string; /** Ancho del marco. */ width?: string;
}) {
    const frame = useRef<HTMLDivElement>(null);
    const [natural, setNatural] = useState<{ width: number; height: number } | null>(null);
    const [start, setStart] = useState<{ x: number; y: number; position: ImagePosition } | null>(null);
    function drag(event: PointerEvent) {
        const box = frame.current?.getBoundingClientRect();
        if (!start || !natural || !box) return;
        const scale = Math.max(box.width / natural.width, box.height / natural.height) * position.zoom / 100;
        // Lo que sobra fuera del marco es lo único que se puede mover.
        const move = (from: number, delta: number, extra: number) => extra > 1 ? clamp(from - delta / extra * 100) : from;
        onChange({
            ...position,
            x: move(start.position.x, event.clientX - start.x, natural.width * scale - box.width),
            y: move(start.position.y, event.clientY - start.y, natural.height * scale - box.height)
        });
    }
    const slider = (name: string, field: keyof ImagePosition, from: number, to: number) => <label className="grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-2 text-sm text-neutral-700">{name}
        <input type="range" min={from} max={to} value={position[field]} aria-label={t("{name} de {label}", { name, label })} aria-valuetext={`${position[field]} %`} onChange={event => onChange({ ...position, [field]: Number(event.target.value) })} className="min-h-11 w-full min-w-0 lg:pointer-fine:min-h-8" /></label>;
    return <div>
        <div className={`relative ${width}`}><div ref={frame} style={{ aspectRatio: ratio, touchAction: "none" }} className={`relative overflow-hidden rounded-control border border-line bg-white select-none ${start ? "cursor-grabbing" : "cursor-grab"}`}
            onPointerDown={event => { if (event.button) return; event.currentTarget.setPointerCapture?.(event.pointerId); setStart({ x: event.clientX, y: event.clientY, position }); }}
            onPointerMove={drag} onPointerUp={() => setStart(null)} onPointerCancel={() => setStart(null)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={t("Vista previa de {label}", { label })} draggable={false} className="size-full" style={positionStyle(position)}
                onLoad={event => setNatural({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })} />
        </div></div>
        <div className="mt-2">{slider(t("Acercar"), "zoom", 100, 300)}</div>
        <details className="group/ajuste text-sm"><summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-1 [&::-webkit-details-marker]:hidden rounded-control text-xs font-medium text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-brand lg:pointer-fine:min-h-8">{t("Ajuste preciso")}<ChevronRight aria-hidden="true" className="size-3.5 transition-transform group-open/ajuste:rotate-90" /></summary>
            {slider(t("Horizontal"), "x", 0, 100)}{slider(t("Vertical"), "y", 0, 100)}
            <button type="button" className="min-h-11 rounded-control text-sm font-medium text-brand-strong hover:underline focus-visible:outline-2 focus-visible:outline-brand lg:pointer-fine:min-h-9" onClick={() => onChange(centered)}>{t("Centrar")}</button></details>
    </div>;
}
