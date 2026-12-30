"use client";

import { useEffect, useRef } from "react";
import { t } from "@/app/lib/i18n";
import Button from "./Button";

/** Shared read states: a failed request must never look like an empty result. */
export default function RequestFeedback({ loading, error, onRetry, successFocusId }: {
    loading: string; error?: string | null; onRetry?: () => void; successFocusId?: string;
}) {
    const alert = useRef<HTMLDivElement>(null);
    const retried = useRef(false);
    useEffect(() => { if (error) alert.current?.focus(); }, [error]);
    useEffect(() => () => {
        if (retried.current && successFocusId) requestAnimationFrame(() => document.getElementById(successFocusId)?.focus());
    }, [successFocusId]);
    if (error) return <div ref={alert} role="alert" tabIndex={-1}
        className="rounded-xl border border-danger-200 bg-surface p-4 text-sm text-danger-900 focus-visible:outline-2 focus-visible:outline-brand-600">
        <p className="break-words">{error}</p>
        {onRetry && <Button type="button" variant="secondary" className="mt-3" onClick={() => { retried.current = true; onRetry(); }}>{t("Reintentar")}</Button>}
    </div>;
    return <p role="status" className="rounded-xl border border-brand-100 bg-surface p-4 text-sm text-neutral-600">{loading}</p>;
}
