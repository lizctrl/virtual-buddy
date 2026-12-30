import { ButtonHTMLAttributes, ReactNode } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    children: ReactNode;
    variant?: "primary" | "secondary" | "ghost" | "danger" | "inverse";
}

export default function Button({
    children,
    variant = "primary",
    className = "",
    ...props
}: ButtonProps) {

    const variants = {
        primary: "border border-transparent bg-brand hover:bg-brand-strong active:bg-brand-deep text-on-brand",
        secondary: "border border-line bg-surface hover:border-neutral-300 hover:bg-neutral-50 active:bg-neutral-100 text-ink",
        ghost: "border border-transparent text-muted hover:bg-neutral-100 hover:text-ink",
        /** Sobre un fondo petróleo. */
        inverse: "border border-transparent bg-surface hover:bg-brand-soft active:bg-brand-100 text-brand-strong focus-visible:outline-white",
        danger: "border border-transparent bg-danger-700 hover:bg-danger-800 text-on-brand"
    };

    return (
        <button
            className={`
                min-h-(--app-control) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700
                px-4
                py-2
                rounded-control
                text-sm font-semibold
                transition-colors
                disabled:opacity-50
                disabled:cursor-not-allowed
                ${variants[variant]}
                ${className}
            `}
            {...props}
        >
            {children}
        </button>
    );
}