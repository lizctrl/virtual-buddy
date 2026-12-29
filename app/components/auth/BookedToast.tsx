import type { CSSProperties } from "react";
import AppIcon from "@/app/components/ui/AppIcon";
import styles from "./AuthScene.module.css";

/** Aviso de ejemplo sobre la tableta; `wait`: cuándo entra. */
export default function BookedToast({ wait }: { wait: string }) {
    return <div aria-hidden="true" className={styles.toast} style={{ "--wait": wait } as CSSProperties}><span><AppIcon name="success" className="size-6" /></span><p><strong>Cita confirmada</strong>Jueves 14, 10:30 a. m.</p></div>;
}
