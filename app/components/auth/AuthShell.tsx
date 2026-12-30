import type { ReactNode } from "react";
import Link from "next/link";
import { t } from "@/app/lib/i18n";
import LanguageSwitch from "@/app/components/i18n/LanguageSwitch";
import Brand from "@/app/components/ui/Brand";

/** Tarjeta de las pantallas de cuenta: panel petróleo liso con la frase y una sola cita de muestra, y el formulario. En
 *  celular solo queda el formulario. `centered` centra todo (una sola pantalla corta); sin él, el formulario empieza
 *  siempre a la misma altura para que nada salte entre pasos. */
export default function AuthShell({ title, intro, headline, centered = false, children }: { title: string; intro?: string; headline: string; centered?: boolean; children: ReactNode }) {
    return <main className="auth-shell relative min-h-svh bg-surface text-neutral-900 lg:flex lg:items-center lg:justify-center lg:bg-canvas lg:p-3">
        <LanguageSwitch className="absolute top-2 right-3 z-10" />
        <div className="w-full min-w-0 lg:grid lg:min-h-[min(39rem,calc(100svh-1.5rem))] lg:max-w-[58rem] lg:grid-cols-[23rem_minmax(0,1fr)] lg:overflow-clip lg:rounded-2xl lg:bg-surface lg:shadow-[0_1px_2px_rgb(13_59_64/10%),0_16px_40px_-16px_rgb(13_59_64/20%)]">
            <div className="hidden bg-[#0d3b40] p-10 text-white lg:flex lg:flex-col lg:justify-between">
                <p className="text-balance text-[1.75rem] font-semibold leading-tight tracking-[-.02em]">{headline}</p>
                <div aria-hidden="true" className="border-t border-white/20 pt-5">
                    <p className="text-sm text-[#b9dad7]">{t("Tu próxima cita")}</p>
                    <p className="mt-2 flex items-baseline justify-between gap-4 text-xl font-semibold tracking-tight">Laura Mena<span className="tabular-nums">9:00</span></p>
                </div>
            </div>
            <div className={`flex min-w-0 px-5 pb-8 pt-10 sm:px-8 sm:pt-20 lg:px-12 ${centered ? "lg:items-center lg:py-6" : "lg:pb-3 lg:pt-[clamp(.75rem,calc(16svh-5.5rem),2.25rem)]"}`}>
                <div className="mx-auto w-full min-w-0 max-w-[25rem]">
                    <div className={centered ? "text-center" : ""}>
                        <Link href="/" className="inline-flex min-h-11 items-center gap-2.5 rounded text-lg font-bold tracking-tight text-brand-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700"><Brand /></Link>
                        <h1 className="mt-4 text-[1.75rem] font-semibold leading-tight tracking-[-.02em] text-neutral-900 [@media(max-height:42rem)]:mt-2">{title}</h1>
                        {intro && <p className="mt-1.5 text-base text-neutral-700">{intro}</p>}
                    </div>
                    <div className={intro ? "mt-7" : "mt-2"}>{children}</div>
                </div>
            </div>
        </div>
    </main>;
}
