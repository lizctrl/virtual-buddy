"use client";

import { Eye, EyeOff } from "lucide-react";
import AppIcon, { type AppIconName } from "./AppIcon";
import { useId, useState, InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    /** Ícono dentro del campo; la etiqueta va adentro y sube al escribir. */
    icon?: AppIconName;
}

export default function Input({
    label,
    error,
    id,
    className = "",
    type,
    icon,
    ...props
}: InputProps) {
    const [passwordVisible, setPasswordVisible] = useState(false);
    const isPassword = type === "password";
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const errorId = fieldId + "-error";
    const describedBy = [props["aria-describedby"], error ? errorId : null].filter(Boolean).join(" ") || undefined;
    return (
        <div className={`flex flex-col gap-1 ${icon ? "group/field relative" : ""}`}>
            {label && (
                <label
                    htmlFor={fieldId}
                    className={icon
                        ? "pointer-events-none absolute left-11 top-1 z-10 text-xs font-medium text-neutral-700 transition-all duration-150 group-has-[input:placeholder-shown:not(:focus):not(:autofill)]/field:top-3 group-has-[input:placeholder-shown:not(:focus):not(:autofill)]/field:text-base group-has-[input:placeholder-shown:not(:focus):not(:autofill)]/field:font-normal"
                        : "text-sm font-medium text-neutral-700"}
                >
                    {label}
                </label>
            )}

            <div className="relative min-w-0">
                {icon && <AppIcon name={icon} className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-brand-900" />}
                <input
                    type={isPassword && passwordVisible ? "text" : type}
                    id={fieldId}
                    className={`
                        min-h-11 w-full bg-white text-neutral-900
                        border
                        rounded-control
                        ${icon ? "h-12 pb-0.5 pl-11 pr-3 pt-5 placeholder:text-transparent focus:placeholder:text-neutral-500" : "px-3 py-2"}
                        outline-none
                        focus:ring-2
                        focus:ring-brand-600
                        ${error ? "border-danger-500" : "border-field"}
                        ${isPassword ? "pr-12" : ""}
                        ${className}
                    `}
                    {...props}
                    placeholder={props.placeholder ?? (icon ? " " : undefined)}
                    aria-invalid={error ? true : props["aria-invalid"]}
                    aria-describedby={describedBy}
                />
                {isPassword && <button type="button" disabled={props.disabled}
                    aria-label={passwordVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
                    aria-pressed={passwordVisible} aria-controls={fieldId}
                    onClick={() => setPasswordVisible(visible => !visible)}
                    className="absolute inset-y-0 right-0 flex min-h-11 w-11 items-center justify-center rounded-r-md text-neutral-600 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-brand-700 disabled:opacity-40">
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
