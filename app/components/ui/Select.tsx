import { useId, SelectHTMLAttributes } from "react";

interface Option {
    label: string;
    value: string | number;
}

interface SelectProps
    extends SelectHTMLAttributes<HTMLSelectElement> {

    label?: string;
    options: Option[];
    error?: string;
}

export default function Select({
    label,
    options,
    error,
    id,
    className = "",
    ...props
}: SelectProps) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const errorId = fieldId + "-error";
    const describedBy = [props["aria-describedby"], error ? errorId : null].filter(Boolean).join(" ") || undefined;

    return (
        <div className="flex min-w-0 flex-col gap-1.5">

            {label && (
                <label
                    htmlFor={fieldId}
                    className="text-label font-medium text-neutral-700"
                >
                    {label}
                </label>
            )}

            <select
                id={fieldId}
                className={`
                    min-h-(--app-control) min-w-0 max-w-full bg-surface text-neutral-900
                    border
                    rounded-control
                    px-3
                    py-2
                    outline-none
                    hover:border-neutral-500
                    focus:border-brand
                    focus:ring-3
                    focus:ring-brand/20
                    ${error
                        ? "border-danger-500"
                        : "border-field"
                    }
                    ${className}
                `}
                {...props}
                aria-invalid={error ? true : props["aria-invalid"]}
                aria-describedby={describedBy}
            >
                {options.map(option => (
                    <option
                        key={option.value}
                        value={option.value}
                    >
                        {option.label}
                    </option>
                ))}
            </select>

            {error && (
                <span id={errorId} className="text-sm text-danger-800">
                    {error}
                </span>
            )}

        </div>
    );
}