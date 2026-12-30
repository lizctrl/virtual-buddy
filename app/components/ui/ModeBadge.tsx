import { t } from "@/app/lib/i18n";
import AppIcon from "@/app/components/ui/AppIcon";

/** Dice si la pantalla solo se está viendo o si se está cambiando algo. */
export default function ModeBadge({ editing }: { editing: boolean }) {
    return <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs leading-none font-semibold tracking-normal ${editing ? "bg-warning-200 text-warning-950" : "bg-brand-100 text-brand-800"}`}>{editing && <AppIcon name="edit" className="size-3 shrink-0" />}{editing ? t("Modo edición") : t("Modo vista")}</span>;
}
