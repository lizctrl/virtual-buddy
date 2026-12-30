"use client";

import { Eye, EyeOff } from "lucide-react";
import { t } from "@/app/lib/i18n";
import { useId, useState, InputHTMLAttributes, ReactNode, Ref } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    /** El nombre lo leen los lectores de pantalla; a la vista queda el icono con el texto de ejemplo. */
    labelHidden?: boolean;
    icon?: ReactNode;
    ref?: Ref<HTMLInputElement>;
}

export default function Input({
    label,
    error,
    labelHidden = false,
    icon,
    id,
    className = "",
    type,
    ...props
}: InputProps) {
    const [passwordVisible, setPasswordVisible] = useState(false);
    const isPassword = type === "password";
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const errorId = fieldId + "-error";
    const describedBy = [props["aria-describedby"], error ? errorId : null].filter(Boolean).join(" ") || undefined;
    return (
        <div className="flex flex-col gap-1.5">
            {label && (
                <label
                    htmlFor={fieldId}
                    className={labelHidden ? "sr-only" : "text-label font-medium text-neutral-700"}
                >
                    {label}
                </label>
            )}

            <div className="relative min-w-0">
                {icon && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-1 grid w-14 place-items-center">{icon}</span>}
                <input
                    type={isPassword && passwordVisible ? "text" : type}
                    id={fieldId}
                    className={`
                        min-h-(--app-control) w-full bg-surface text-neutral-900
                        border
                        rounded-control
                        px-3
                        py-2
                        outline-none
                        hover:border-neutral-500
                        focus:border-brand
                        focus:ring-3
                        focus:ring-brand/20
                        ${error ? "border-danger-500" : "border-field"}
                        ${isPassword ? "pr-12" : ""}
                        ${className}
                    `}
                    {...props}
                    aria-invalid={error ? true : props["aria-invalid"]}
                    aria-describedby={describedBy}
                />
                {isPassword && <button type="button" disabled={props.disabled}
                    aria-label={passwordVisible ? t("Ocultar contraseña") : t("Mostrar contraseña")}
                    aria-pressed={passwordVisible} aria-controls={fieldId}
                    onClick={() => setPasswordVisible(visible => !visible)}
                    className="absolute inset-y-0 right-0 flex min-h-(--app-control) w-11 items-center justify-center rounded-r-md text-neutral-600 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-brand-700 disabled:opacity-40">
                    {passwordVisible ? <EyeOff aria-hidden="true" className="size-5" strokeWidth={1.75} /> : <Eye aria-hidden="true" className="size-5" strokeWidth={1.75} />}
                </button>}
            </div>

            {error && (
                <span id={errorId} className="text-sm text-danger-800">
                    {error}
                </span>
            )}
        </div>
    );
}
