import type { SVGProps } from "react";

/* Lucide retiró los logotipos de marcas. Son los mismos trazos que publicaba, con el tamaño y el grosor de los demás iconos. */
const base = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function InstagramIcon(props: SVGProps<SVGSVGElement>) {
    return <svg {...base} {...props}><rect width="20" height="20" x="2" y="2" rx="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><path d="M17.5 6.5h.01" /></svg>;
}
export function FacebookIcon(props: SVGProps<SVGSVGElement>) {
    return <svg {...base} {...props}><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></svg>;
}
