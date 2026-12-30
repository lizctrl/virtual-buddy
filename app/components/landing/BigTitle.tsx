import styles from "./landing.module.css";

/** El mismo título grande de la portada, para las demás secciones. */
export default function BigTitle({ id, children }: { id: string; children: string }) {
    return <h2 id={id} className={`${styles.title} max-w-4xl text-[clamp(2.25rem,5vw,4.75rem)] font-bold leading-[.98] tracking-[-.045em] text-brand-deep text-balance`}>{children}</h2>;
}
