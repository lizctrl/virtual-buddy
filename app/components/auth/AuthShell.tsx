import type { ReactNode } from "react";
import Link from "next/link";
import Brand from "@/app/components/ui/Brand";
import styles from "./AuthScene.module.css";

/** Tarjeta de las pantallas de cuenta: la escena a la izquierda y el formulario a la derecha. En celular la escena es
 *  solo una franja y el formulario va primero. El grupo «auth» deja que `scene` responda a lo elegido en el formulario. */
export default function AuthShell({ title, intro, scene, children }: { title: string; intro: string; scene: ReactNode; children: ReactNode }) {
    return <main className={`group/auth min-h-screen bg-white text-neutral-900 lg:flex lg:items-center lg:justify-center lg:p-3 ${styles.wall}`}>
        <div className="w-full min-w-0 lg:grid lg:min-h-[min(43rem,calc(100svh-1.5rem))] lg:max-w-[60rem] lg:grid-cols-[25.5rem_minmax(0,1fr)] lg:overflow-clip lg:rounded-[2rem] lg:bg-white lg:shadow-[0_30px_70px_-20px_rgb(16_50_52/35%)]">
            <div className={`${styles.strip} h-32 lg:h-auto`}><div className="hidden h-full lg:block">{scene}</div></div>
            <div className="relative -mt-6 flex min-h-[calc(100svh-6.5rem)] min-w-0 rounded-t-3xl bg-white px-4 pb-6 pt-6 sm:px-8 lg:mt-0 lg:min-h-0 lg:items-center lg:rounded-none lg:px-13 lg:py-3">
                <div className="mx-auto w-full min-w-0 max-w-md">
                    <Link href="/" className="inline-flex min-h-11 items-center gap-2.5 rounded text-xl font-bold tracking-tight text-brand-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700"><Brand /></Link>
                    <h1 className="mt-3 lg:[@media(max-height:40rem)]:mb-3 text-3xl font-bold tracking-tight text-brand-deep sm:text-4xl">{title}</h1>
                    <p className="mb-4 mt-1.5 text-base text-neutral-700 lg:[@media(max-height:40rem)]:sr-only">{intro}</p>
                    {children}
                </div>
            </div>
        </div>
    </main>;
}
