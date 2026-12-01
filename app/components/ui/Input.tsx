import { useId, InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
}

export default function Input({
    label,
    error,
    id,
    className = "",
    ...props
}: InputProps) {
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

            <input
                id={fieldId}
                className={`
                    min-h-11 bg-white text-slate-900
                    border
                    rounded-md
                    px-3
                    py-2
                    outline-none
                    focus:ring-2
                    focus:ring-indigo-600
                    ${error ? "border-red-500" : "border-slate-500"}
                    ${className}
                `}
                {...props}
                aria-invalid={error ? true : props["aria-invalid"]}
                aria-describedby={describedBy}
            />

            {error && (
                <span id={errorId} className="text-sm text-rose-800">
                    {error}
                </span>
            )}
        </div>
    );
}
