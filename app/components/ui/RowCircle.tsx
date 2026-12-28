import AppIcon, { type AppIconName } from "./AppIcon";
import { businessInitials } from "@/app/lib/business-cover";

/** The circle that leads every row of the appointment detail and list: initials for a name, an icon for anything else. */
export default function RowCircle({ icon, name, small = false }: { icon: AppIconName; name?: string; small?: boolean }) {
    return <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full bg-(--business-color,var(--app-brand)) font-bold text-white ${small ? "size-10 text-sm" : "size-12 text-base max-[360px]:size-10"}`}>
        {name ? businessInitials(name) : <AppIcon name={icon} className={small ? "size-5" : "size-6 max-[360px]:size-5"} />}
    </span>;
}
