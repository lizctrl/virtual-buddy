import AppIcon from "./AppIcon";

const looks = {
    info: "border-brand-200 text-brand-700",
    success: "border-success-200 text-success-700",
    warning: "border-warning-200 text-warning-700",
    muted: "border-neutral-200 text-neutral-500"
};

/** Large decorative icon at the top of an alert-style dialog; the title carries the meaning. */
export default function AlertIcon({ look, small = false }: { look: keyof typeof looks; small?: boolean }) {
    return <span aria-hidden="true" className={`alert-pop mx-auto flex items-center justify-center rounded-full border-4 ${small ? "size-14" : "size-18"} ${looks[look]}`}>
        {look === "warning" ? <span className="text-4xl leading-none font-medium">!</span>
            : <AppIcon name={look === "success" ? "success" : "calendar"} className={small ? "size-7" : "size-9"} />}
    </span>;
}
