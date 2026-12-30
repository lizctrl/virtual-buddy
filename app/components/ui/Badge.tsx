import { ReactNode } from "react";

interface BadgeProps {
    children: ReactNode;
    variant?: "success" | "danger" | "warning" | "default";
}

export default function Badge({
    children,
    variant = "default"
}: BadgeProps) {

    const variants = {
        success:
            "bg-success-100 text-success-700",

        danger:
            "bg-danger-100 text-danger-700",

        warning:
            "bg-warning-100 text-warning-700",

        default:
            "bg-neutral-100 text-neutral-700"
    };

    return (
        <span
            className={`
                inline-flex
                px-2.5
                py-0.5
                text-xs
                font-medium
                rounded-full
                ${variants[variant]}
            `}
        >
            {children}
        </span>
    );
}