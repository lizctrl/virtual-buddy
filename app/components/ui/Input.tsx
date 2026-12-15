"use client";

import { useId, useState, InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
}

export default function Input({
    label,
    error,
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
        <div className="flex flex-col gap-1">
            {label && (
                <label
                    htmlFor={fieldId}
                    className="text-sm font-medium text-gray-700"
                >
                    {label}
                </label>
            )}

            <div className="relative min-w-0">
                <input
                    type={isPassword && passwordVisible ? "text" : type}
                    id={fieldId}
                    className={`
                        min-h-11 w-full bg-white text-slate-900
                        border
                        rounded-md
                        px-3
                        py-2
                        outline-none
                        focus:ring-2
                        focus:ring-indigo-600
                        ${error ? "border-red-500" : "border-slate-500"}
                        ${isPassword ? "pr-12" : ""}
                        ${className}
                    `}
                    {...props}
                    aria-invalid={error ? true : props["aria-invalid"]}
                    aria-describedby={describedBy}
                />
                {isPassword && <button type="button" disabled={props.disabled}
                    aria-label={passwordVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
                    aria-pressed={passwordVisible} aria-controls={fieldId}
                    onClick={() => setPasswordVisible(visible => !visible)}
                    className="absolute inset-y-0 right-0 flex min-h-11 w-11 items-center justify-center rounded-r-md text-slate-600 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-indigo-700 disabled:opacity-40">
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-5">
                        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                        <circle cx="12" cy="12" r="3" />
                        {passwordVisible && <path d="m3 3 18 18" />}
                    </svg>
                </button>}
            </div>

            {error && (
                <span id={errorId} className="text-sm text-rose-800">
                    {error}
                </span>
            )}
        </div>
    );
}
