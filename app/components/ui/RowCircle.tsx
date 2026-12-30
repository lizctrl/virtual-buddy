import AppIcon, { type AppIconName } from "./AppIcon";
import { businessInitials } from "@/app/lib/business-cover";

/** The circle that leads every row of the appointment detail and list: initials for a name, an icon for anything else.
 *  The detail wears the business color; `small`, repeated on every list row, stays in soft petrol. */
export default function RowCircle({ icon, name, small = false }: { icon: AppIconName; name?: string; small?: boolean }) {
    return <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full font-bold ${small ? "size-10 bg-brand-100 text-sm text-brand-800" : "size-12 bg-(--business-color,var(--app-identity)) text-base text-white max-[360px]:size-10"}`}>
        {name ? businessInitials(name) : <AppIcon name={icon} className={small ? "size-5" : "size-6 max-[360px]:size-5"} />}
    </span>;
}
