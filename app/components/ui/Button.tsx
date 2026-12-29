import { ButtonHTMLAttributes, ReactNode } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    children: ReactNode;
    variant?: "primary" | "secondary" | "ghost" | "danger";
}

export default function Button({
    children,
    variant = "primary",
    className = "",
    ...props
}: ButtonProps) {

    const variants = {
        primary: "border border-transparent bg-brand hover:bg-brand-strong text-white shadow-xs",
        secondary: "border border-line bg-surface hover:border-brand-200 hover:bg-brand-soft text-ink",
        ghost: "border border-transparent text-muted hover:bg-brand-soft hover:text-brand-strong",
        danger: "border border-transparent bg-danger-700 hover:bg-danger-800 text-white"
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