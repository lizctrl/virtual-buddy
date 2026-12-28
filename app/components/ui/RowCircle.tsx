import AppIcon, { type AppIconName } from "./AppIcon";
import { businessInitials } from "@/app/lib/business-cover";

/** The circle that leads every row of the appointment detail: initials for a name, an icon for anything else. */
export default function RowCircle({ icon, name }: { icon: AppIconName; name?: string }) {
    return <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-(--business-color,var(--app-brand)) text-base font-bold text-white max-[360px]:size-10">
        {name ? businessInitials(name) : <AppIcon name={icon} className="size-6 max-[360px]:size-5" />}
    </span>;
}
